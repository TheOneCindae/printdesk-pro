import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

console.log("URL:", url);
console.log("Key length:", key ? key.length : 0);

if (!url || !key) {
  console.error("Missing credentials in .env.local");
  process.exit(1);
}

const supabase = createClient(url, key);

async function run() {
  const { data, error } = await supabase.from("orders").select("*").limit(1);
  if (error) {
    console.error("Error fetching orders:", error);
  } else {
    console.log("Success! Data fetched:", data);
  }
}

run();
