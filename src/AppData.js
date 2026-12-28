// AppData.js: everything you create in the app. This is the ONLY file that
// changes it. Zustand (https://github.com/pmndrs/zustand) keeps it, redraws the
// components that use it, and saves it in the browser (localStorage).
//
//   {
//     plan_exercises: [{ day: 0, exerciseId: "Barbell_Squat", sets: 3, reps: 10 }],
//                        (day: 0 = Monday ... 6 = Sunday)
//     own_exercises:  [{ id: "own_1798473600000", isOwn: true, name: "Pec deck",
//                        equipment: "machine", primaryMuscles: ["chest"],
//                        secondaryMuscles: [] }],
//                        (isTimed: true = counted in seconds, not in reps)
//                        (isDeleted: true = you deleted it)
//     workout_sets:   [{ date: "2026-12-28", exerciseId: "Barbell_Squat",
//                        set: 1, weight: 62.5, reps: 10 }],  (weight in kg)
//                        (reps: seconds, in the exercises with isTimed)
//     language:       "pt"                                   (or "en")
//   }
//
// In a component:
//   const plan_exercises = useAppData((data) => data.plan_exercises);

import { create } from "zustand";
import { persist } from "zustand/middleware";

const empty_data = {
  plan_exercises: [],
  own_exercises: [],
  workout_sets: [],
  language: "pt",
};

// The name of your data in the browser, and the version of its shape
const data_name = "trevogym-data";
export const data_version = 2;

export const useAppData = create(
  persist(() => empty_data, {
    name: data_name,
    version: data_version,
    migrate: updateOldData,
  }),
);

// Runs once, when the saved data has an older version than the one above.
// In version 1 the week started on Sunday (0); now Monday is 0 and Sunday is 6.
function updateOldData(old_data) {
  const old_exercises = old_data.plan_exercises ?? [];
  return {
    ...old_data,
    plan_exercises: old_exercises.map((item) => ({ ...item, day: (item.day + 6) % 7 })),
  };
}

// setState gives the data as it is now, and gets the new version of what changes
const changeData = useAppData.setState;

// ---------- Settings ----------

export function changeLanguage(language) {
  changeData({ language });
}

// Replaces everything but the language with a backup ({ version, state }, already
// checked by Backup.js). It is saved and opened again, so an old version is updated.
export async function loadBackup(backup) {
  const { language } = useAppData.getState();
  const new_data = { ...backup, state: { ...backup.state, language } };
  window.localStorage.setItem(data_name, JSON.stringify(new_data));
  await useAppData.persist.rehydrate();
}

// ---------- Weekly plan ----------

// An exercise is only once in each day, so these two find it
function isSame(plan_exercise, day, exercise_id) {
  return plan_exercise.day === day && plan_exercise.exerciseId === exercise_id;
}

export function addPlanExercise(day, exercise_id, reps = 10) {
  removePlanExercise(day, exercise_id);
  const new_exercise = { day, exerciseId: exercise_id, sets: 3, reps };
  changeData((data) => ({ plan_exercises: [...data.plan_exercises, new_exercise] }));
}

// changes = what is different: { sets: 4 }
export function changePlanExercise(day, exercise_id, changes) {
  changeData((data) => ({
    plan_exercises: data.plan_exercises.map((plan_exercise) =>
      isSame(plan_exercise, day, exercise_id)
        ? { ...plan_exercise, ...changes }
        : plan_exercise,
    ),
  }));
}

export function removePlanExercise(day, exercise_id) {
  changeData((data) => ({
    plan_exercises: data.plan_exercises.filter(
      (plan_exercise) => !isSame(plan_exercise, day, exercise_id),
    ),
  }));
}

// Two exercises of the plan, as they are in the data, change places
export function swapPlanExercises(first_exercise, second_exercise) {
  changeData((data) => ({
    plan_exercises: data.plan_exercises.map((plan_exercise) => {
      if (plan_exercise === first_exercise) return second_exercise;
      if (plan_exercise === second_exercise) return first_exercise;
      return plan_exercise;
    }),
  }));
}

// ---------- Your own exercises ----------

// Adds the exercise, or replaces the one with the same id
export function saveOwnExercise(exercise) {
  changeData((data) => ({
    own_exercises: [
      ...data.own_exercises.filter((own_exercise) => own_exercise.id !== exercise.id),
      exercise,
    ],
  }));
}

// Takes it out of the search and of every day of the plan. It stays saved, with
// isDeleted, because the workouts you already did still need its name.
export function deleteOwnExercise(exercise_id) {
  changeData((data) => ({
    own_exercises: data.own_exercises.map((exercise) =>
      exercise.id === exercise_id ? { ...exercise, isDeleted: true } : exercise,
    ),
    plan_exercises: data.plan_exercises.filter(
      (plan_exercise) => plan_exercise.exerciseId !== exercise_id,
    ),
  }));
}

// ---------- Workout ----------

// Adds the set, or replaces the one with the same date, exercise and number
export function saveWorkoutSet(new_set) {
  removeWorkoutSet(new_set.date, new_set.exerciseId, new_set.set);
  changeData((data) => ({ workout_sets: [...data.workout_sets, new_set] }));
}

export function removeWorkoutSet(date, exercise_id, set_number) {
  changeData((data) => ({
    workout_sets: data.workout_sets.filter(
      (item) =>
        item.date !== date || item.exerciseId !== exercise_id || item.set !== set_number,
    ),
  }));
}
