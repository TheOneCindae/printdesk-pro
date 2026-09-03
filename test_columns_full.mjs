import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

async function run() {
  const headers = {
    "apikey": key,
    "Authorization": `Bearer ${key}`
  };
  try {
    const res = await fetch(url + "/rest/v1/", { headers });
    const schema = await res.json();
    console.log("All paths:", Object.keys(schema.paths || {}));
  } catch (err) {
    console.error("Error fetching OpenAPI doc:", err);
  }
}

run();
