/**
 * Creates the HerLuxBags administrator.
 *
 * The schema cannot do this part on its own: an administrator is a Supabase
 * Auth user (an email and password, held in Supabase's own auth system) plus a
 * row in public.admin_profiles (which the app checks). The row is plain SQL;
 * the auth user is not, so this script creates it through the admin API using
 * the service-role key.
 *
 * Run it once, from the project root, after db/INITIAL_SCHEMA.sql:
 *
 *   node db/create-admin.mjs you@example.com "Your Name" "your-password"
 *
 * The password is passed as an argument rather than read from an environment
 * variable so it does not linger in a shell history file, and it is never
 * written to disk or printed. The service-role key comes from .env, which is
 * gitignored.
 *
 * The script is idempotent: running it again for an email that already exists
 * updates the admin_profiles row rather than failing, so it doubles as the
 * "make this person an admin" command.
 */

import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = join(dirname(fileURLToPath(import.meta.url)), "..");

/** Reads one variable out of .env, ignoring comments and blank lines. */
function readEnvVar(name) {
  const contents = readFileSync(join(projectRoot, ".env"), "utf8");
  for (const line of contents.split(/\r?\n/)) {
    const match = line.match(new RegExp(`^${name}=(.*)$`));
    if (match) return match[1].trim();
  }
  return undefined;
}

const [emailArg, nameArg, passwordArg] = process.argv.slice(2);

if (!emailArg || !passwordArg) {
  console.error(
    "Usage: node db/create-admin.mjs <email> <name> <password>\n" +
      "Example: node db/create-admin.mjs you@example.com \"Your Name\" \"s3cret-passphrase\"",
  );
  process.exit(1);
}

const url = readEnvVar("NEXT_PUBLIC_SUPABASE_URL");
const serviceRoleKey = readEnvVar("SUPABASE_SERVICE_ROLE_KEY");

if (!url || !serviceRoleKey) {
  console.error(
    "NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env",
  );
  process.exit(1);
}

const email = emailArg.trim().toLowerCase();
const name = (nameArg ?? "Administrator").trim();
const supabase = createClient(url, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// 1. The auth user. email_confirm: true because the app signs in immediately;
//    an unconfirmed account cannot authenticate, and there is no email
//    confirmation flow in this project.
let userId = null;

const { data: created, error: createError } = await supabase.auth.admin.createUser({
  email,
  password: passwordArg,
  email_confirm: true,
  user_metadata: { name },
});

if (createError) {
  // "already registered" is not a failure here: the point of this script is
  // to guarantee that an admin exists for this email, and it may already.
  const alreadyExists = /already|registered|exists/i.test(createError.message);
  if (!alreadyExists) {
    console.error(`Could not create the auth user: ${createError.message}`);
    process.exit(1);
  }
  console.log("Auth user already exists — reusing it.");

  const { data: listed } = await supabase.auth.admin.listUsers({ perPage: 1000 });
  const match = listed?.users?.find((u) => u.email?.toLowerCase() === email);
  if (!match) {
    console.error(
      "The auth user exists but could not be found. Check the Authentication > Users list.",
    );
    process.exit(1);
  }
  userId = match.id;

  // Reset the password so the supplied one definitely works.
  const { error: updateError } = await supabase.auth.admin.updateUserById(userId, {
    password: passwordArg,
    email_confirm: true,
  });
  if (updateError) {
    console.error(`Could not set the password: ${updateError.message}`);
    process.exit(1);
  }
  console.log("Password updated.");
} else {
  userId = created.user.id;
  console.log("Auth user created.");
}

// 2. The admin_profiles row. This is the table the app actually checks —
//    verifyAdminToken requires an active row here, not just a valid JWT.
const { error: profileError } = await supabase
  .from("admin_profiles")
  .upsert(
    { email, name, role: "owner", auth_user_id: userId, is_active: true },
    { onConflict: "email" },
  );

if (profileError) {
  console.error(`Could not write admin_profiles: ${profileError.message}`);
  console.error(
    "If this says the relation does not exist, run db/INITIAL_SCHEMA.sql first.",
  );
  process.exit(1);
}

console.log(`\nAdministrator ready: ${email}`);
console.log(`  auth user id: ${userId}`);
console.log(`  profile row:  admin_profiles (role=owner, is_active=true)`);
console.log(`\nSign in at /admin/login with ${email}.`);
