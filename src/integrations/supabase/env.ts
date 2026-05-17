type RuntimeEnv = Record<string, string | undefined>;

const SUPABASE_URL_KEYS = ["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_URL"] as const;
const SUPABASE_PUBLISHABLE_KEY_KEYS = [
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_ANON_KEY",
  "SUPABASE_PUBLISHABLE_KEY",
] as const;
const SUPABASE_SERVICE_ROLE_KEY_KEYS = ["SUPABASE_SERVICE_ROLE_KEY"] as const;

function readProcessEnv(): RuntimeEnv {
  return typeof process !== "undefined" && process.env ? process.env : {};
}

export function getSupabasePublicConfig() {
  const processEnv = readProcessEnv();

  let url: string | undefined;
  let publishableKey: string | undefined;

  for (const key of SUPABASE_URL_KEYS) {
    if (processEnv[key]) {
      url = processEnv[key];
      break;
    }
  }

  for (const key of SUPABASE_PUBLISHABLE_KEY_KEYS) {
    if (processEnv[key]) {
      publishableKey = processEnv[key];
      break;
    }
  }

  if (!url) {
    throw missingSupabaseEnvError(SUPABASE_URL_KEYS);
  }

  if (!publishableKey) {
    throw missingSupabaseEnvError(SUPABASE_PUBLISHABLE_KEY_KEYS);
  }

  return { url, publishableKey };
}

function missingSupabaseEnvError(keys: readonly string[]): Error {
  return new Error(
    `Missing Supabase environment variable(s): ${keys.join(" or ")}. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY for client-side, or SUPABASE_SERVICE_ROLE_KEY for server-side.`,
  );
}

export function getSupabaseAdminConfig() {
  const processEnv = readProcessEnv();

  let url: string | undefined;
  let serviceRoleKey: string | undefined;

  for (const key of SUPABASE_URL_KEYS) {
    if (processEnv[key]) {
      url = processEnv[key];
      break;
    }
  }

  for (const key of SUPABASE_SERVICE_ROLE_KEY_KEYS) {
    if (processEnv[key]) {
      serviceRoleKey = processEnv[key];
      break;
    }
  }

  if (!url) {
    throw missingSupabaseEnvError(SUPABASE_URL_KEYS);
  }

  if (!serviceRoleKey) {
    throw missingSupabaseEnvError(SUPABASE_SERVICE_ROLE_KEY_KEYS);
  }

  return { url, serviceRoleKey };
}
