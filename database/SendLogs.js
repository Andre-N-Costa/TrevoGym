// SendLogs.js: gets the logs from the app and sends them by email. It does not run in
// the app: it is an Edge Function of Supabase, with the name send-logs. How to put it there:
// "The email with the logs", in README.md.
//
// The two secrets are only in Supabase, never in this file:
//   GMAIL_ADDRESS        the Gmail account of the app: it sends them to itself
//   GMAIL_APP_PASSWORD   its app password, the 16 letters

import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import nodemailer from "npm:nodemailer@7";

const max_size = 8_000_000; // letters of all the files together
const file_name = /^log-\d{4}-\d{2}-\d{2}\.txt$/;

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return answer(200, "ok"); // the browser asks first
  try {
    const { files } = await request.json();
    if (!areLogs(files)) return answer(400, "these are not logs");
    if (!(await isAllowed())) return answer(429, "too many emails today");
    await sendEmail(files);
    return answer(200, "sent");
  } catch (send_error) {
    console.error(send_error); // seen in Supabase > Edge Functions > send-logs > Logs
    return answer(500, "not sent");
  }
});

function answer(status, message) {
  return Response.json({ message }, { status, headers: corsHeaders });
}

// Anybody can call this address, so it only takes what the app sends
function areLogs(files) {
  if (!Array.isArray(files) || files.length === 0 || files.length > 8) return false;
  const isLog = (file) => file_name.test(file?.name) && typeof file.text === "string";
  if (!files.every(isLog)) return false;
  return files.reduce((size, { text }) => size + text.length, 0) <= max_size;
}

async function isAllowed() {
  const { default: secret_key } = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS"));
  const database = createClient(Deno.env.get("SUPABASE_URL"), secret_key);
  const { data, error } = await database.rpc("allow_log_email"); // Logs.sql
  if (error) throw error;
  return data;
}

async function sendEmail(files) {
  const gmail_address = Deno.env.get("GMAIL_ADDRESS");
  const gmail = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465, // Supabase does not let 25 and 587 out
    secure: true,
    auth: { user: gmail_address, pass: Deno.env.get("GMAIL_APP_PASSWORD") },
  });
  await gmail.sendMail({
    from: `TrevoGym <${gmail_address}>`,
    to: gmail_address,
    subject: "TrevoGym: logs of an error",
    text: "The logs of the last days. Look for ERROR, from the end to the start.",
    attachments: files.map(({ name, text }) => ({ filename: name, content: text })),
  });
}
