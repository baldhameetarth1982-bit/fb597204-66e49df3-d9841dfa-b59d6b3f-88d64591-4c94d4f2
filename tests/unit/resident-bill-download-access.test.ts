import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { transpileModule, ScriptTarget, ModuleKind } from "typescript";

// Run the actual handler body without TanStack's generated SSR RPC wrapper.
// This proves application read ordering, not hosted auth middleware or RLS.
const source = readFileSync("src/lib/billing-generate.functions.ts", "utf8");
const residentSource = source.slice(source.indexOf("export const getResidentBillDetail"));
const body = residentSource.match(/\.handler\(async \(\{ data, context \}\) => \{([\s\S]*)\}\);\s*$/)?.[1];
if (!body) throw new Error("Resident bill handler missing");
const compiled = transpileModule(`async function invoke({ data, context }) {${body}}`, {
  compilerOptions: { target: ScriptTarget.ES2022, module: ModuleKind.None },
}).outputText;
const handler = new Function("mapBillingError", `${compiled}; return invoke;`)(
  (code: string) => code === "bill_not_found" ? "Bill not found." : "Unable to load bill",
);

type Row = Record<string, unknown>;
type Result = { data: Row | Row[] | null; error: null | { message: string } };

function callerClient(rows: Record<string, Result>) {
  const reads: Array<{ table: string; filters: Array<[string, unknown]> }> = [];
  const from = (table: string) => {
    const read = { table, filters: [] as Array<[string, unknown]> };
    reads.push(read);
    const result = rows[table] ?? { data: null, error: null };
    const builder = {
      select: () => builder,
      eq: (key: string, value: unknown) => { read.filters.push([key, value]); return builder; },
      is: (key: string, value: unknown) => { read.filters.push([key, value]); return builder; },
      maybeSingle: async () => result,
      then: (resolve: (v: Result) => unknown) => Promise.resolve(result).then(resolve),
    };
    return builder;
  };
  return { from, reads };
}

const invoke = handler as (input: {
  data: { billId: string };
  context: { userId: string; supabase: ReturnType<typeof callerClient> };
}) => Promise<{ bill: Row; resident: Row | null }>;

function fixture(linked = true) {
  return callerClient({
    bills: { data: { id: "qa-bill", flat_id: "qa-home", society_id: "qa-society", bill_number: "B-00001", amount: 1000 }, error: null },
    flat_residents: { data: linked ? { flat_id: "qa-home" } : null, error: null },
    bill_line_items: { data: [{ id: "qa-line", kind: "maintenance", amount: 1000 }], error: null },
    flats: { data: { flat_number: "101", block_id: null }, error: null },
    societies: { data: { name: "[QA] Bill downloads", registration_number: null, registration_no: null, full_address: null, address: null, city: null }, error: null },
    profiles: { data: { full_name: "[QA] Resident", phone: null }, error: null },
  });
}

describe("resident printable bill context (isolated handler, not live RLS)", () => {
  it("denies another home's bill before reading printable personal context", async () => {
    const client = fixture(false);
    await expect(invoke({ data: { billId: "qa-bill" }, context: { userId: "qa-resident", supabase: client } })).rejects.toThrow("Bill not found");
    expect(client.reads.map((r) => r.table)).toEqual(["bills", "flat_residents"]);
  });

  it("reads only the caller's profile after checking their home", async () => {
    const client = fixture();
    const result = await invoke({ data: { billId: "qa-bill" }, context: { userId: "qa-resident", supabase: client } });
    expect(result.bill["bill_number"]).toBe("B-00001");
    expect(result.resident?.["full_name"]).toBe("[QA] Resident");
    expect(client.reads.find((r) => r.table === "profiles")?.filters).toEqual([["id", "qa-resident"]]);
    expect(client.reads.find((r) => r.table === "flat_residents")?.filters).toEqual([
      ["user_id", "qa-resident"], ["flat_id", "qa-home"], ["moved_out_at", null],
    ]);
  });

  it("fails rather than exporting a bill with missing charges after a query error", async () => {
    const client = callerClient({
      bills: { data: { id: "qa-bill", flat_id: "qa-home", society_id: "qa-society" }, error: null },
      flat_residents: { data: { flat_id: "qa-home" }, error: null },
      bill_line_items: { data: null, error: { message: "private database diagnostic" } },
    });
    await expect(invoke({ data: { billId: "qa-bill" }, context: { userId: "qa-resident", supabase: client } })).rejects.toThrow("Unable to load bill");
    expect(client.reads.map((r) => r.table)).toEqual(["bills", "flat_residents", "bill_line_items"]);
  });
});