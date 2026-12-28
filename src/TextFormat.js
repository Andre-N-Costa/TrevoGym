// TextFormat.js: turns values into text for the screen.

import { getText } from "./TextProperties.js";

// The days in the order they are shown. The numbers are the ones JavaScript
// uses in getDay(): 0 = Sunday, 1 = Monday ... 6 = Saturday.
export const week_days = [1, 2, 3, 4, 5, 6, 0];

// 1 -> "Monday". The browser knows the names in every language.
export function getDayName(day) {
  const date = new Date(2024, 0, 7 + day); // 7 January 2024 was a Sunday
  const name = date.toLocaleDateString(getText("common.locale"), { weekday: "long" });
  return name[0].toUpperCase() + name.slice(1);
}

// ["calves", "glutes"] -> "Calves, Glutes"
export function getMuscleNames(muscles) {
  return muscles.map((muscle) => getText(`muscle.${muscle}`)).join(", ");
}
