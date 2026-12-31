// Public Supabase client – used in the browser (login, public reads)
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export function isSupabaseConfigured(): boolean {
  return Boolean(supabaseUrl && supabaseAnonKey);
}

/**
 * The browser client is created on first use rather than at module load.
 *
 * NEXT_PUBLIC_ variables are inlined into the client bundle at build time, so
 * a build made without them ships a bundle whose URL and key are undefined.
 * createClient() throws on an empty URL, which would have turned that into a
 * blank page for every shopper rather than a message. Building the client
 * lazily means the failure happens at the call site, where the checkout and
 * sign-in flows can explain what went wrong.
 */
let client: SupabaseClient | null = null;

function getClient(): SupabaseClient {
  if (client) return client;

  if (!supabaseUrl || !supabaseAnonKey) {
    const missing = [
      !supabaseUrl ? "NEXT_PUBLIC_SUPABASE_URL" : null,
      !supabaseAnonKey ? "NEXT_PUBLIC_SUPABASE_ANON_KEY" : null,
    ].filter(Boolean);
    throw new Error(
      `Supabase is not configured. Missing environment variable(s): ${missing.join(", ")}.`,
    );
  }

  client = createClient(supabaseUrl, supabaseAnonKey);
  return client;
}

/**
 * Properties that the runtime reaches for on any object it is handed —
 * `then` when awaiting it, `constructor` and the inspection symbols when
 * logging it. Reading them must never throw, or a missing configuration
 * would surface as an unrelated failure inside a logging call.
 */
const INTROSPECTION_PROPERTIES = new Set(["then", "constructor", "inspect", "toJSON"]);

/**
 * The public client. A Proxy forwards every property to the real client,
 * constructing it on first access, so `supabase.auth.signInWithPassword(...)`
 * reads the same as before while nothing is constructed at import time.
 */
export const supabase: SupabaseClient = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    if (typeof prop === "symbol" || INTROSPECTION_PROPERTIES.has(prop)) {
      return undefined;
    }
    const value = getClient()[prop as keyof SupabaseClient];
    return typeof value === "function" ? value.bind(getClient()) : value;
  },
});
