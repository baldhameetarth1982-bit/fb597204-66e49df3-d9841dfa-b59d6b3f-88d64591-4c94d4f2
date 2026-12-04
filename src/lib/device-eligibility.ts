/**
 * Advanced-plan visitor device eligibility (owner rule).
 * Monthly total = (software ₹10 + optional management ₹10) × flats, before tax.
 * Eligible when that total is at least ₹1,500. Premium always gets a device;
 * Free and Basic never do. Display-only: provisioning must re-check server-side.
 */
export type TierKey = "free" | "basic" | "advanced" | "premium";
export const DEVICE_THRESHOLD_INR = 1500;
export const TIER_PRICE_INR: Record<TierKey, number> = { free: 0, basic: 8, advanced: 10, premium: 12 };
export const MANAGEMENT_ADDON_INR = 10;

export function monthlyTotalBeforeTax(tier: TierKey, flats: number, management: boolean): number {
  const n = Number.isFinite(flats) && flats > 0 ? Math.floor(flats) : 0;
  if (tier === "free") return 0;
  return n * (TIER_PRICE_INR[tier] + (management ? MANAGEMENT_ADDON_INR : 0));
}

export function deviceEligible(tier: TierKey, flats: number, management: boolean): boolean {
  if (tier === "premium") return true;
  if (tier !== "advanced") return false;
  return monthlyTotalBeforeTax(tier, flats, management) >= DEVICE_THRESHOLD_INR;
}
