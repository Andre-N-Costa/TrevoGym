// Log.js: writes what happens in the app to files, one for each day.
//
//   writeLog("workout: set saved", { weight: 60 })          INFO: something happened
//   writeWarning("workout: set refused", { weight: "6o" })  WARN: the app said no
//   writeError("app: error", error)                         ERROR: a problem in the code
//
//   logs/
//     log-2026-12-27.txt
//     log-2026-12-28.txt
//
//   22:58:02 INFO  workout: set saved {"weight":60}
//       at changeData (src/data/AppData.js:68)                where it was written
//       at saveWorkoutSet (src/data/AppData.js:182)           who called it, and so on
//       at onDoneTap (src/components/SetRow.jsx:71)
//
// The first event of a day creates its file, and deletes the ones that are not of
// the last 7 days. "logs" is a folder that the browser keeps only for this app
// (https://developer.mozilla.org/docs/Web/API/File_System_API/Origin_private_file_system).
// No other app opens it, so Settings has a button that saves the files outside.
//
// While developing (F5), the same text is in the console of the browser, and Vite
// sends it to the terminal of VS Code (forwardConsole, in vite.config.js).
//
// It needs iOS 26 or newer. Without it, or if a file cannot be written, the app
// works the same, only without logs.

import { getCodePlaces } from "./CodePlace.js";
import { app_version } from "../Version.js";

const folder_name = "logs";
const kept_days = 7; // today and the 6 days before

// The function of the console for each level, so warnings are yellow and errors are red
const console_functions = { INFO: "log", WARN: "warn", ERROR: "error" };
let is_in_console = false;

let waiting_events = []; // not in a file yet

// Runs once, when the app opens (Main.jsx)
export function startLog() {
  is_in_console = import.meta.env.DEV; // true with F5, false in the published app
  // The version, because the numbers of the lines are the ones of that version
  writeLog("app: opened", { version: app_version, browser: navigator.userAgent });
  // "hidden" = you went to another app; "visible" = you came back
  document.addEventListener("visibilitychange", () =>
    writeLog(`app: ${document.visibilityState}`, { version: app_version }),
  );
  // Every error that no other part of the code takes care of
  window.addEventListener("error", (error_event) =>
    writeError("app: error", error_event.error ?? error_event.message),
  );
  window.addEventListener("unhandledrejection", (error_event) =>
    writeError("app: error", error_event.reason),
  );
}

export function writeLog(event_name, details = {}) {
  return addEvent("INFO", event_name, JSON.stringify(details), new Error());
}

export function writeWarning(event_name, details = {}) {
  return addEvent("WARN", event_name, JSON.stringify(details), new Error());
}

export function writeError(event_name, error) {
  return addEvent("ERROR", event_name, String(error), error);
}

// source_error = an error made where the event happened: it knows that place.
// It never gives an error, because a problem in the logs must not stop the app.
async function addEvent(level, event_name, details, source_error) {
  try {
    const now = new Date();
    const time = now.toLocaleTimeString("sv-SE");
    waiting_events.push({
      file_name: getFileName(now),
      level,
      text: `${time} ${level.padEnd(5)} ${event_name} ${details}`,
      source_error,
    });
    await useFolder(saveWaitingEvents);
  } catch (log_error) {
    console.warn("Log not saved:", log_error);
  }
}

// The files of the last days, the oldest first. They are copies, because the ones in
// the folder can change while you choose where to save them.
export function readLogFiles() {
  return useFolder(async (folder) => {
    const file_names = (await Array.fromAsync(folder.keys())).sort();
    const files = file_names.map(async (file_name) => {
      const file_handle = await folder.getFileHandle(file_name);
      const text = await (await file_handle.getFile()).text();
      return new File([text], file_name, { type: "text/plain" });
    });
    return Promise.all(files);
  });
}

// ---------- Folder ----------

// Swedish dates are written like in the data: "2026-12-28"
function getFileName(date) {
  return `log-${date.toLocaleDateString("sv-SE")}.txt`;
}

// Gives the folder to doWork. The lock makes the others wait for their turn, also
// when the app is open in two tabs, so no line is lost.
function useFolder(doWork) {
  return navigator.locks.request("trevogym-logs", async () => {
    if (!window.FileSystemFileHandle?.prototype.createWritable) {
      throw new Error("this browser cannot write files");
    }
    const app_folder = await navigator.storage.getDirectory();
    return doWork(await app_folder.getDirectoryHandle(folder_name, { create: true }));
  });
}

// The first one to get here saves the events of all, so the others have nothing to do
async function saveWaitingEvents(folder) {
  const events_by_file = Map.groupBy(waiting_events, (event) => event.file_name);
  waiting_events = [];
  for (const [file_name, events] of events_by_file) {
    const texts = await Promise.all(events.map(getFullText));
    const file_handle = await folder.getFileHandle(file_name, { create: true });
    const { size } = await file_handle.getFile();
    const file_writer = await file_handle.createWritable({ keepExistingData: true });
    const data = texts.join("");
    await file_writer.write({ type: "write", position: size, data }); // at the end
    await file_writer.close();
    if (size === 0) await deleteOldFiles(folder); // a new day
  }
}

// The event, and below it the places of your code, from the last one to the first
async function getFullText({ level, text, source_error }) {
  const places = await getCodePlaces(source_error);
  const place_lines = places
    .filter((place) => !place.includes("src/logs/Log.js:"))
    .map((place) => `    at ${place}`);
  // An error that never went through your code: its stack, as the browser wrote it
  if (level === "ERROR" && place_lines.length === 0) place_lines.push(source_error?.stack);
  const full_text = [text, ...place_lines].join("\n");
  if (is_in_console) console[console_functions[level]](full_text);
  return `${full_text}\n`;
}

async function deleteOldFiles(folder) {
  const oldest_date = new Date();
  oldest_date.setDate(oldest_date.getDate() - (kept_days - 1));
  for (const file_name of await Array.fromAsync(folder.keys())) {
    if (file_name < getFileName(oldest_date)) await folder.removeEntry(file_name);
  }
}
