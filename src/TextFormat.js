// TextFormat.js: turns values into text for the screen.

import { getText } from "./TextProperties.js";

// The days of the week in the whole app: 0 = Monday ... 6 = Sunday
export const week_days = [0, 1, 2, 3, 4, 5, 6];

// The day of the week of a date. JavaScript starts on Sunday (getDay() = 0),
// so this turns its numbers into ours: Sunday 0 -> 6, Monday 1 -> 0.
export function getWeekDay(date) {
  return (date.getDay() + 6) % 7;
}

// 0 -> "Monday". The browser knows the names in every language.
export function getDayName(day) {
  const date = new Date(2024, 0, 1 + day); // 1 January 2024 was a Monday
  const name = date.toLocaleDateString(getText("common.locale"), { weekday: "long" });
  return name[0].toUpperCase() + name.slice(1);
}

// ["calves", "glutes"] -> "Calves, Glutes"
export function getMuscleNames(muscles) {
  return muscles.map((muscle) => getText(`muscle.${muscle}`)).join(", ");
}

// What is counted in an exercise: "Reps", or "Seconds" when you hold the position
export function getCountName(is_timed) {
  return getText(is_timed ? "common.seconds" : "common.reps");
}

// ---------- Dates ----------

// A date as saved in the data: "2026-12-28". Swedish dates are written like this,
// and in the time of the phone (toISOString would use the time of London).
export function getDateKey(date) {
  return date.toLocaleDateString("sv-SE");
}

// "2026-12-28" -> a date. At noon, so the change to summer time never moves the day.
export function readDateKey(date_key) {
  return new Date(`${date_key}T12:00`);
}

// "2026-12-28" -> "28/12/2026"
export function getFullDateText(date_key) {
  return date_key.split("-").reverse().join("/");
}

// "2026-12-28" -> "28/12"
export function getDateText(date_key) {
  const [, month, day] = date_key.split("-");
  return `${day}/${month}`;
}

// ---------- Numbers ----------

// 62.5 -> "62,5" in Portuguese
export function formatNumber(number) {
  return number.toLocaleString(getText("common.locale"), { useGrouping: false });
}

// "62,5" or "62.5" -> 62.5. An empty field, or a text that is no number, is NaN.
export function readNumber(text) {
  return text.trim() === "" ? NaN : Number(text.replace(",", "."));
}

// { weight: 62.5, reps: 10 } -> "62,5 kg × 10", or "62,5 kg × 10 s" if it is timed
export function getSetText({ weight, reps }, is_timed) {
  const text_key = is_timed ? "workout.timed_set" : "workout.set";
  return getText(text_key, formatNumber(weight), reps);
}
