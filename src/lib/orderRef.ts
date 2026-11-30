import { randomBytes } from "crypto";

/**
 * Generates a unique, human-readable HerLuxBags order reference, e.g. HLB-20261130-A9F2C1.
 */
export function generateOrderReference(): string {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const suffix = randomBytes(3).toString("hex").toUpperCase();
  return `HLB-${date}-${suffix}`;
}
