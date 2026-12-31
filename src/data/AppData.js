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
//     account:        { id: "...", email: "..." }            (null = signed out)
//     unsent_changes: { "plan_days 0": { ... } }              what your account does not
//                        have yet (DataChanges.js). Always empty without an account
//     closed_account_id: "..."                               the account closed by itself,
//                        and this data is still of that one (null = no)
//   }
//
// In a component:
//   const plan_exercises = useAppData((data) => data.plan_exercises);
//
// Every change has a name and goes to the logs (Log.js).

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { applyChanges, getChanges, removeSent } from "./DataChanges.js";
import { writeError, writeLog } from "../logs/Log.js";

const empty_data = {
  plan_exercises: [],
  own_exercises: [],
  workout_sets: [],
  language: "pt",
  account: null,
  unsent_changes: {},
  closed_account_id: null,
};

// The name of your data in the browser, and the version of its shape
const data_name = "trevogym-data";
const data_version = 3;

export const useAppData = create(
  persist(() => empty_data, {
    name: data_name,
    version: data_version,
    migrate: updateOldData,
    onRehydrateStorage: () => onDataRead,
  }),
);

// The app open in two tabs: what one changes also changes in the other
window.addEventListener("storage", ({ key }) => {
  if (key === data_name) useAppData.persist.rehydrate();
});

// Runs once, when the saved data has an older version than the one above.
//   version 1   the week started on Sunday (0); now Monday is 0 and Sunday is 6
//   version 2   the accounts were in Firebase: create one again, the data is still here
function updateOldData(old_data, old_version) {
  writeLog("data: updated", { old_version, new_version: data_version });
  const new_data = { ...old_data, account: null, unsent_changes: {} };
  if (old_version > 1) return new_data;
  const old_exercises = old_data.plan_exercises ?? [];
  return {
    ...new_data,
    plan_exercises: old_exercises.map((item) => ({
      ...item,
      day: (item.day + 6) % 7,
    })),
  };
}

// Zustand calls this after reading the saved data. The error is only there if it failed.
function onDataRead(new_data, read_error) {
  if (read_error) writeError("data: not read", read_error);
}

// Every function below changes the data with this one, so all of them are in the logs,
// and go to your account if you have one.
//   changes   the new version of what changes, or a function that makes it from the
//             data as it is now
function changeData(event_name, details, changes) {
  useAppData.setState((data) => {
    const new_parts = typeof changes === "function" ? changes(data) : changes;
    if (!data.account && !data.closed_account_id) return new_parts;
    const new_changes = getChanges(data, { ...data, ...new_parts });
    return { ...new_parts, unsent_changes: { ...data.unsent_changes, ...new_changes } };
  });
  writeLog(event_name, details);
}

// ---------- Settings ----------

export function changeLanguage(language) {
  changeData("settings: language", { language }, { language });
}

// ---------- Account (Account.js, OnlineData.js) ----------
// These use setState and not changeData, because they are not changes to send

// Puts in the app what came from your account, with what was not sent yet on top.
//   other_parts   the first time, also { account, unsent_changes, closed_account_id }
export function loadOnlineData(online_data, other_parts = {}) {
  useAppData.setState((data) => {
    const { unsent_changes } = { ...data, ...other_parts };
    return { ...other_parts, ...applyChanges(online_data, unsent_changes) };
  });
  writeLog("online: received", { workout_sets: online_data.workout_sets.length });
}

// Your account already has these
export function confirmSent(sent_changes) {
  useAppData.setState((data) => ({
    unsent_changes: removeSent(data.unsent_changes, sent_changes),
  }));
}

// You have to sign in again. The data stays in this phone, and only goes to the same
// account: with another one, it leaves (joinOnlineData).
export function closeAccount() {
  useAppData.setState(({ account }) => ({ account: null, closed_account_id: account.id }));
  writeLog("account: closed, sign in again");
}

// Everything leaves this phone, but the language
export function clearData() {
  useAppData.setState(({ language }) => ({ ...empty_data, language }));
  writeLog("account: data cleared");
}

// ---------- Weekly plan ----------

// An exercise is only once in each day, so these two find it
function isSame(plan_exercise, day, exercise_id) {
  return plan_exercise.day === day && plan_exercise.exerciseId === exercise_id;
}

