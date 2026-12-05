import { describe, expect, it } from "vitest";
import { sanitizeNextPath } from "@/lib/safe-next";

describe("post-sign-in return path", () => {
  it("keeps same-site paths", () => {
    expect(sanitizeNextPath("/society/dashboard")).toBe("/society/dashboard");
    expect(sanitizeNextPath("/app/bills?tab=due")).toBe("/app/bills?tab=due");
  });
  it.each([
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "javascript:alert(1)",
    "data:text/html,x",
    "society",
    "/ space",
    "/a\nb",
    "",
    "/" + "a".repeat(2048),
  ])("rejects %j", (v) => expect(sanitizeNextPath(v)).toBeUndefined());
  it("rejects non-strings", () => {
    expect(sanitizeNextPath(undefined)).toBeUndefined();
    expect(sanitizeNextPath(["/x"])).toBeUndefined();
  });
});
