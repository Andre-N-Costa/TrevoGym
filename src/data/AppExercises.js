// AppExercises.js: the exercises of the app, the same for everyone.
//
// The app comes with a list (Exercises.json), so it works without internet from the first
// time. When the one in the database changes, OnlineExercises.js puts it here, and it is
// saved in the phone, apart from your data: it is only written when it changes.

import { create } from "zustand";
import { persist } from "zustand/middleware";
import first_exercises from "./Exercises.json";
import { writeLog } from "../logs/Log.js";

export const useAppExercises = create(
  // version: a text that is another one when anything in the list changes ("" = the first)
  persist(() => ({ version: "", exercises: first_exercises }), {
    name: "trevogym-exercises",
  }),
);

export function loadAppExercises({ version, exercises }) {
  useAppExercises.setState({ version, exercises });
  writeLog("exercises: new list", { exercises: exercises.length });
}
