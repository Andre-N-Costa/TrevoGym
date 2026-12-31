// Calculations.js: finds and calculates things from your data (AppData.js).
// It never changes, saves or draws anything.

import { getExercise } from "./ExerciseSearch.js";
import { getDateKey, getWeekDay, readDateKey, week_days } from "../texts/TextFormat.js";

// The exercises of one day of the plan, without the ones that a newer list of
// exercises no longer has
//   friend_exercises   the ones a friend created, when it is the plan of that friend
export function getDayExercises(plan_exercises, day, friend_exercises) {
  return plan_exercises.filter(
    (plan_exercise) =>
      plan_exercise.day === day && getExercise(plan_exercise.exerciseId, friend_exercises),
  );
}

// The exercises of a date: the ones in the plan of that day of the week, and then the
// other ones that you did. These have 0 planned sets, so only the done ones are shown.
export function getDateExercises(plan_exercises, workout_sets, date) {
  const day_exercises = getDayExercises(plan_exercises, getWeekDay(readDateKey(date)));
  const day_ids = day_exercises.map((plan_exercise) => plan_exercise.exerciseId);
  const done_ids = workout_sets
    .filter((item) => item.date === date)
    .map((item) => item.exerciseId);
  const other_exercises = [...new Set(done_ids)]
    .filter((id) => !day_ids.includes(id) && getExercise(id))
    .map((id) => ({ exerciseId: id, sets: 0, reps: 10 }));
  return [...day_exercises, ...other_exercises];
}

// The 7 dates of the week of a date, from Monday to Sunday
export function getWeekDates(date_key) {
  const date = readDateKey(date_key);
  return week_days.map((day) => getDateKey(getDaysAfter(date, day - getWeekDay(date))));
}

// The sets of one exercise in one day, in order
export function getSetsOfDay(workout_sets, date, exercise_id) {
  return workout_sets
    .filter((item) => item.date === date && item.exerciseId === exercise_id)
    .sort((first, second) => first.set - second.set);
}

// The sets of the last day before "date" when you did this exercise
export function getLastSets(workout_sets, date, exercise_id) {
  const old_dates = workout_sets
    .filter((item) => item.date < date && item.exerciseId === exercise_id)
    .map((item) => item.date)
    .sort();
  return getSetsOfDay(workout_sets, old_dates.at(-1), exercise_id);
}

// What to write in a set before you type: the same set of the last time,
// or the set you did just before it, or the last one of the last time,
// or only the reps of the plan.
export function getSuggestedSet(set_number, done_sets, last_sets, plan_reps) {
  return (
    last_sets.find((item) => item.set === set_number) ??
    done_sets.findLast((item) => item.set < set_number) ??
    last_sets.at(-1) ?? { weight: 0, reps: plan_reps }
  );
}

// ---------- Progress ----------

// What the chart of an exercise can show. "sets" are the ones of one workout.
//   name           the text progress.<name>
//   unit_key       how its numbers are written
//   needs_weight   true = not for the exercises done without weight
//   is_timed       true = only for the ones counted in seconds, false = only in reps
export const progress_metrics = [
  {
    name: "max_weight",
    unit_key: "progress.kg",
    needs_weight: true,
    getValue: (sets) => Math.max(...sets.map((item) => item.weight)),
  },
  {
    name: "strength",
    unit_key: "progress.kg",
    needs_weight: true,
    is_timed: false,
    getValue: (sets) => Math.max(...sets.map(getStrength)),
  },
  {
    name: "volume",
    unit_key: "progress.kg",
    needs_weight: true,
    is_timed: false,
    getValue: getVolume,
  },
  {
    name: "reps",
    unit_key: "progress.reps_count",
    is_timed: false,
    getValue: countReps,
  },
  {
    name: "longest_time",
    unit_key: "progress.seconds_count",
    is_timed: true,
    getValue: (sets) => Math.max(...sets.map((item) => item.reps)),
  },
  {
    name: "total_time",
    unit_key: "progress.seconds_count",
    is_timed: true,
    getValue: countReps,
  },
];

// The ones that make sense for an exercise
export function getMetrics(is_timed, has_weight) {
  return progress_metrics.filter(
    (metric) =>
      (has_weight || !metric.needs_weight) &&
      (metric.is_timed === undefined || metric.is_timed === is_timed),
  );
}

// All the reps together (or all the seconds)
function countReps(sets) {
  return sets.reduce((total, item) => total + item.reps, 0);
}

