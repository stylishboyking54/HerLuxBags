import { createHmac, timingSafeEqual } from "crypto";

function getReceiptSecret(): string {
  return (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "herluxbags-receipt-secret"
  );
}

export function createReceiptToken(orderReference: string): string {
  return createHmac("sha256", getReceiptSecret())
    .update(orderReference.trim().toUpperCase())
    .digest("hex")
    .slice(0, 24);
}

export function verifyReceiptToken(orderReference: string, token: string): boolean {
  if (!orderReference || !token) return false;
  const expected = createReceiptToken(orderReference);
  const a = Buffer.from(expected);
  const b = Buffer.from(token.trim());
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function getReceiptNumber(orderReference: string): string {
  return orderReference.replace(/^HLB-/, "RCP-");
}

export function normalizePhoneDigits(phone: string): string {
  return phone.replace(/[^0-9]/g, "");
}

export function phonesMatch(storedPhone: string | null, inputPhone: string): boolean {
  if (!storedPhone) return false;
  const a = normalizePhoneDigits(storedPhone);
  const b = normalizePhoneDigits(inputPhone);
  if (!a || !b) return false;
  if (a === b) return true;
  // Match last 9 digits (e.g. +233241234567 vs 0241234567)
  return a.length >= 9 && b.length >= 9 && a.slice(-9) === b.slice(-9);
}
