import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { formatShopPrice, parseRupeesToPaise } from "@/lib/shop";

const catalogSql = readFileSync("drizzle/migrations/0252_create_society_shop_catalog_cart.sql", "utf8");
const imageSql = readFileSync("drizzle/migrations/0255_limit_shop_image_upload_to_verified_server_path.sql", "utf8");
const grantsSql = readFileSync("drizzle/migrations/0258_revoke_shop_default_table_writes.sql", "utf8");
const joinSql = readFileSync("drizzle/migrations/0254_persist_join_request_status_without_replacement.sql", "utf8");
const availableHomesSql = readFileSync("drizzle/migrations/0257_filter_join_homes_by_selected_relationship.sql", "utf8");

describe("society marketplace shop", () => {
  it("converts rupee input into exact paise and rejects more than two decimals", () => {
    expect(parseRupeesToPaise("125.50")).toBe("12550");
    expect(parseRupeesToPaise("125.5")).toBe("12550");
    expect(parseRupeesToPaise("125.555")).toBeNull();
    expect(parseRupeesToPaise("-1")).toBeNull();
  });

  it("formats whole rupees and paise without floating point arithmetic", () => {
    expect(formatShopPrice("12550")).toBe("₹125.50");
    expect(formatShopPrice("12345600")).toBe("₹1,23,456");
  });

  it("allows signed-in browsing but only lets Super Admin RPCs write catalog data", () => {
    expect(catalogSql).toMatch(/GRANT SELECT ON public\.shop_categories TO authenticated;/);
    expect(catalogSql).toMatch(/GRANT SELECT ON public\.shop_products TO authenticated;/);
    expect(catalogSql).toMatch(/GRANT SELECT ON public\.shop_cart_items TO authenticated;/);
    expect(catalogSql).not.toMatch(/GRANT (?:INSERT|UPDATE|DELETE|ALL) ON public\.shop_(?:categories|products|cart_items) TO authenticated/i);
    expect(grantsSql).toMatch(/REVOKE ALL ON TABLE public\.shop_categories, public\.shop_products, public\.shop_cart_items FROM PUBLIC, anon, authenticated/);
    expect(catalogSql.match(/NOT public\.is_super_admin\(v_uid\)/g)?.length).toBe(3);
    expect(catalogSql).toMatch(/people read only their own shop cart[\s\S]*?user_id = \(select auth\.uid\(\)\)/);
  });

  it("keeps image reads signed-in and writes behind byte-checked server handling", () => {
    expect(catalogSql).toMatch(/CREATE POLICY "shop product images visible to eligible signed-in users" ON storage\.objects FOR SELECT TO authenticated[\s\S]*?bucket_id = 'marketplace-products'/);
    expect(imageSql).toMatch(/DROP POLICY IF EXISTS "Super Admin uploads shop product images"/);
    const upload = readFileSync("src/lib/shop.functions.ts", "utf8");
    expect(upload).toMatch(/\.middleware\(\[requireSupabaseAuth\]\)/);
    expect(upload.indexOf('context.supabase.rpc("is_super_admin"')).toBeLessThan(
      upload.indexOf('await import("@/integrations/supabase/client.server")'),
    );
    expect(upload).toMatch(/function sniffImage\(/);
    expect(upload).toMatch(/MAX_IMAGE_BYTES/);
    expect(upload).toMatch(/await import\("@\/integrations\/supabase\/client\.server"\)/);
  });

  it("keeps a pending join request unchanged on repeat submission", () => {
    expect(joinSql).toMatch(/v_pending\.society_id = _society_id AND v_pending\.flat_id IS NOT DISTINCT FROM _flat_id/);
    expect(joinSql).not.toMatch(/ON CONFLICT\s*\(user_id, society_id\)[\s\S]*?DO UPDATE/i);
    expect(joinSql).toMatch(/SELECT pv\.phone[\s\S]*?pv\.verified_at IS NOT NULL/);
  });

  it("filters homes already occupied for the selected relationship", () => {
    expect(availableHomesSql).toMatch(/fr\.relationship\s*=\s*_owner_or_tenant/);
    expect(availableHomesSql).toMatch(/COALESCE\(fr\.is_active,true\) AND fr\.moved_out_at IS NULL/);
  });

  it("blocks account completion when its database check fails", () => {
    const gate = readFileSync("src/components/auth/AccountCompletionGate.tsx", "utf8");
    expect(gate).toMatch(/if \(q\.isError\) \{/);
    expect(gate).not.toMatch(/if \(q\.isError\) return <>\{children\}/);
  });
});