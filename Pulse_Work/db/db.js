const { createClient } = require("@supabase/supabase-js");

let supabase;

exports.connect = async () => {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;

  if (!url || !key) {
    throw new Error("SUPABASE_URL and SUPABASE_SECRET_KEY must be configured");
  }

  supabase = createClient(url, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  const { error } = await supabase.from("users").select("id").limit(1);
  if (error) {
    supabase = undefined;
    throw new Error(`Supabase connection check failed: ${error.message}`);
  }

  console.log("Connected to Supabase");
};

exports.getClient = () => {
  if (!supabase) {
    throw new Error("Supabase has not been initialized");
  }
  return supabase;
};
