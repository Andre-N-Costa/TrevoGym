// ExerciseSearch.js: finds exercises by name and by part of the body.
// The search itself is done by MiniSearch (https://github.com/lucaong/minisearch).
// It looks in the list (src/data/Exercises.json) and in the exercises you created
// (AppData.js). It never changes or draws them.
//
// One exercise:
//   { id: "Barbell_Squat", name: "Barbell Squat",
//     category: "strength", equipment: "barbell",
//     primaryMuscles: ["quadriceps"],              the ones it works the most
//     secondaryMuscles: ["calves", "glutes"] }     the ones that help

import MiniSearch from "minisearch";
import all_exercises from "./data/Exercises.json";
import { useAppData } from "./AppData.js";
import { exercise_synonyms } from "./data/ExerciseSynonyms.js";

// The parts of the body, and the muscles of each one.
// Their names on screen are the texts body_part.<name> and muscle.<name>.
export const body_parts = [
  { name: "chest", muscles: ["chest"] },
  { name: "back", muscles: ["lats", "middle_back", "lower_back", "traps", "neck"] },
  { name: "shoulders", muscles: ["shoulders"] },
  { name: "arms", muscles: ["biceps", "triceps", "forearms"] },
  { name: "core", muscles: ["abdominals"] },
  {
    name: "legs",
    muscles: ["quadriceps", "hamstrings", "glutes", "calves", "adductors", "abductors"],
  },
];

// ["body_only", "machine", ...], each one once
export const equipment_types = [
  ...new Set(all_exercises.map((exercise) => exercise.equipment)),
];

// ---------- MiniSearch settings ----------

const exercise_search = new MiniSearch({
  fields: ["name", "synonyms"], // where it searches
  // what each result brings: everything
  storeFields: [...Object.keys(all_exercises[0]), "isOwn"],
  extractField: (exercise, field) =>
    field === "synonyms" ? getSynonyms(exercise.name) : exercise[field],
  tokenize: getWordsAndPairs,
  searchOptions: {
    tokenize: getWords,
    combineWith: "AND", // every word must be there, in any order
    prefix: true, // "dumb" finds "Dumbbell"
    fuzzy: 0.25, // accepts mistakes in 1 of every 4 letters: "sholder", "presses"
    bm25: { k: 1.2, b: 1, d: 0 }, // b: 1 = the shorter the name, the higher it is
  },
});
exercise_search.addAll(all_exercises);

// Your exercises: put in the search now, and again every time they change
useAppData.subscribe((data, old_data) => {
  if (data.own_exercises === old_data.own_exercises) return;
  exercise_search.discardAll(old_data.own_exercises.map((exercise) => exercise.id));
  exercise_search.addAll(data.own_exercises);
});
exercise_search.addAll(useAppData.getState().own_exercises);

// "Butterfly" -> "pec deck"
function getSynonyms(exercise_name) {
  return Object.keys(exercise_synonyms)
    .filter((synonym) => exercise_synonyms[synonym].includes(exercise_name))
    .join(", ");
}

// "Sit-Up (Weighted)" -> ["Sit", "Up", "Weighted"]
function getWords(text) {
  return MiniSearch.getDefault("tokenize")(text).filter((word) => word !== "");
}

// "Sit-Up" -> ["Sit", "Up", "SitUp"], so "situp" finds it too
function getWordsAndPairs(text) {
  const words = getWords(text);
  const pairs = words.slice(1).map((word, index) => words[index] + word);
  return [...words, ...pairs];
}

// ---------- Search ----------

// "Barbell_Squat" -> the exercise, or undefined if there is none with that id
export function getExercise(exercise_id) {
  return exercise_search.getStoredFields(exercise_id);
}

// First keeps the exercises of the chosen part, then searches the name in them.
//   search_text   what was typed: "bench dumbbell" ("" = every name)
//   chosen_area   a part of the body ("legs"), one muscle ("biceps") or "" (whole body)
export function findExercises(search_text, chosen_area) {
  return exercise_search.search(makeQuery(search_text), makeAreaFilter(chosen_area));
}

// "sit ups" -> "sit" AND "ups", OR "situps"
function makeQuery(search_text) {
  const words = getWords(search_text);
  if (words.length === 0) return MiniSearch.wildcard; // everything
  return {
    combineWith: "OR",
    queries: [{ combineWith: "AND", queries: words }, words.join("")],
  };
}

// filter: only the exercises that work the chosen part.
// boostDocument: how much each one counts, so the highest come first:
// yours 3 times, and the ones that work the chosen part the most 2 times.
function makeAreaFilter(chosen_area) {
  const getOwnBoost = (exercise) => (exercise.isOwn ? 3 : 1);
  if (chosen_area === "") {
    return { boostDocument: (id, word, exercise) => getOwnBoost(exercise) };
  }
  const body_part = body_parts.find((part) => part.name === chosen_area);
  const chosen_muscles = body_part ? body_part.muscles : [chosen_area];
  const hasChosen = (muscles) => muscles.some((muscle) => chosen_muscles.includes(muscle));
  return {
    filter: (exercise) =>
      hasChosen(exercise.primaryMuscles) || hasChosen(exercise.secondaryMuscles),
    boostDocument: (id, word, exercise) =>
      getOwnBoost(exercise) * (hasChosen(exercise.primaryMuscles) ? 2 : 1),
  };
}
