// Backup.js: saves all your data to a file, and reads it back.
//
//   Export -> makes the .json file -> saveFiles (FileShare.js)
//   Import -> choose the .json file -> it is checked -> loadBackup (AppData.js)
//
// The file has the same as the browser: { version: 3, state: { ... } }, only without
// the language and what belongs to the account, which stay as they are on each device.
// Valibot (https://valibot.dev) checks it, because a file with something missing
// or wrong would stop the app from opening.

import * as valibot from "valibot";
import { data_version, useAppData } from "./AppData.js";
import { saveFiles } from "./FileShare.js";
import { writeLog } from "../logs/Log.js";
import { getDateKey, week_days } from "../texts/TextFormat.js";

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
        id: valibot.pipe(valibot.string(), valibot.startsWith("own_")),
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
  const { plan_exercises, own_exercises, workout_sets } = useAppData.getState();
  const state = { plan_exercises, own_exercises, workout_sets };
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
  const result = await saveFiles([backup_file]);
  writeLog("backup: file made", { result });
}
