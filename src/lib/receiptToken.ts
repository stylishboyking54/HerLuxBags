import { createHmac, timingSafeEqual } from "crypto";

/** Receipt links stay usable for a week, then the customer re-verifies by phone. */
const TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;

/**
 * Secret used to sign receipt links. Deliberately has no insecure fallback:
 * the anon key is public, and a shared literal in a readable repo would let
 * anyone mint a token for any order.
 */
function getReceiptSecret(): string {
  const secret = process.env.RECEIPT_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) {
    throw new Error(
      "RECEIPT_SECRET (or SUPABASE_SERVICE_ROLE_KEY) is required to sign receipt links.",
    );
  }
  return secret;
}

function sign(payload: string): string {
  return createHmac("sha256", getReceiptSecret()).update(payload).digest("hex");
}

export function createReceiptToken(orderReference: string): string {
  const expiresAt = Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS;
  const ref = orderReference.trim().toUpperCase();
  return `${expiresAt}.${sign(`${ref}.${expiresAt}`).slice(0, 32)}`;
}

export function verifyReceiptToken(orderReference: string, token: string): boolean {
  if (!orderReference || !token) return false;

  const [expiresRaw, signature] = token.trim().split(".");
  const expiresAt = Number(expiresRaw);
  if (!signature || !Number.isInteger(expiresAt)) return false;
  if (expiresAt < Math.floor(Date.now() / 1000)) return false;

  const ref = orderReference.trim().toUpperCase();
  const expected = sign(`${ref}.${expiresAt}`).slice(0, 32);
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function getReceiptNumber(orderReference: string): string {
  return orderReference.replace(/^HLB-/, "RCP-");
}

export function normalizePhoneDigits(phone: string): string {
  return phone.replace(/[^0-9]/g, "");
}

/**
 * Reduces a locally typed number to one comparable form. Ghanaian customers
 * enter 024..., 24... and +233 24... interchangeably, so all three resolve to
 * 23324.... Numbers that do not fit the Ghanaian shapes are compared as
 * entered, digit for digit.
 */
export function canonicalizePhone(raw: string): string {
  const digits = normalizePhoneDigits(raw);
  if (digits.length === 10 && digits.startsWith("0")) return `233${digits.slice(1)}`;
  if (digits.length === 9) return `233${digits}`;
  return digits;
}

export function phonesMatch(storedPhone: string | null, inputPhone: string): boolean {
  if (!storedPhone) return false;
  const a = canonicalizePhone(storedPhone);
  const b = canonicalizePhone(inputPhone);
  if (!a || !b || a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a), Buffer.from(b));
}