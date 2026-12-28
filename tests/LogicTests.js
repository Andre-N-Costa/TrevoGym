// LogicTests.js: stress tests of the files that do not draw anything.
// Each step adds its tests here and all of them run again:
//
//   npm.cmd test
//
// runnerImport (from Vite) opens the files of the app the same way the app does,
// so .json and .properties files work here too.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runnerImport } from "vite";

// The browser storage, which does not exist here. The app saves in saved_texts.
const saved_texts = new Map();
const fake_storage = {
  getItem: (key) => saved_texts.get(key) ?? null,
  setItem: (key, text) => saved_texts.set(key, text),
  removeItem: (key) => saved_texts.delete(key),
};
globalThis.window = { localStorage: fake_storage };

const { module: app } = await runnerImport("./tests/AppFiles.js");
const { body_parts, exercise_synonyms, findExercises, getExercise, getText } = app;
const all_exercises = JSON.parse(readFileSync("src/data/Exercises.json", "utf-8"));

const all_muscles = body_parts.flatMap((part) => part.muscles);
const all_areas = ["", ...body_parts.map((part) => part.name), ...all_muscles];

function getNames(exercises) {
  return exercises.map((exercise) => exercise.name);
}

// "row" -> "rows", "press" -> "presses"
function makePlural(name) {
  return name.endsWith("s") ? `${name}es` : `${name}s`;
}

// Every key of a .properties file, also the repeated ones
function readKeys(language) {
  return readFileSync(`src/texts/Text_${language}.properties`, "utf-8")
    .split("\n")
    .filter((line) => line.includes("=") && !line.startsWith("#"))
    .map((line) => line.split("=")[0]);
}

// ---------- Step 1: texts ----------

test("texts: the same keys in both languages, none repeated", () => {
  const portuguese_keys = readKeys("pt");
  const english_keys = readKeys("en");
  assert.deepEqual([...portuguese_keys].sort(), [...english_keys].sort());
  assert.equal(new Set(portuguese_keys).size, portuguese_keys.length);
});

test("texts: {0} is replaced, and a missing key shows itself", () => {
  assert.ok(getText("exercises.found", 12).includes("12"));
  assert.ok(!getText("exercises.found", 0).includes("{0}"));
  assert.equal(getText("no.such.key"), "no.such.key");
});

// ---------- Step 2: exercise data ----------

test("data: no repeated ids or names", () => {
  assert.equal(new Set(all_exercises.map((exercise) => exercise.id)).size, all_exercises.length);
  assert.equal(new Set(getNames(all_exercises)).size, all_exercises.length);
});

test("data: every muscle and equipment has a text and a body part", () => {
  for (const exercise of all_exercises) {
    assert.ok(exercise.primaryMuscles.length > 0, exercise.name);
    const equipment_key = `equipment.${exercise.equipment}`;
    assert.notEqual(getText(equipment_key), equipment_key);
    for (const muscle of [...exercise.primaryMuscles, ...exercise.secondaryMuscles]) {
      assert.ok(all_muscles.includes(muscle), `${muscle} is in no body part`);
      assert.notEqual(getText(`muscle.${muscle}`), `muscle.${muscle}`);
    }
  }
});

test("synonyms: every name on the right exists in the list", () => {
  const known_names = new Set(getNames(all_exercises));
  for (const name of Object.values(exercise_synonyms).flat()) {
    assert.ok(known_names.has(name), `Not in the list: ${name}`);
  }
});

// ---------- Step 2: search ----------

test("search: every exercise is found by its own name", () => {
  for (const { name } of all_exercises) {
    for (const search_text of [name, name.toUpperCase(), `  ${name}  `, name.replaceAll(" ", "  ")]) {
      assert.ok(getNames(findExercises(search_text, "")).includes(name), search_text);
    }
  }
});

test("search: every synonym finds its exercises, also in the plural", () => {
  for (const [synonym, names] of Object.entries(exercise_synonyms)) {
    for (const search_text of [synonym, makePlural(synonym)]) {
      const found_names = getNames(findExercises(search_text, ""));
      for (const name of names) assert.ok(found_names.includes(name), search_text);
    }
  }
});

test("search: the order of the words does not matter", () => {
  assert.deepEqual(
    getNames(findExercises("press shoulder", "")).sort(),
    getNames(findExercises("shoulder press", "")).sort(),
  );
});