export function addPlanExercise(day, exercise_id, reps = 10) {
  const new_exercise = { day, exerciseId: exercise_id, sets: 3, reps };
  changeData("plan: exercise added", new_exercise, (data) => ({
    plan_exercises: [
      ...data.plan_exercises.filter((item) => !isSame(item, day, exercise_id)),
      new_exercise,
    ],
  }));
}

// changes = what is different: { sets: 4 }
export function changePlanExercise(day, exercise_id, changes) {
  const details = { day, exerciseId: exercise_id, ...changes };
  changeData("plan: exercise changed", details, (data) => ({
    plan_exercises: data.plan_exercises.map((plan_exercise) =>
      isSame(plan_exercise, day, exercise_id)
        ? { ...plan_exercise, ...changes }
        : plan_exercise,
    ),
  }));
}

export function removePlanExercise(day, exercise_id) {
  const details = { day, exerciseId: exercise_id };
  changeData("plan: exercise removed", details, (data) => ({
    plan_exercises: data.plan_exercises.filter(
      (plan_exercise) => !isSame(plan_exercise, day, exercise_id),
    ),
  }));
}

// Two exercises of the plan, as they are in the data, change places
export function swapPlanExercises(first_exercise, second_exercise) {
  const details = { first_exercise, second_exercise };
  changeData("plan: exercises swapped", details, (data) => ({
    plan_exercises: data.plan_exercises.map((plan_exercise) => {
      if (plan_exercise === first_exercise) return second_exercise;
      if (plan_exercise === second_exercise) return first_exercise;
      return plan_exercise;
    }),
  }));
}

// Days of the plan of a friend, in place of yours. The exercises that the friend created and
// are in them come too, but if you already have one (from another copy), yours stays.
//   days            [0] = only Monday
//   new_exercises   the exercises of the plan of the friend in those days
export function copyPlanDays(days, new_exercises, friend_exercises) {
  const details = { days, exercises: new_exercises.length };
  changeData("plan: copied from a friend", details, (data) => {
    const isMissing = ({ id }) =>
      new_exercises.some((item) => item.exerciseId === id) &&
      !data.own_exercises.some((exercise) => exercise.id === id && !exercise.isDeleted);
    return {
      plan_exercises: [
        ...data.plan_exercises.filter((item) => !days.includes(item.day)),
        ...new_exercises,
      ],
      own_exercises: [
        ...data.own_exercises.filter((exercise) => !isMissing(exercise)),
        ...friend_exercises.filter(isMissing),
      ],
    };
  });
}

// ---------- Your own exercises ----------

// Adds the exercise, or replaces the one with the same id
export function saveOwnExercise(exercise) {
  changeData("own exercise: saved", exercise, (data) => ({
    own_exercises: [
      ...data.own_exercises.filter(
        (own_exercise) => own_exercise.id !== exercise.id,
      ),
      exercise,
    ],
  }));
}

// Takes it out of the search and of every day of the plan. It stays saved, with
// isDeleted, because the workouts you already did still need its name.
export function deleteOwnExercise(exercise_id) {
  changeData("own exercise: deleted", { id: exercise_id }, (data) => ({
    own_exercises: data.own_exercises.map((exercise) =>
      exercise.id === exercise_id ? { ...exercise, isDeleted: true } : exercise,
    ),
    plan_exercises: data.plan_exercises.filter(
      (plan_exercise) => plan_exercise.exerciseId !== exercise_id,
    ),
  }));
}

// ---------- Workout ----------

// The same date, exercise and number of the set
function isSameSet(workout_set, other_set) {
  return (
    workout_set.date === other_set.date &&
    workout_set.exerciseId === other_set.exerciseId &&
    workout_set.set === other_set.set
  );
}

// Adds the set, or replaces the one that is the same
export function saveWorkoutSet(new_set) {
  changeData("workout: set saved", new_set, (data) => ({
    workout_sets: [
      ...data.workout_sets.filter((item) => !isSameSet(item, new_set)),
      new_set,
    ],
  }));
}

export function removeWorkoutSet(date, exercise_id, set_number) {
  const old_set = { date, exerciseId: exercise_id, set: set_number };
  changeData("workout: set removed", old_set, (data) => ({
    workout_sets: data.workout_sets.filter((item) => !isSameSet(item, old_set)),
  }));
}
