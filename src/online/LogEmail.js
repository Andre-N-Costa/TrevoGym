// LogEmail.js: sends the logs of the last days to who made the app, by email.
//
//   ErrorScreen.jsx -> sendLogs() -> database/SendLogs.js, in Supabase -> email
//
// The address and the password of the email are only in Supabase: this code is public.

import { readLogFiles, writeLog, writeWarning } from "../logs/Log.js";
import { supabase } from "./SupabaseProject.js";

const max_file_size = 1_000_000; // letters of each day: the last ones, if there are more

// Gives the key of the message to show
export async function sendLogs() {
  const files = await readFiles();
  if (!files) return "error.logs_missing";
  const { error } = await supabase.functions.invoke("send-logs", {
    body: { files },
    timeout: 30000, // 30 seconds
  });
  if (error) {
    writeWarning("logs: not sent", { reason: String(error) });
    return "error.logs_not_sent";
  }
  writeLog("logs: sent");
  return "error.logs_sent";
}

// [{ name: "log-2026-12-28.txt", text }], or null if this phone cannot write logs
async function readFiles() {
  try {
    const files = await readLogFiles();
    const getFile = async (file) => ({
      name: file.name,
      text: (await file.text()).slice(-max_file_size),
    });
    return await Promise.all(files.map(getFile));
  } catch {
    return null;
  }
}