// 60 kg × 10 -> 80 kg: the most you could lift once (1RM), by the formula of
// Epley. It goes up with more weight and also with more reps.
function getStrength({ weight, reps }) {
  const strength = reps === 1 ? weight : weight * (1 + reps / 30);
  return Math.round(strength * 10) / 10;
}

// 60 kg × 10 and 60 kg × 8 -> 1080 kg
function getVolume(sets) {
  return sets.reduce((total, item) => total + item.weight * item.reps, 0);
}

// The ids of the exercises you did, the most recent first
export function getDoneExerciseIds(workout_sets) {
  const last_dates = {}; // { Barbell_Squat: "2026-12-28" }
  for (const { exerciseId, date } of workout_sets) {
    if (!(last_dates[exerciseId] > date)) last_dates[exerciseId] = date;
  }
  return Object.keys(last_dates).sort((first, second) =>
    last_dates[second].localeCompare(last_dates[first]),
  );
}

// The exercises that went up the most since the first workout, in percent, because kg, reps
// and seconds cannot be compared. Each one by its first metric (getMetrics).
//   [{ id: "Barbell_Squat", name: "Barbell Squat", unit_key: "progress.kg",
//      first: 50, last: 60, percent: 20 }]
export function getHighlights(workout_sets, friend_exercises) {
  return getDoneExerciseIds(workout_sets)
    .filter((id) => getExercise(id, friend_exercises))
    .map((id) => {
      const { name, isTimed } = getExercise(id, friend_exercises);
      const workouts = getExerciseWorkouts(workout_sets, id);
      const has_weight = workouts.some(({ sets }) => sets.some((item) => item.weight > 0));
      const [{ unit_key, getValue }] = getMetrics(Boolean(isTimed), has_weight);
      const first = getValue(workouts[0].sets);
      const last = getValue(workouts.at(-1).sets);
      return { id, name, unit_key, first, last, percent: Math.round((last / first - 1) * 100) };
    })
    .filter(({ first, percent }) => first > 0 && percent > 0) // from 0 kg there is no percent
    .sort((one, other) => other.percent - one.percent);
}

// Every workout with that exercise, the oldest first:
//   [{ date: "2026-12-21", sets: [...] }, { date: "2026-12-28", sets: [...] }]
export function getExerciseWorkouts(workout_sets, exercise_id) {
  const exercise_sets = workout_sets
    .filter((item) => item.exerciseId === exercise_id)
    .sort(
      (first, second) =>
        first.date.localeCompare(second.date) || first.set - second.set,
    );
  const sets_by_date = Map.groupBy(exercise_sets, (item) => item.date);
  return [...sets_by_date].map(([date, sets]) => ({ date, sets }));
}

// The last weeks, the oldest first; the last one is the week of "today".
// Weeks start on Monday, and the ones without workouts are there too:
//   [{ monday: "2026-12-28", workouts: 1, sets: 12, volume: 5400 }]
// The volume is weight × reps, so the exercises counted in seconds are left out.
export function getWeeks(workout_sets, today, week_count) {
  const this_monday = readDateKey(getWeekDates(today)[0]);

  return Array.from({ length: week_count }, (_, index) => {
    const days_away = (index + 1 - week_count) * 7;
    const monday = getDateKey(getDaysAfter(this_monday, days_away));
    const next_monday = getDateKey(getDaysAfter(this_monday, days_away + 7));
    const sets = workout_sets.filter(
      (item) => item.date >= monday && item.date < next_monday,
    );
    return {
      monday,
      workouts: new Set(sets.map((item) => item.date)).size,
      sets: sets.length,
      volume: getVolume(sets.filter((item) => !getExercise(item.exerciseId)?.isTimed)),
    };
  });
}

// How many weeks there are from your first workout until today, both included
export function countWeeks(workout_sets, today) {
  const first_date = workout_sets.reduce(
    (first, item) => (item.date < first ? item.date : first),
    today,
  );
  const days =
    (readDateKey(today) - readDateKey(first_date)) / (24 * 60 * 60 * 1000);
  // From the Monday of the first week
  return (
    Math.floor((Math.round(days) + getWeekDay(readDateKey(first_date))) / 7) + 1
  );
}

function getDaysAfter(date, day_count) {
  const new_date = new Date(date);
  new_date.setDate(new_date.getDate() + day_count);
  return new_date;
}
