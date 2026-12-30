import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

/**
 * Server-only Supabase client using the service-role key.
 * Never import this module into Client Components.
 *
 * The client is built on first use rather than at module load. createClient()
 * throws when the URL is empty, and a module-level call made that failure a
 * build error: `next build` evaluates every route module to collect page data,
 * so a deploy that had not yet been given its environment variables failed at
 * the build step instead of at the first request. Deferring construction turns
 * that into a runtime error with a message naming the missing variable, and
 * lets the build succeed on a platform where the variables are injected later.
 */
let client: SupabaseClient | null = null;

function getClient(): SupabaseClient {
  if (client) return client;

  if (!supabaseUrl || !serviceRoleKey) {
    const missing = [
      !supabaseUrl ? "NEXT_PUBLIC_SUPABASE_URL" : null,
      !serviceRoleKey ? "SUPABASE_SERVICE_ROLE_KEY" : null,
    ].filter(Boolean);
    throw new Error(
      `Supabase is not configured. Missing environment variable(s): ${missing.join(", ")}.`,
    );
  }

  client = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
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
 * The service-role client. A Proxy forwards every property to the real client,
 * constructing it on first access, so `supabaseAdmin.from(...)` and
 * `supabaseAdmin.rpc(...)` read the same as before while the underlying
 * client is no longer created at import time.
 */
export const supabaseAdmin: SupabaseClient = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    if (typeof prop === "symbol" || INTROSPECTION_PROPERTIES.has(prop)) {
      return undefined;
    }
    const value = getClient()[prop as keyof SupabaseClient];
    return typeof value === "function" ? value.bind(getClient()) : value;
  },
});
