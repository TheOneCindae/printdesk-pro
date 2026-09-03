const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!url || !key) {
  console.error("Missing credentials");
  process.exit(1);
}

async function run() {
  const headers = {
    "apikey": key,
    "Authorization": `Bearer ${key}`
  };

  try {
    const res = await fetch(url + "/rest/v1/", { headers });
    const schema = await res.json();
    console.log("Tables:");
    console.log(Object.keys(schema.definitions || {}));
    console.log("\nPaths:");
    console.log(Object.keys(schema.paths || {}));
  } catch (err) {
    console.error("Error:", err);
  }
}

run();
