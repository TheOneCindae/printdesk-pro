const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!url || !key) {
  console.error("Missing credentials");
  process.exit(1);
}

const endpoints = [
  "/rest/v1/rpc/run_sql",
  "/admin/api/sql",
  "/sql",
  "/pg/sql",
  "/query"
];

async function checkEndpoint(path) {
  const headers = {
    "apikey": key,
    "Authorization": `Bearer ${key}`,
    "Content-Type": "application/json"
  };

  const body = JSON.stringify({ query: "SELECT 1" });

  try {
    const res = await fetch(url + path, {
      method: "POST",
      headers,
      body
    });
    console.log(`Path: ${path} -> Status: ${res.status}`);
    const text = await res.text();
    console.log(`Response: ${text.substring(0, 200)}`);
  } catch (err) {
    console.log(`Path: ${path} -> Error: ${err.message}`);
  }
}

async function run() {
  for (const ep of endpoints) {
    await checkEndpoint(ep);
  }
}

run();