test("search: different ways of writing the same name", () => {
  const expected_names = {
    "chinup": "Chin-Up",
    "pull ups": "Pullups",
    "pullup": "Band Assisted Pull-Up",
    "situps": "3/4 Sit-Up",
    "push-ups": "Pushups",
    "tbar row": "Lying T-Bar Row",
    "cable flies": "Flat Bench Cable Flyes",
    "lat pull downs": "Wide-Grip Lat Pulldown",
    "dead lift": "Barbell Deadlift",
    "skull crushers": "EZ-Bar Skullcrusher",
    "shoulder press (barbell)": "Barbell Shoulder Press",
  };
  for (const [search_text, name] of Object.entries(expected_names)) {
    assert.ok(getNames(findExercises(search_text, "")).includes(name), search_text);
  }
});

test("search: spelling mistakes still find the exercise", () => {
  const expected_names = {
    "sholder press": "Barbell Shoulder Press",
    "romenian deadlift": "Romanian Deadlift",
    "dumbell bench press": "Dumbbell Bench Press",
    "squatt": "Barbell Squat",
  };
  for (const [search_text, name] of Object.entries(expected_names)) {
    assert.ok(getNames(findExercises(search_text, "")).includes(name), search_text);
  }
});

test("search: short words do not bring wrong exercises first", () => {
  assert.equal(findExercises("chin", "")[0].name, "Chin-Up");
  assert.equal(findExercises("curl", "")[0].name, "Barbell Curl");
  assert.ok(findExercises("rdl", "")[0].name.startsWith("Romanian Deadlift"));
  assert.ok(!getNames(findExercises("abs", "")).includes("Cable Shoulder Press"));
});

test("search: name and body part together = the name search, only with that part", () => {
  for (const search_text of ["press", "row", "curl", "dumbbell", "sholder", "situps"]) {
    const whole_body_names = getNames(findExercises(search_text, ""));
    for (const area of all_areas.slice(1)) {
      const area_names = new Set(getNames(findExercises("", area)));
      const expected_names = whole_body_names.filter((name) => area_names.has(name));
      const found_names = getNames(findExercises(search_text, area));
      assert.deepEqual(found_names.sort(), expected_names.sort(), `${search_text} + ${area}`);
    }
  }
});

test("search: an empty search shows everything", () => {
  assert.equal(findExercises("", "").length, all_exercises.length);
  assert.equal(findExercises("     ", "").length, all_exercises.length);
});

test("search: strange texts never break it", () => {
  const strange_texts = ["(", "[a-z]", "\\", "*", "{0}", "<b>", "'", "💪", "ç ã é", "constructor", "a".repeat(10000)];
  for (const strange_text of strange_texts) {
    assert.ok(Array.isArray(findExercises(strange_text, "")), strange_text);
  }
});

test("search: each body part shows only its exercises, none twice, the main ones first", () => {
  for (const area of all_areas.slice(1)) {
    const part = body_parts.find((body_part) => body_part.name === area);
    const muscles = part ? part.muscles : [area];
    const found = findExercises("", area);
    const isMain = (exercise) => exercise.primaryMuscles.some((muscle) => muscles.includes(muscle));
    const main_count = found.filter(isMain).length;

    assert.ok(main_count > 0, area);
    assert.equal(new Set(found).size, found.length, area);
    assert.ok(found.slice(0, main_count).every(isMain), area);
    for (const exercise of found.slice(main_count)) {
      assert.ok(exercise.secondaryMuscles.some((muscle) => muscles.includes(muscle)), area);
    }
  }
});

test("search: 1000 searches are fast (less than 50 ms each)", () => {
  const search_texts = ["p", "press", "chest supported rows", "zzz", "dumbbell bench"];
  const start_time = performance.now();
  for (let count = 0; count < 1000; count++) {
    const search_text = search_texts[count % search_texts.length];
    findExercises(search_text, all_areas[count % all_areas.length]);
  }
  const average_time = (performance.now() - start_time) / 1000;
  console.log(`average: ${average_time.toFixed(1)} ms per search`);
  assert.ok(average_time < 50);
});

// ---------- Step 3: weekly plan ----------

const getData = () => app.useAppData.getState();
const readSavedData = () => JSON.parse(saved_texts.get("trevogym-data")).state;

function emptyApp() {
  app.useAppData.setState({ plan_exercises: [], own_exercises: [] });
}

function makeOwnExercise(id, name, muscle) {
  return { id, isOwn: true, name, equipment: "machine", primaryMuscles: [muscle], secondaryMuscles: [] };
}

