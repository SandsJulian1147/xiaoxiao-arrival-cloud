import { createClient } from "@supabase/supabase-js";

export function getMissingSupabaseAdminEnv() {
  return [
    "NEXT_PUBLIC_SUPABASE_URL",
    "SUPABASE_SERVICE_ROLE_KEY"
  ].filter((name) => !process.env[name]);
}

export function hasSupabaseAdminEnv() {
  return getMissingSupabaseAdminEnv().length === 0;
}

export function createSupabaseAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new Error(`Missing Supabase admin environment variables: ${getMissingSupabaseAdminEnv().join(", ")}`);
  }

  return createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });
}
