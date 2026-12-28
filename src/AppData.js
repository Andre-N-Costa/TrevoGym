// AppData.js: everything you create in the app. This is the ONLY file that
// changes it. Zustand (https://github.com/pmndrs/zustand) keeps it, redraws the
// components that use it, and saves it in the browser (localStorage).
//
//   {
//     plan_exercises: [{ day: 1, exerciseId: "Barbell_Squat", sets: 3, reps: 10 }],
//                        (day: 0 = Sunday, 1 = Monday ... 6 = Saturday)
//     own_exercises:  [{ id: "own_1798473600000", isOwn: true, name: "Pec deck",
//                        equipment: "machine", primaryMuscles: ["chest"],
//                        secondaryMuscles: [] }]
//   }
//
// In a component:
//   const plan_exercises = useAppData((data) => data.plan_exercises);

import { create } from "zustand";
import { persist } from "zustand/middleware";

const empty_data = { plan_exercises: [], own_exercises: [] };

export const useAppData = create(
  persist(() => empty_data, { name: "trevogym-data", version: 1 }),
);

// setState gives the data as it is now, and gets the new version of what changes
const changeData = useAppData.setState;

// ---------- Weekly plan ----------

// An exercise is only once in each day, so these two find it
function isSame(plan_exercise, day, exercise_id) {
  return plan_exercise.day === day && plan_exercise.exerciseId === exercise_id;
}

export function addPlanExercise(day, exercise_id) {
  removePlanExercise(day, exercise_id);
  const new_exercise = { day, exerciseId: exercise_id, sets: 3, reps: 10 };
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

// Also takes it out of every day of the plan
export function deleteOwnExercise(exercise_id) {
  changeData((data) => ({
    own_exercises: data.own_exercises.filter((exercise) => exercise.id !== exercise_id),
    plan_exercises: data.plan_exercises.filter(
      (plan_exercise) => plan_exercise.exerciseId !== exercise_id,
    ),
  }));
}