test("plan: every exercise in every day, changed and removed", () => {
  emptyApp();
  const ids = all_exercises.slice(0, 100).map((exercise) => exercise.id);
  for (const day of app.week_days) for (const id of ids) app.addPlanExercise(day, id);
  assert.equal(getData().plan_exercises.length, 700);

  app.changePlanExercise(1, ids[0], { sets: 5 });
  app.changePlanExercise(1, ids[0], { reps: 12 });
  const changed = getData().plan_exercises.filter((item) => item.sets === 5 || item.reps === 12);
  assert.deepEqual(changed, [{ day: 1, exerciseId: ids[0], sets: 5, reps: 12 }]);

  for (const id of ids) app.removePlanExercise(1, id);
  assert.equal(getData().plan_exercises.length, 600);
  assert.ok(getData().plan_exercises.every((item) => item.day !== 1));
});

test("plan: adding twice does not repeat it, removing a missing one changes nothing", () => {
  emptyApp();
  app.addPlanExercise(0, "Barbell_Squat");
  app.addPlanExercise(0, "Barbell_Squat");
  app.removePlanExercise(3, "Barbell_Squat");
  app.changePlanExercise(3, "Barbell_Squat", { sets: 9 });
  assert.deepEqual(getData().plan_exercises, [{ day: 0, exerciseId: "Barbell_Squat", sets: 3, reps: 10 }]);
});

test("plan: a change never touches the old data", () => {
  emptyApp();
  app.addPlanExercise(1, "Barbell_Squat");
  const old_exercises = getData().plan_exercises;
  const old_copy = structuredClone(old_exercises);
  app.changePlanExercise(1, "Barbell_Squat", { sets: 8 });
  app.addPlanExercise(1, "Pullups");
  assert.deepEqual(old_exercises, old_copy);
});

test("saving: what is saved is always what is in the app, and it opens again", async () => {
  emptyApp();
  for (let count = 0; count < 200; count++) {
    app.addPlanExercise(count % 7, all_exercises[count].id);
    assert.deepEqual(readSavedData(), getData());
  }
  const before = structuredClone(getData());
  const saved_text = saved_texts.get("trevogym-data");
  emptyApp();
  saved_texts.set("trevogym-data", saved_text);
  await app.useAppData.persist.rehydrate(); // the same as opening the app
  assert.deepEqual(getData(), before);
});

test("saving: broken saved data does not stop the app", async () => {
  emptyApp();
  for (const broken_text of ["", "{", "null", "[]", '{"state":{},"version":1}']) {
    saved_texts.set("trevogym-data", broken_text);
    await app.useAppData.persist.rehydrate();
    assert.ok(Array.isArray(getData().plan_exercises), broken_text);
    assert.ok(Array.isArray(getData().own_exercises), broken_text);
  }
});

test("own exercises: found by name and muscle, before the others", () => {
  emptyApp();
  app.saveOwnExercise(makeOwnExercise("own_1", "Máquina de peito <b>", "chest"));
  assert.equal(findExercises("máquina peito", "")[0].id, "own_1");
  assert.equal(findExercises("maquina peito", "")[0]?.id, "own_1"); // without accents
  assert.equal(findExercises("", "")[0].id, "own_1");
  assert.equal(findExercises("", "chest")[0].id, "own_1");
  assert.ok(!findExercises("", "legs").some((exercise) => exercise.id === "own_1"));
  assert.equal(findExercises("", "").length, all_exercises.length + 1);
});

test("own exercises: changed 200 times, the search has only the last name", () => {
  emptyApp();
  for (let count = 0; count < 200; count++) {
    app.saveOwnExercise(makeOwnExercise("own_1", `Zebra${count}x`, "biceps"));
  }
  assert.equal(getData().own_exercises.length, 1);
  assert.equal(getExercise("own_1").name, "Zebra199x");
  assert.equal(findExercises("", "").length, all_exercises.length + 1);
});

test("own exercises: deleting takes it out of the search and of every day", () => {
  emptyApp();
  app.saveOwnExercise(makeOwnExercise("own_1", "Zebra", "biceps"));
  for (const day of app.week_days) app.addPlanExercise(day, "own_1");
  app.addPlanExercise(1, "Pullups");
  app.deleteOwnExercise("own_1");
  assert.equal(getExercise("own_1"), undefined);
  assert.equal(findExercises("", "").length, all_exercises.length);
  assert.deepEqual(getData().plan_exercises.map((item) => item.exerciseId), ["Pullups"]);
});

test("days: 7 different names, from Monday to Sunday", () => {
  const day_names = app.week_days.map(app.getDayName);
  assert.equal(new Set(day_names).size, 7);
  assert.equal(day_names[0], "Segunda-feira");
  assert.equal(day_names[6], "Domingo");
  assert.equal(new Set(day_names.map((name) => name.slice(0, 3))).size, 7);
});
