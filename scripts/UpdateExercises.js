// UpdateExercises.js: makes src/data/Exercises.json, the exercise list of the app.
// It is not part of the app. Run it only to get a newer list:
//
//   npm.cmd run update-exercises
//
// It downloads the list of free-exercise-db (https://github.com/yuhonas/free-exercise-db,
// public domain) and keeps only what the app uses. The instructions and the
// images are left out: the file gets much smaller, so the app opens faster.
// Then it adds the ones in ExtraExercises.js.

import { writeFileSync } from "node:fs";
import { extra_exercises } from "./ExtraExercises.js";

const source_address =
  "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json";
const result_file = "src/data/Exercises.json";

// "middle back" -> "middle_back", to be used in the text keys (muscle.middle_back)
function makeKey(name) {
  return name.replaceAll(" ", "_");
}

function makeAppExercise(source_exercise) {
  return {
    id: source_exercise.id,
    name: source_exercise.name,
    equipment: makeKey(source_exercise.equipment ?? "other"),
    primaryMuscles: source_exercise.primaryMuscles.map(makeKey),
    secondaryMuscles: source_exercise.secondaryMuscles.map(makeKey),
    // "static" = you hold the position, so it is counted in seconds and not in reps
    ...(source_exercise.force === "static" && { isTimed: true }),
  };
}

const response = await fetch(source_address);
if (!response.ok) throw new Error(`Download failed: ${response.status}`);
const source_exercises = await response.json();

const app_exercises = [...source_exercises.map(makeAppExercise), ...extra_exercises];
app_exercises.sort((first, second) => first.name.localeCompare(second.name, "en"));

// One exercise per line, so git shows clearly which ones changed
const exercise_lines = app_exercises.map((exercise) => JSON.stringify(exercise));
writeFileSync(result_file, `[\n${exercise_lines.join(",\n")}\n]\n`);
console.log(`${app_exercises.length} exercises saved in ${result_file}`);
