// SupabaseProject.js: the connection to Supabase (https://supabase.com), which keeps the
// accounts and a copy of the data of each one, in a PostgreSQL database (folder database/).
//
// Its address and key are not here: they are in .env.local, a file that git ignores
// (.env.example shows how to make it). What protects the data are the rules in
// database/Tables.sql.

import { createClient } from "@supabase/supabase-js";

// What comes after "#" in the address, when you open the link of the email to choose
// another password. Read now, because Supabase takes it out of there.
const link_details = new URLSearchParams(window.location.hash.slice(1));
export const is_password_link = link_details.get("type") === "recovery";
export const link_error = link_details.get("error_code"); // null = none

// 540 = the project is paused, after a week almost without use. As 503 ("not now"), it is
// like having no internet: you stay signed in, and the app tries again later.
async function fetchOnline(address, options) {
  const answer = await fetch(address, options);
  return answer.status === 540 ? new Response(null, { status: 503 }) : answer;
}

// It also keeps you signed in when the app closes (in localStorage).
// Without address and key the app still opens, and only the account does not work.
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL || "https://missing.invalid",
  import.meta.env.VITE_SUPABASE_KEY || "missing",
  { global: { fetch: fetchOnline } },
);

// Calls a function of database/Functions.sql. It gives up after 15 seconds.
export async function callDatabase(function_name, details) {
  const { data, error } = await supabase
    .rpc(function_name, details)
    .abortSignal(AbortSignal.timeout(15000));
  if (error) throw error;
  return data;
}
