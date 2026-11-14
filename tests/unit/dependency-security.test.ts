import { readFileSync, existsSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("dependency security resolution", () => {
  it("resolves DOMPurify beyond the shadow-root template bypass affected range", () => {
    const manifest = JSON.parse(readFileSync("package.json", "utf8"));
    const lock = readFileSync("bun.lock", "utf8");
    expect(manifest.overrides.dompurify).toBe("3.4.17");
    const versions = [...lock.matchAll(/dompurify@(\d+\.\d+\.\d+)/g)].map((match) => match[1]);
    expect(versions.length).toBeGreaterThan(0);
    expect(versions.every((version) => version === "3.4.17")).toBe(true);
  });

  it("has only the canonical Bun lockfile for installers and scanners", () => {
    expect(existsSync("bun.lock")).toBe(true);
    expect(existsSync("package-lock.json")).toBe(false);
  });
});