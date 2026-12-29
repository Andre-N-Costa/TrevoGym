// OnlineExercises.js: gets the exercises of the app from the database, also without an
// account. So a new exercise gets to every phone without publishing the app again.

import { loadAppExercises, useAppExercises } from "../data/AppExercises.js";
import { writeWarning } from "../logs/Log.js";
import { callDatabase } from "./SupabaseProject.js";

// Called once, when the app opens. It also looks again when you come back to the app.
export function startExercises() {
  updateExercises();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") updateExercises();
  });
  window.addEventListener("online", updateExercises);
}

// The database only gives the list if it is not the one that is already here
async function updateExercises() {
  const { version } = useAppExercises.getState();
  try {
    const new_list = await callDatabase("get_exercises", { known_version: version });
    if (new_list) loadAppExercises(new_list);
  } catch (online_error) {
    writeWarning("exercises: not updated", { reason: online_error.message });
  }
}
