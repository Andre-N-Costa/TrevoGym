// Backup.js: saves all your data to a file, and reads it back.
//
//   Export -> iPhone: share sheet -> "Save to Files" (or send it to yourself)
//          -> Android and computer: goes to the downloads
//   Import -> choose the .json file -> it is checked -> loadBackup (AppData.js)
//
// The file has the same as the browser: { version: 2, state: { ... } }, only without
// the language, which stays as you chose it on each device.
// Valibot (https://valibot.dev) checks it, because a file with something missing
// or wrong would stop the app from opening.

import * as valibot from "valibot";
import { data_version, useAppData } from "./AppData.js";
import { getDateKey, week_days } from "./TextFormat.js";

// 1, 2, 3...
const whole_number = valibot.pipe(
  valibot.number(),
  valibot.integer(),
  valibot.minValue(1),
);

// 0 = Monday ... 6 = Sunday
const week_day = valibot.picklist(week_days);

// What a good file looks like
const backup_shape = valibot.object({
  version: valibot.pipe(whole_number, valibot.maxValue(data_version)),
  state: valibot.object({
    plan_exercises: valibot.array(
      valibot.object({
        day: week_day,
        exerciseId: valibot.string(),
        sets: whole_number,
        reps: whole_number,
      }),
    ),
    own_exercises: valibot.array(
      valibot.object({
        id: valibot.string(),
        isOwn: valibot.literal(true),
        isDeleted: valibot.optional(valibot.boolean()),
        isTimed: valibot.optional(valibot.boolean()),
        name: valibot.string(),
        equipment: valibot.string(),
        primaryMuscles: valibot.array(valibot.string()),
        secondaryMuscles: valibot.array(valibot.string()),
      }),
    ),
    workout_sets: valibot.array(
      valibot.object({
        date: valibot.pipe(valibot.string(), valibot.isoDate()),
        exerciseId: valibot.string(),
        set: whole_number,
        weight: valibot.pipe(valibot.number(), valibot.minValue(0)),
        reps: whole_number,
      }),
    ),
  }),
});

export function makeBackupText() {
  const { language, ...state } = useAppData.getState();
  return JSON.stringify({ version: data_version, state }, null, 2);
}

// Text of a file -> the backup. Gives an error if it is not a good one.
export function readBackupText(backup_text) {
  return valibot.parse(backup_shape, JSON.parse(backup_text));
}

// Creates the file and lets you save it
export async function exportBackup() {
  const file_name = `trevogym-${getDateKey(new Date())}.json`;
  const backup_file = new File([makeBackupText()], file_name, { type: "application/json" });

  // The share sheet, where the iPhone can save it in Files
  if (navigator.canShare?.({ files: [backup_file] })) {
    try {
      await navigator.share({ files: [backup_file] });
      return;
    } catch (share_error) {
      if (share_error.name === "AbortError") return; // you closed the share sheet
      // Any other error: this phone does not share .json files, so it is downloaded
    }
  }

  // A normal download
  const file_url = URL.createObjectURL(backup_file);
  const download_link = document.createElement("a");
  download_link.href = file_url;
  download_link.download = file_name;
  download_link.click();
  URL.revokeObjectURL(file_url);
}
