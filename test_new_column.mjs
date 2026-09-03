import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!url || !key) {
  console.error("Missing credentials");
  process.exit(1);
}

const supabase = createClient(url, key);

async function run() {
  console.log("Attempting to insert an order with a new column 'customer_phone'...");
  const { data, error } = await supabase.from("orders").insert({
    customer_name: "Test Customer",
    item_description: "Test Item",
    type: "General",
    status: "pending",
    customer_phone: "1234567890" // new column
  }).select();

  if (error) {
    console.error("Insert failed:", error.message, error.details || "");
  } else {
    console.log("Insert succeeded! Data:", data);
  }
}

run();
