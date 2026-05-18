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

function readWindowEnv(key: string): string | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as Record<string, string | undefined>;
  return w[key];
}

export function getSupabasePublicConfig() {
  const processEnv = readProcessEnv();

  const url =
    // prefer explicit NEXT_PUBLIC runtime keys (these are inlined by bundlers)
    (typeof process !== "undefined" && process.env && process.env.NEXT_PUBLIC_SUPABASE_URL) ||
    (typeof process !== "undefined" && process.env && process.env.SUPABASE_URL) ||
    // fallback to read from processEnv in non-bundled environments
    processEnv[SUPABASE_URL_KEYS[0]] || processEnv[SUPABASE_URL_KEYS[1]] ||
    // final fallback: check for values exposed on the global/window (useful in some runtimes)
    readWindowEnv(SUPABASE_URL_KEYS[0]) || readWindowEnv(SUPABASE_URL_KEYS[1]);

  const publishableKey =
    (typeof process !== "undefined" && process.env && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) ||
    (typeof process !== "undefined" && process.env && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) ||
    (typeof process !== "undefined" && process.env && process.env.SUPABASE_ANON_KEY) ||
    (typeof process !== "undefined" && process.env && process.env.SUPABASE_PUBLISHABLE_KEY) ||
    processEnv[SUPABASE_PUBLISHABLE_KEY_KEYS[0]] ||
    processEnv[SUPABASE_PUBLISHABLE_KEY_KEYS[1]] ||
    processEnv[SUPABASE_PUBLISHABLE_KEY_KEYS[2]] ||
    processEnv[SUPABASE_PUBLISHABLE_KEY_KEYS[3]] ||
    readWindowEnv(SUPABASE_PUBLISHABLE_KEY_KEYS[0]) ||
    readWindowEnv(SUPABASE_PUBLISHABLE_KEY_KEYS[1]) ||
    readWindowEnv(SUPABASE_PUBLISHABLE_KEY_KEYS[2]) ||
    readWindowEnv(SUPABASE_PUBLISHABLE_KEY_KEYS[3]);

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
  const url =
    (typeof process !== "undefined" && process.env && process.env.NEXT_PUBLIC_SUPABASE_URL) ||
    (typeof process !== "undefined" && process.env && process.env.SUPABASE_URL) ||
    processEnv[SUPABASE_URL_KEYS[0]] ||
    processEnv[SUPABASE_URL_KEYS[1]] ||
    readWindowEnv(SUPABASE_URL_KEYS[0]) || readWindowEnv(SUPABASE_URL_KEYS[1]);

  const serviceRoleKey =
    (typeof process !== "undefined" && process.env && process.env.SUPABASE_SERVICE_ROLE_KEY) ||
    processEnv[SUPABASE_SERVICE_ROLE_KEY_KEYS[0]] ||
    readWindowEnv(SUPABASE_SERVICE_ROLE_KEY_KEYS[0]);

  if (!url) {
    throw missingSupabaseEnvError(SUPABASE_URL_KEYS);
  }

  if (!serviceRoleKey) {
    throw missingSupabaseEnvError(SUPABASE_SERVICE_ROLE_KEY_KEYS);
  }

  return { url, serviceRoleKey };
}
