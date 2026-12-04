import { describe, it, expect } from "vitest";
import { deviceEligible, monthlyTotalBeforeTax } from "@/lib/device-eligibility";

describe("Advanced device eligibility", () => {
  it("75 flats with management qualifies, 74 does not", () => {
    expect(deviceEligible("advanced", 75, true)).toBe(true);
    expect(deviceEligible("advanced", 74, true)).toBe(false);
  });
  it("150 flats without management qualifies, 149 does not", () => {
    expect(deviceEligible("advanced", 150, false)).toBe(true);
    expect(deviceEligible("advanced", 149, false)).toBe(false);
  });
  it("Free and Basic never get a device; Premium always does", () => {
    expect(deviceEligible("free", 500, true)).toBe(false);
    expect(deviceEligible("basic", 500, true)).toBe(false);
    expect(deviceEligible("premium", 1, false)).toBe(true);
  });
  it("tax is not part of the total", () => {
    expect(monthlyTotalBeforeTax("advanced", 75, true)).toBe(1500);
  });
});
