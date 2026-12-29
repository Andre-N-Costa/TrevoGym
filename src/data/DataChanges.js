// DataChanges.js: what is different between two versions of your data. Used to send to
// your account only what changed, and to keep it on top of what comes from there.
//
// It sees the data as items, each one with a name:
//
//   "plan_days 0"                              the exercises of Monday, in order
//   "own_exercises own_1798473600000"          an exercise of yours
//   "workout_sets 2026-12-28 Barbell_Squat 1"  a set
//
// A change is one item: { table, item, is_removed }. In the data they are together, by
// name: { "plan_days 0": { ... }, ... }. The same item changed twice is sent only once.

import { week_days } from "../texts/TextFormat.js";

function getItems({ plan_exercises, own_exercises, workout_sets }) {
  const items = {};
  for (const day of week_days) {
    const exercises = plan_exercises.filter((item) => item.day === day);
    if (exercises.length > 0) {
      items[`plan_days ${day}`] = { table: "plan_days", item: { day, exercises } };
    }
  }
  for (const item of own_exercises) {
    items[`own_exercises ${item.id}`] = { table: "own_exercises", item };
  }
  for (const item of workout_sets) {
    const name = `workout_sets ${item.date} ${item.exerciseId} ${item.set}`;
    items[name] = { table: "workout_sets", item };
  }
  return items;
}

// The changes that make new_data out of old_data
export function getChanges(old_data, new_data) {
  const old_items = getItems(old_data);
  const new_items = getItems(new_data);
  const changes = {};
  for (const name in new_items) {
    if (!isEqual(old_items[name]?.item, new_items[name].item)) changes[name] = new_items[name];
  }
  for (const name in old_items) {
    if (!new_items[name]) changes[name] = { ...old_items[name], is_removed: true };
  }
  return changes;
}

// The data with the changes on top
export function applyChanges(data, changes) {
  const items = Object.values({ ...getItems(data), ...changes });
  const getTable = (table) =>
    items.filter((entry) => entry.table === table && !entry.is_removed).map(({ item }) => item);
  return {
    plan_exercises: getTable("plan_days").flatMap((plan_day) => plan_day.exercises),
    own_exercises: getTable("own_exercises"),
    workout_sets: getTable("workout_sets"),
  };
}

// What the phone has and the account does not. If both have the same item, the one of the
// account stays.
export function getMissingItems(online_data, phone_data) {
  const online_items = getItems(online_data);
  const phone_items = Object.entries(getItems(phone_data));
  return Object.fromEntries(phone_items.filter(([name]) => !online_items[name]));
}

// The changes without the ones already sent. If one changed again meanwhile, it stays.
export function removeSent(changes, sent_changes) {
  const entries = Object.entries(changes);
  return Object.fromEntries(
    entries.filter(([name, change]) => !isEqual(change, sent_changes[name])),
  );
}

function isEqual(first, second) {
  return first === second || JSON.stringify(first) === JSON.stringify(second);
}
