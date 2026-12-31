// ExerciseSearch.js: finds exercises by name and by part of the body.
// The search itself is done by MiniSearch (https://github.com/lucaong/minisearch).
// It looks in the exercises of the app (AppExercises.js) and in the ones you created
// (AppData.js). It never changes or draws them.
//
// One exercise:
//   { id: "Barbell_Squat", name: "Barbell Squat",
//     equipment: "barbell",
//     primaryMuscles: ["quadriceps"],              the ones it works the most
//     secondaryMuscles: ["calves", "glutes"] }     the ones that help
// "Plank" also has isTimed: true. You hold the position, so it counts seconds.

import MiniSearch from "minisearch";
import first_exercises from "./Exercises.json";
import { useAppData } from "./AppData.js";
import { useAppExercises } from "./AppExercises.js";
import { exercise_synonyms } from "./ExerciseSynonyms.js";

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

// ["body_only", "machine", ...], each one once. A new type also needs its texts.
export const equipment_types = [
  ...new Set(first_exercises.map((exercise) => exercise.equipment)),
];

// ---------- MiniSearch settings ----------

const exercise_search = new MiniSearch({
  fields: ["name", "synonyms", "whole_names"], // where it searches
  // what each result brings: everything
  storeFields: [...Object.keys(first_exercises[0]), "isOwn", "isDeleted", "isTimed"],
  extractField: (exercise, field) => {
    if (field === "synonyms") return getSynonyms(exercise.name).join(", ");
    if (field === "whole_names") return getWholeNames(exercise.name);
    return exercise[field];
  },
  tokenize: (text, field) =>
    field === "whole_names" ? text.split(" ") : getWordsAndPairs(text),
  searchOptions: {
    tokenize: getWords,
    combineWith: "AND", // every word must be there, in any order
    prefix: true, // "dumb" finds "Dumbbell"
    fuzzy: 0.25, // accepts mistakes in 1 of every 4 letters: "sholder", "presses"
    bm25: { k: 1.2, b: 1, d: 0 }, // b: 1 = the shorter the name, the higher it is
  },
});
exercise_search.addAll(useAppExercises.getState().exercises);
exercise_search.addAll(useAppData.getState().own_exercises);

// And again every time they change
useAppExercises.subscribe((data, old_data) => {
  changeSearch(data.exercises, old_data.exercises);
});
useAppData.subscribe((data, old_data) => {
  changeSearch(data.own_exercises, old_data.own_exercises);
});

function changeSearch(exercises, old_exercises) {
  if (exercises === old_exercises) return;
  exercise_search.discardAll(old_exercises.map((exercise) => exercise.id));
  exercise_search.addAll(exercises);
}

// "Butterfly" -> ["pec deck", "pectoral machine"]
function getSynonyms(exercise_name) {
  return Object.keys(exercise_synonyms).filter((synonym) =>
    exercise_synonyms[synonym].includes(exercise_name),
  );
}

// The name and each synonym as one single word: "Butterfly" -> "Butterfly pecdeck
// pectoralmachine". Typing "pec deck" searches "pecdeck" too (makeQuery), so an
// exercise with that whole name comes before the ones that only have the same words.
function getWholeNames(exercise_name) {
  return [exercise_name, ...getSynonyms(exercise_name)]
    .map((name) => getWords(name).join(""))
    .join(" ");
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
//   friend_exercises   the ones a friend created, when the workouts are of that friend
export function getExercise(exercise_id, friend_exercises = []) {
  return (
    friend_exercises.find((exercise) => exercise.id === exercise_id) ??
    exercise_search.getStoredFields(exercise_id)
  );
}

// First keeps the exercises of the chosen part, then searches the name in them.
//   search_text   what was typed: "bench dumbbell" ("" = every name)
//   chosen_area   a part of the body ("legs"), one muscle ("biceps") or "" (whole body)
export function findExercises(search_text, chosen_area) {
  return exercise_search.search(makeQuery(search_text), makeAreaFilter(chosen_area));
}

// "sit ups" -> "sit" AND "ups", OR "situps".
// And an exercise with that whole name, or that synonym, comes first.
function makeQuery(search_text) {
  const words = getWords(search_text);
  if (words.length === 0) return MiniSearch.wildcard; // everything
  return {
    combineWith: "OR",
    fields: ["name", "synonyms"],
    queries: [
      { combineWith: "AND", queries: words },
      words.join(""),
      {
        queries: [words.join("")],
        fields: ["whole_names"],
        boost: { whole_names: 20 },
        prefix: false,
        fuzzy: 0.15, // accepts 1 wrong letter ("leg curls" = "leg curl"),
        maxFuzzy: 2, // or 2 in the longer names
      },
    ],
  };
}

// filter: only the exercises that work the chosen part.
// boostDocument: how much each one counts, so the highest come first:
// yours 3 times, and the ones that work the chosen part the most 2 times.
function makeAreaFilter(chosen_area) {
  const getOwnBoost = (exercise) => (exercise.isOwn ? 3 : 1);
  if (chosen_area === "") {
    return {
      filter: (exercise) => !exercise.isDeleted,
      boostDocument: (id, word, exercise) => getOwnBoost(exercise),
    };
  }
  const body_part = body_parts.find((part) => part.name === chosen_area);
  const chosen_muscles = body_part ? body_part.muscles : [chosen_area];
  const hasChosen = (muscles) => muscles.some((muscle) => chosen_muscles.includes(muscle));
  return {
    filter: (exercise) =>
      !exercise.isDeleted &&
      (hasChosen(exercise.primaryMuscles) || hasChosen(exercise.secondaryMuscles)),
    boostDocument: (id, word, exercise) =>
      getOwnBoost(exercise) * (hasChosen(exercise.primaryMuscles) ? 2 : 1),
  };
}
