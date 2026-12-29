// LogicTests.js: stress tests of the files that do not draw anything.
// Each step adds its tests here and all of them run again:
//
//   npm.cmd test
//
// runnerImport (from Vite) opens the files of the app the same way the app does,
// so .json and .properties files work here too.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mock, test } from "node:test";
import { runnerImport } from "vite";

// The browser storage, which does not exist here. The app saves in saved_texts.
const saved_texts = new Map();
const fake_storage = {
  getItem: (key) => saved_texts.get(key) ?? null,
  setItem: (key, text) => saved_texts.set(key, text),
  removeItem: (key) => saved_texts.delete(key),
};

// The folder of the logs, which does not exist here either: file name -> what it has
const log_files = new Map();
class FakeFileHandle {
  constructor(name) {
    this.name = name;
  }
  async getFile() {
    return new File([log_files.get(this.name)], this.name);
  }
  // Like in the browser, the file only changes when it is closed
  async createWritable() {
    let content = log_files.get(this.name);
    return {
      write: async ({ position, data }) => {
        content = Buffer.concat([content.subarray(0, position), Buffer.from(data)]);
      },
      close: async () => log_files.set(this.name, content),
    };
  }
}
const fake_folder = {
  getDirectoryHandle: async () => fake_folder,
  getFileHandle: async (name) => {
    if (!log_files.has(name)) log_files.set(name, Buffer.alloc(0));
    return new FakeFileHandle(name);
  },
  removeEntry: async (name) => log_files.delete(name),
  keys: () => log_files.keys(),
};
Object.defineProperty(navigator, "storage", {
  value: { getDirectory: async () => fake_folder },
});
globalThis.window = {
  localStorage: fake_storage,
  FileSystemFileHandle: FakeFileHandle,
  addEventListener: () => {},
};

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
  app.useAppData.setState({ plan_exercises: [], own_exercises: [], workout_sets: [] });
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

test("exercises: a new list from the database changes the search, and is saved", () => {
  emptyApp();
  app.saveOwnExercise(makeOwnExercise("own_1", "Zebra", "biceps"));
  const first_list = app.useAppExercises.getState();
  const new_exercise = { ...all_exercises[0], id: "New_One", name: "Quokka Press" };
  const exercises = [
    ...all_exercises.slice(2), // without the first two
    { ...all_exercises[1], name: "Another Quokka", isDeleted: true },
    new_exercise,
  ];
  try {
    for (let count = 0; count < 20; count++) {
      app.loadAppExercises({ version: "a", exercises });
      assert.deepEqual(getNames(findExercises("quokka", "")), ["Quokka Press"]);
      assert.equal(getExercise(all_exercises[0].id), undefined);
      assert.equal(getExercise(all_exercises[1].id).name, "Another Quokka"); // old workouts
      assert.equal(findExercises("", "").length, all_exercises.length); // with "Zebra"
      app.loadAppExercises(first_list);
      assert.equal(findExercises("quokka", "").length, 0);
      assert.equal(findExercises("", "").length, all_exercises.length + 1);
    }
    app.loadAppExercises({ version: "b", exercises });
    const saved_list = JSON.parse(saved_texts.get("trevogym-exercises")).state;
    assert.deepEqual([saved_list.version, saved_list.exercises.length], ["b", exercises.length]);
  } finally {
    app.loadAppExercises(first_list);
  }
});

test("own exercises: deleting takes it out of the search and of every day", () => {
  emptyApp();
  app.saveOwnExercise(makeOwnExercise("own_1", "Zebra", "biceps"));
  for (const day of app.week_days) app.addPlanExercise(day, "own_1");
  app.addPlanExercise(1, "Pullups");
  app.deleteOwnExercise("own_1");
  assert.equal(getExercise("own_1").name, "Zebra"); // old workouts still need its name
  assert.equal(findExercises("Zebra", "").length, 0);
  assert.ok(!findExercises("", "biceps").some((exercise) => exercise.id === "own_1"));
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

test("days: the number of a date matches its name, 0 = Monday and 6 = Sunday", () => {
  assert.equal(app.getWeekDay(new Date(2026, 11, 28)), 0); // a Monday
  assert.equal(app.getWeekDay(new Date(2027, 0, 3)), 6); // a Sunday
  for (let count = 0; count < 800; count++) {
    const date = new Date(2026, 0, 1 + count, 23, 59);
    const name = date.toLocaleDateString(getText("common.locale"), { weekday: "long" });
    assert.equal(app.getDayName(app.getWeekDay(date)).toLowerCase(), name);
  }
});

test("saving: a plan of version 1 keeps its days, and is changed only once", async () => {
  emptyApp();
  // Version 1: 0 = Sunday, 1 = Monday ... 6 = Saturday
  const old_plan = [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day, exerciseId: "Pullups", sets: 4, reps: 6 }));
  const old_data = { plan_exercises: old_plan, own_exercises: [], workout_sets: [makeSet("2026-12-28", 1, 60, 8)] };
  saved_texts.set("trevogym-data", JSON.stringify({ state: old_data, version: 1 }));
  for (let count = 0; count < 3; count++) {
    await app.useAppData.persist.rehydrate(); // opens the app 3 times
    assert.deepEqual(getData().plan_exercises.map((item) => item.day), [6, 0, 1, 2, 3, 4, 5]);
    assert.ok(getData().plan_exercises.every((item) => item.sets === 4 && item.reps === 6));
    assert.deepEqual(getData().workout_sets, old_data.workout_sets);
  }
});

// ---------- Step 4: workout ----------

function makeSet(date, set, weight, reps) {
  return { date, exerciseId: "Barbell_Squat", set, weight, reps };
}

test("workout: 3 years of workouts, the last time is always the right one", () => {
  emptyApp();
  const workout_sets = [];
  const date = new Date(2024, 0, 1);
  for (let count = 0; count < 470; count++) {
    for (const set of [3, 1, 2]) workout_sets.push(makeSet(app.getDateKey(date), set, count, 10));
    date.setDate(date.getDate() + 2);
  }
  app.useAppData.setState({ workout_sets });
  const today = app.getDateKey(date);
  const last_sets = app.getLastSets(getData().workout_sets, today, "Barbell_Squat");
  assert.deepEqual(last_sets.map((item) => item.set), [1, 2, 3]);
  assert.ok(last_sets.every((item) => item.weight === 469));
  assert.deepEqual(app.getLastSets(workout_sets, "2024-01-01", "Barbell_Squat"), []);
  assert.deepEqual(app.getLastSets(workout_sets, today, "Pullups"), []);
  assert.deepEqual(readSavedData().workout_sets, workout_sets);
});

test("workout: saving a set again replaces it, removing takes only that one", () => {
  emptyApp();
  for (let count = 0; count < 100; count++) app.saveWorkoutSet(makeSet("2026-12-28", 1, count, 10));
  app.saveWorkoutSet(makeSet("2026-12-28", 2, 50, 10));
  app.saveWorkoutSet(makeSet("2026-12-21", 1, 40, 10));
  app.removeWorkoutSet("2026-12-28", "Barbell_Squat", 2);
  assert.deepEqual(getData().workout_sets, [
    makeSet("2026-12-28", 1, 99, 10),
    makeSet("2026-12-21", 1, 40, 10),
  ]);
});

test("workout: what each set suggests", () => {
  const last_sets = [makeSet("2026-12-21", 1, 60, 10), makeSet("2026-12-21", 2, 55, 8)];
  const done_sets = [makeSet("2026-12-28", 1, 65, 9)];
  assert.equal(app.getSuggestedSet(2, done_sets, last_sets, 12).weight, 55); // same set, last time
  assert.equal(app.getSuggestedSet(3, done_sets, last_sets, 12).weight, 65); // the one before, today
  assert.equal(app.getSuggestedSet(3, [], last_sets, 12).weight, 55); // the last one, last time
  assert.deepEqual(app.getSuggestedSet(1, [], [], 12), { weight: 0, reps: 12 });
});

test("workout: data saved in step 3 opens with your plan and no sets", async () => {
  emptyApp();
  const old_plan = [{ day: 1, exerciseId: "Barbell_Squat", sets: 4, reps: 6 }];
  app.useAppData.setState({ workout_sets: [] });
  saved_texts.set("trevogym-data", JSON.stringify({ state: { plan_exercises: old_plan, own_exercises: [] }, version: 1 }));
  await app.useAppData.persist.rehydrate();
  assert.deepEqual(getData().plan_exercises, [{ ...old_plan[0], day: 0 }]); // still Monday
  assert.deepEqual(getData().workout_sets, []);
});

test("numbers: comma and point, and back to text", () => {
  assert.equal(app.readNumber("62,5"), 62.5);
  assert.equal(app.readNumber("62.5"), 62.5);
  for (const text of ["abc", "", "  "]) assert.ok(Number.isNaN(app.readNumber(text)), text);
  for (let weight = 0; weight <= 999; weight += 0.25) {
    assert.equal(app.readNumber(app.formatNumber(weight)), weight);
  }
});

test("dates: the day of the phone, also just before and after midnight", () => {
  assert.equal(app.getDateKey(new Date(2026, 11, 28, 23, 59, 59)), "2026-12-28");
  assert.equal(app.getDateKey(new Date(2026, 6, 1, 0, 0, 1)), "2026-07-01");
  assert.equal(app.getDateText("2026-12-05"), "05/12");
});

// Every name written in the plans André uses, and the exercise that must come first
const plan_names = {
  "abdutor": "Thigh Abductor",
  "addutor": "Thigh Adductor",
  "back extensions": "Hyperextensions (Back Extensions)",
  "BackExtensions": "Hyperextensions (Back Extensions)",
  "bench press": "Barbell Bench Press - Medium Grip",
  "BTN Press": "Standing Barbell Press Behind Neck",
  "Dumbell BTN Press": "Dumbbell Shoulder Press",
  "cable lat raises": "Standing Low-Pulley Deltoid Raise",
  "cable lateral raises": "Standing Low-Pulley Deltoid Raise",
  "cable lateral rows": "Standing Low-Pulley Deltoid Raise",
  "cable raises": "Standing Low-Pulley Deltoid Raise",
  "cable rows": "Seated Cable Rows",
  "calf press": "Calf Press",
  "calf raises": "Standing Calf Raises",
  "chest press": "Leverage Chest Press",
  "Deadhang": "Dead Hang",
  "dumbell curls": "Dumbbell Bicep Curl",
  "Dumbellcurl": "Dumbbell Bicep Curl",
  "Dumbell Fly": "Dumbbell Flyes",
  "Dumbell Skullovers": "Dumbbell Skullover",
  "face pulls": "Face Pull",
  "facepulls": "Face Pull",
  "low face pull": "Face Pull",
  "hack squats": "Hack Squat",
  "hammer curl": "Hammer Curls",
  "hammer curls": "Hammer Curls",
  "horizontal calf raises": "Calf Press On The Leg Press Machine",
  "horizontal leg press": "Leg Press",
  "incline curls": "Incline Dumbbell Curl",
  "Incline Dumbbell Curls": "Incline Dumbbell Curl",
  "incline press": "Barbell Incline Bench Press - Medium Grip",
  "incline smith press": "Smith Machine Incline Bench Press",
  "leg curls": "Seated Leg Curl",
  "seated leg curl": "Seated Leg Curl",
  "leg curl deitado": "Lying Leg Curls",
  "leg extensions": "Leg Extensions",
  "leg press": "Leg Press",
  "leg raises": "Hanging Leg Raise",
  "macaco": "Dead Hang",
  "machine pulldowns": "Machine Pulldown",
  "overhead extensions": "Triceps Overhead Extension with Rope",
  "Overhead DbExtension": "Standing Dumbbell Triceps Extension",
  "pectoral machine": "Butterfly",
  "preacher curls": "Preacher Curl",
  "pulldowns": "Wide-Grip Lat Pulldown",
  "pullups": "Pullups",
  "pushdowns": "Triceps Pushdown",
  "rope pushdowns": "Triceps Pushdown - Rope Attachment",
  "rear delt": "Reverse Machine Flyes",
  "rear delts": "Reverse Machine Flyes",
  "rear delt machine": "Reverse Machine Flyes",
  "reverse pec deck": "Reverse Machine Flyes",
  "rom deadlift": "Romanian Deadlift",
  "row machine": "Leverage Iso Row",
  "shoulder press": "Leverage Shoulder Press",
  "supported rows": "Chest Supported Row",
  "wrist curls": "Seated Dumbbell Palms-Up Wrist Curl",
};

test("search: a synonym brings its exercises first, also in capitals and in the plural", () => {
  emptyApp();
  for (const [synonym, names] of Object.entries(exercise_synonyms)) {
    for (const search_text of [synonym, synonym.toUpperCase(), makePlural(synonym)]) {
      // An exercise that is really called that may be before them
      const has_own_name = all_exercises.some((item) => item.name.toLowerCase() === synonym);
      const first_names = getNames(findExercises(search_text, ""))
        .slice(has_own_name ? 1 : 0)
        .slice(0, names.length);
      assert.deepEqual(first_names.sort(), [...names].sort(), search_text);
    }
  }
});

test("search: no exercise needs its own name as a synonym", () => {
  for (const { name } of all_exercises) {
    assert.equal(findExercises(name, "")[0].name.toLowerCase(), name.toLowerCase());
    assert.ok(!exercise_synonyms[name.toLowerCase()]?.includes(name), name);
  }
});

test("search: each name in the plans of André brings the right exercise first", () => {
  emptyApp();
  const wrong = Object.entries(plan_names)
    .map(([search_text, name]) => [search_text, name, findExercises(search_text, "")[0]?.name])
    .filter(([, name, found_name]) => found_name !== name);
  assert.deepEqual(wrong, []);
});

// ---------- Step 5: progress ----------

const getMetric = (name) => app.progress_metrics.find((item) => item.name === name).getValue;

test("progress: the value of each metric", () => {
  const sets = [makeSet("2026-12-28", 1, 60, 10), makeSet("2026-12-28", 2, 62.5, 1)];
  assert.equal(getMetric("max_weight")(sets), 62.5);
  assert.equal(getMetric("strength")(sets), 80); // 60 x (1 + 10 / 30)
  assert.equal(getMetric("strength")([sets[1]]), 62.5); // 1 rep = what you really lifted
  assert.equal(getMetric("volume")(sets), 662.5);
  assert.equal(getMetric("reps")(sets), 11);
  for (const { getValue } of app.progress_metrics) {
    assert.ok(Number.isFinite(getValue([makeSet("2026-12-28", 1, 0, 1)])));
  }
});

test("progress: the workouts of an exercise, in order, whatever the order they were saved", () => {
  const workout_sets = [
    makeSet("2026-12-28", 2, 60, 8),
    makeSet("2026-12-21", 1, 55, 10),
    { ...makeSet("2026-12-29", 1, 0, 9), exerciseId: "Pullups" },
    makeSet("2026-12-28", 1, 60, 10),
    makeSet("2025-12-30", 1, 40, 10),
  ];
  const old_copy = structuredClone(workout_sets);
  const workouts = app.getExerciseWorkouts(workout_sets, "Barbell_Squat");
  assert.deepEqual(workouts.map((item) => item.date), ["2025-12-30", "2026-12-21", "2026-12-28"]);
  assert.deepEqual(workouts[2].sets.map((item) => item.set), [1, 2]);
  assert.deepEqual(app.getDoneExerciseIds(workout_sets), ["Pullups", "Barbell_Squat"]);
  assert.deepEqual(app.getExerciseWorkouts(workout_sets, "no_such_id"), []);
  assert.deepEqual(app.getDoneExerciseIds([]), []);
  assert.deepEqual(workout_sets, old_copy); // the data is never changed
});

test("progress: weeks start on Monday, also in the new year and with the summer time", () => {
  const sunday_and_monday = [makeSet("2027-01-03", 1, 60, 10), makeSet("2027-01-04", 1, 60, 10)];
  const weeks = app.getWeeks(sunday_and_monday, "2027-01-04", 3);
  assert.deepEqual(weeks.map((week) => week.monday), ["2026-12-21", "2026-12-28", "2027-01-04"]);
  assert.deepEqual(weeks.map((week) => week.workouts), [0, 1, 1]);

  // One workout in each day of 3 years: every week has 7, whatever "today" is
  const workout_sets = [];
  const date = new Date(2024, 0, 1, 12);
  for (let count = 0; count < 1099; count++) {
    workout_sets.push(makeSet(app.getDateKey(date), 1, 50, 10));
    date.setDate(date.getDate() + 1);
  }
  for (let count = 70; count < 1099; count += 9) {
    const today = workout_sets[count].date;
    const full_weeks = app.getWeeks(workout_sets.slice(0, count + 1), today, 8);
    assert.equal(full_weeks.length, 8);
    assert.ok(full_weeks.slice(0, 7).every((week) => week.workouts === 7 && week.volume === 3500), today);
    assert.equal(full_weeks[7].workouts, app.getWeekDay(app.readDateKey(today)) + 1);
  }
});

test("progress: all the weeks, from the first workout until today, none lost", () => {
  assert.equal(app.countWeeks([], "2026-12-28"), 1);
  assert.equal(app.countWeeks([makeSet("2026-12-27", 1, 50, 10)], "2026-12-28"), 2); // Sunday, Monday
  assert.equal(app.countWeeks([makeSet("2026-12-28", 1, 50, 10)], "2027-01-03"), 1); // Monday, Sunday
  const today = "2026-12-28";
  const workout_sets = [makeSet(today, 1, 50, 10)];
  const date = app.readDateKey(today);
  for (let count = 0; count < 1500; count++) {
    date.setDate(date.getDate() - 1);
    workout_sets.push(makeSet(app.getDateKey(date), 1, 50, 10));
    if (count % 50 > 7) continue; // every day of the week, along the 4 years
    const weeks = app.getWeeks(workout_sets, today, app.countWeeks(workout_sets, today));
    assert.ok(weeks[0].workouts > 0, "the first week is empty");
    assert.equal(weeks.reduce((total, week) => total + week.sets, 0), workout_sets.length);
  }
});

test("progress: 5 years of workouts are ready in less than 100 ms", () => {
  const workout_sets = [];
  const date = new Date(2022, 0, 1, 12);
  for (let count = 0; count < 800; count++) {
    for (const { id } of all_exercises.slice(0, 7)) {
      for (const set of [1, 2, 3]) {
        workout_sets.push({ ...makeSet(app.getDateKey(date), set, 50, 10), exerciseId: id });
      }
    }
    date.setDate(date.getDate() + 2);
  }
  const start_time = performance.now();
  const today = app.getDateKey(date);
  app.getWeeks(workout_sets, today, app.countWeeks(workout_sets, today));
  const [first_id] = app.getDoneExerciseIds(workout_sets);
  assert.equal(app.getExerciseWorkouts(workout_sets, first_id).length, 800);
  const used_time = performance.now() - start_time;
  console.log(`5 years: ${used_time.toFixed(0)} ms`);
  assert.ok(used_time < 100, `${used_time} ms`);
});

test("dates: read and written back the same, every day of 3 years", () => {
  for (let count = 0; count < 1100; count++) {
    const date_key = app.getDateKey(new Date(2025, 0, 1 + count));
    assert.equal(app.getDateKey(app.readDateKey(date_key)), date_key);
  }
  assert.equal(app.getFullDateText("2026-12-05"), "05/12/2026");
});

// ---------- Step 6: settings and backup ----------

// Plans, workouts and an exercise of yours, to see if a backup loses something
function makeFullData() {
  const workout_sets = [];
  const date = new Date(2024, 0, 1, 12);
  for (let count = 0; count < 500; count++) {
    for (const set of [1, 2, 3]) workout_sets.push(makeSet(app.getDateKey(date), set, count / 4, 10));
    date.setDate(date.getDate() + 2);
  }
  return {
    account: null,
    unsent_changes: {},
    closed_account_id: null,
    plan_exercises: app.week_days.map((day) => ({ day, exerciseId: "own_1", sets: 3, reps: 10 })),
    own_exercises: [
      makeOwnExercise("own_1", 'Máquina "nova" <b> 💪', "chest"),
      { ...makeOwnExercise("own_2", "Zebra", "biceps"), isDeleted: true },
      { ...makeOwnExercise("own_3", "Prancha", "abdominals"), isTimed: true },
    ],
    workout_sets,
    language: "en",
  };
}

test("language: every text changes at once, and is saved", () => {
  emptyApp();
  app.changeLanguage("en");
  assert.equal(getText("tab.plans"), "Plans");
  assert.equal(app.getDayName(0), "Monday");
  assert.equal(app.formatNumber(62.5), "62.5");
  assert.equal(readSavedData().language, "en");
  app.changeLanguage("pt");
  assert.equal(getText("tab.plans"), "Planos");
  assert.equal(app.formatNumber(62.5), "62,5");
});

test("backup: everything comes back the same after losing the data", async () => {
  const full_data = makeFullData();
  app.useAppData.setState(full_data);
  const backup_text = app.makeBackupText();
  for (let count = 0; count < 5; count++) {
    emptyApp();
    app.changeLanguage("pt");
    await app.loadBackup(app.readBackupText(backup_text));
    assert.deepEqual(getData(), { ...full_data, language: "pt" }); // the one of this device
    assert.deepEqual(readSavedData(), { ...full_data, language: "pt" });
    assert.deepEqual(JSON.parse(app.makeBackupText()), JSON.parse(backup_text));
  }
  assert.equal(findExercises("maquina nova", "")[0].id, "own_1"); // the search has it too
  assert.equal(findExercises("zebra", "").length, 0);
  app.changeLanguage("pt");
});

test("backup: one of version 1 is updated", async () => {
  emptyApp();
  const old_plan = [{ day: 1, exerciseId: "Pullups", sets: 3, reps: 10 }];
  const state = { plan_exercises: old_plan, own_exercises: [], workout_sets: [] };
  await app.loadBackup(app.readBackupText(JSON.stringify({ version: 1, state })));
  assert.equal(getData().plan_exercises[0].day, 0); // Monday
});

test("backup: wrong files are refused and your data does not change", () => {
  app.useAppData.setState(makeFullData());
  const good_backup = JSON.parse(app.makeBackupText());
  const data_before = structuredClone(getData());

  // Each one changes a good backup into a wrong one
  const mistakes = [
    (backup) => { backup.version = app.data_version + 1; }, // made by a newer app
    (backup) => { delete backup.version; },
    (backup) => { delete backup.state; },
    (backup) => { delete backup.state.workout_sets; },
    (backup) => { backup.state.plan_exercises = {}; },
    (backup) => { backup.state.plan_exercises[0].day = 7; },
    (backup) => { backup.state.plan_exercises[0].sets = "3"; },
    (backup) => { backup.state.plan_exercises.push(null); },
    (backup) => { delete backup.state.own_exercises[0].name; },
    (backup) => { backup.state.own_exercises[0].primaryMuscles = "chest"; },
    (backup) => { backup.state.workout_sets[0].date = "28/12/2026"; },
    (backup) => { backup.state.workout_sets[0].weight = null; },
    (backup) => { backup.state.workout_sets[0].weight = -1; },
    (backup) => { backup.state.workout_sets[0].reps = 2.5; },
  ];
  for (const makeMistake of mistakes) {
    const backup = structuredClone(good_backup);
    makeMistake(backup);
    assert.throws(() => app.readBackupText(JSON.stringify(backup)), undefined, String(makeMistake));
  }
  const good_text = JSON.stringify(good_backup);
  for (const wrong_text of ["", "{", "null", "[]", "42", "<html>", good_text.slice(0, -1)]) {
    assert.throws(() => app.readBackupText(wrong_text), undefined, wrong_text.slice(0, 20));
  }
  assert.deepEqual(getData(), data_before);
  app.changeLanguage("pt");
});

// ---------- After the review: order, old dates and seconds ----------

test("languages: each one has its own name in both files", () => {
  assert.deepEqual(app.languages, ["pt", "en"]);
  for (const name of app.languages) {
    const text_key = `settings.language_${name}`;
    assert.notEqual(getText(text_key), text_key);
  }
});

test("plan: 1000 changes of place lose nothing and only move that day", () => {
  emptyApp();
  const ids = all_exercises.slice(0, 6).map((exercise) => exercise.id);
  for (const id of ids) for (const day of [0, 1]) app.addPlanExercise(day, id);
  app.changePlanExercise(0, ids[2], { sets: 7 });
  const getDayIds = (day) =>
    app.getDayExercises(getData().plan_exercises, day).map((item) => item.exerciseId);
  const expected_ids = [...ids];
  for (let count = 0; count < 1000; count++) {
    const place = (count * 7) % 5;
    const day_exercises = app.getDayExercises(getData().plan_exercises, 0);
    app.swapPlanExercises(day_exercises[place], day_exercises[place + 1]);
    const [first_id, second_id] = expected_ids.slice(place, place + 2);
    expected_ids.splice(place, 2, second_id, first_id);
  }
  assert.deepEqual(getDayIds(0), expected_ids);
  assert.deepEqual(getDayIds(1), ids);
  const changed = getData().plan_exercises.filter((item) => item.sets === 7);
  assert.deepEqual(changed.map((item) => [item.day, item.exerciseId]), [[0, ids[2]]]);
  assert.deepEqual(readSavedData().plan_exercises, getData().plan_exercises);
});

test("workout: changing an old date leaves all the others as they were", () => {
  emptyApp();
  const dates = Array.from({ length: 300 }, (_, index) =>
    app.getDateKey(new Date(2026, 0, 1 + index)),
  );
  app.useAppData.setState({ workout_sets: dates.map((date) => makeSet(date, 1, 60, 10)) });
  for (const date of dates.slice(100, 200)) app.saveWorkoutSet(makeSet(date, 1, 80, 5));
  for (const [index, date] of dates.entries()) {
    const [day_set] = app.getSetsOfDay(getData().workout_sets, date, "Barbell_Squat");
    assert.equal(day_set.weight, index >= 100 && index < 200 ? 80 : 60, date);
  }
  assert.equal(getData().workout_sets.length, 300);
  // In an old date, "Last time" is the one before that date
  const last_sets = app.getLastSets(getData().workout_sets, dates[100], "Barbell_Squat");
  assert.equal(last_sets[0].date, dates[99]);
});

test("workout: a date has its plan, and everything else that was done, once", () => {
  const workout_sets = [
    { ...makeSet("2026-12-28", 1, 0, 8), exerciseId: "Pullups" },
    { ...makeSet("2026-12-28", 2, 0, 7), exerciseId: "Pullups" },
    makeSet("2026-12-28", 1, 60, 10),
    { ...makeSet("2026-12-28", 1, 0, 7), exerciseId: "no_such_id" },
    { ...makeSet("2026-12-27", 1, 0, 7), exerciseId: "Leg_Press" },
  ];
  const plan = [
    { day: 0, exerciseId: "Barbell_Squat", sets: 3, reps: 10 },
    { day: 1, exerciseId: "Plank", sets: 3, reps: 30 },
  ];
  const getExercises = (...choices) =>
    app.getDateExercises(...choices).map((item) => `${item.exerciseId} ${item.sets}`);
  // 2026-12-28 is a Monday (day 0)
  const monday = "2026-12-28";
  assert.deepEqual(getExercises(plan, workout_sets, monday), ["Barbell_Squat 3", "Pullups 0"]);
  assert.deepEqual(getExercises([], workout_sets, monday), ["Pullups 0", "Barbell_Squat 0"]);
  assert.deepEqual(getExercises(plan, workout_sets, "2026-12-29"), ["Plank 3"]);
  assert.deepEqual(getExercises([], [], monday), []);
});

test("seconds: the right exercises, texts, metrics and volume", () => {
  emptyApp();
  for (const id of ["Dead_Hang", "Plank", "Side_Bridge"]) assert.ok(getExercise(id).isTimed, id);
  for (const id of ["Barbell_Squat", "Pullups"]) assert.ok(!getExercise(id).isTimed, id);
  assert.ok(all_exercises.every((exercise) => !("category" in exercise)));

  const heavy_sets = [{ weight: 5, reps: 30 }, { weight: 5, reps: 25 }, { weight: 2.5, reps: 40 }];
  assert.equal(app.getSetsText(heavy_sets, true), "5 kg × 30, 25 s · 2,5 kg × 40 s");
  assert.equal(app.getSetsText(heavy_sets, false), "5 kg × 30, 25 · 2,5 kg × 40");
  const light_sets = [{ weight: 0, reps: 40 }, { weight: 0, reps: 35 }];
  assert.equal(app.getSetsText(light_sets, true), "40, 35 s");
  assert.equal(app.getSetsText(light_sets, false), "40, 35 rep");

  const getMetricNames = (...choices) => app.getMetrics(...choices).map((item) => item.name);
  assert.deepEqual(getMetricNames(true, false), ["longest_time", "total_time"]);
  assert.deepEqual(getMetricNames(true, true), ["max_weight", "longest_time", "total_time"]);
  assert.deepEqual(getMetricNames(false, false), ["reps"]);
  assert.deepEqual(getMetricNames(false, true), ["max_weight", "strength", "volume", "reps"]);
  const hang_sets = [30, 45, 20].map((seconds, index) => ({
    ...makeSet("2026-12-28", index + 1, 10, seconds),
    exerciseId: "Dead_Hang",
  }));
  assert.equal(getMetric("longest_time")(hang_sets), 45);
  assert.equal(getMetric("total_time")(hang_sets), 95);

  // 10 kg during 95 seconds is not 950 kg lifted
  const [week] = app.getWeeks([...hang_sets, makeSet("2026-12-28", 1, 60, 10)], "2026-12-28", 1);
  assert.deepEqual([week.sets, week.volume], [4, 600]);
});

test("weeks: 4000 dates, each one in its own week, from Monday to Sunday", () => {
  const date = new Date(2020, 0, 1, 12);
  for (let count = 0; count < 4000; count++) {
    const date_key = app.getDateKey(date);
    const week_dates = app.getWeekDates(date_key);
    assert.equal(new Set(week_dates).size, 7);
    assert.equal(week_dates[app.getWeekDay(date)], date_key);
    assert.deepEqual(week_dates, week_dates.toSorted());
    assert.equal(app.getWeekDay(app.readDateKey(week_dates[0])), 0);
    date.setDate(date.getDate() + 1);
  }
});

// ---------- Logs ----------

// Runs the test with an empty folder and a clock that it can change
async function testLogs(runTest) {
  await app.writeLog("test: before"); // after this line, the older ones are all saved
  log_files.clear();
  mock.timers.enable({ apis: ["Date"] });
  try {
    await runTest((date_text) => mock.timers.setTime(new Date(date_text).getTime()));
  } finally {
    mock.timers.reset();
    log_files.clear();
  }
}
// The lines of the events, without the places in the code below each one
const readLines = (file_name) =>
  log_files
    .get(file_name)
    .toString()
    .split("\n")
    .filter((line) => /^\d/.test(line));

test("logs: 400 days, one file each, and only the ones of the last 7 days", () =>
  testLogs(async (setTime) => {
    const day_names = [];
    for (let day = 0; day < 400; day++) {
      const date = new Date(2026, 0, 1 + day, 12);
      setTime(date);
      day_names.push(`log-${app.getDateKey(date)}.txt`);
      await app.writeLog("test: morning");
      await app.writeLog("test: evening");
      assert.deepEqual([...log_files.keys()].sort(), day_names.slice(-7));
      assert.equal(readLines(day_names.at(-1)).length, 2);
    }
  }));

test("logs: after days without opening the app, the old files are deleted", () =>
  testLogs(async (setTime) => {
    for (const day of ["01", "02", "03", "08"]) {
      setTime(`2026-12-${day}T12:00`);
      await app.writeLog("test: day");
    }
    const kept_names = ["log-2026-12-02.txt", "log-2026-12-03.txt", "log-2026-12-08.txt"];
    assert.deepEqual([...log_files.keys()].sort(), kept_names);
    setTime("2027-03-01T12:00");
    await app.writeLog("test: day");
    assert.deepEqual([...log_files.keys()], ["log-2027-03-01.txt"]);
  }));

test("logs: 3000 events at once around midnight, in order and in the right day", () =>
  testLogs(async (setTime) => {
    const writes = [];
    for (let count = 0; count < 3000; count++) {
      setTime(count < 1500 ? "2026-12-31T23:59:59" : "2027-01-01T00:00:00");
      writes.push(app.writeLog("test: ação", { count }));
    }
    await Promise.all(writes);
    const old_lines = readLines("log-2026-12-31.txt");
    const new_lines = readLines("log-2027-01-01.txt");
    assert.equal(old_lines[0], '23:59:59 INFO  test: ação {"count":0}');
    assert.equal(new_lines[0], '00:00:00 INFO  test: ação {"count":1500}');
    const counts = [...old_lines, ...new_lines].map((line) => Number(line.match(/\d+(?=}$)/)[0]));
    assert.deepEqual(counts, Array.from({ length: 3000 }, (_, index) => index));
  }));

test("logs: every change of the data writes one line, with its name", () =>
  testLogs(async (setTime) => {
    setTime("2026-12-28T12:00");
    const own_exercise = {
      id: "own_1",
      isOwn: true,
      name: "Mine",
      equipment: "machine",
      primaryMuscles: ["chest"],
      secondaryMuscles: [],
    };
    const new_set = { date: "2026-12-28", exerciseId: "own_1", set: 1, weight: 60, reps: 10 };
    const plan_exercises = () => app.useAppData.getState().plan_exercises;
    const changes = [
      ["own exercise: saved", () => app.saveOwnExercise(own_exercise)],
      ["plan: exercise added", () => app.addPlanExercise(0, "own_1")],
      ["plan: exercise added", () => app.addPlanExercise(0, "Barbell_Squat")],
      ["plan: exercise changed", () => app.changePlanExercise(0, "own_1", { sets: 4 })],
      ["plan: exercises swapped", () => app.swapPlanExercises(...plan_exercises().slice(-2))],
      ["plan: exercise removed", () => app.removePlanExercise(0, "Barbell_Squat")],
      ["workout: set saved", () => app.saveWorkoutSet(new_set)],
      ["workout: set saved", () => app.saveWorkoutSet({ ...new_set, weight: 62.5 })],
      ["workout: set removed", () => app.removeWorkoutSet("2026-12-28", "own_1", 1)],
      ["own exercise: deleted", () => app.deleteOwnExercise("own_1")],
      ["settings: language", () => app.changeLanguage("pt")],
      ["backup: loaded", () => app.loadBackup(app.readBackupText(app.makeBackupText()))],
    ];
    for (const [, change] of changes) await change();
    await app.writeWarning("test: refused", { weight: "6o" });
    await app.writeError("test: last", new Error("broken"));
    const lines = readLines("log-2026-12-28.txt");
    assert.equal(lines.length, changes.length + 2);
    changes.forEach(([name], index) => assert.ok(lines[index].includes(` INFO  ${name} {`), lines[index]));
    assert.ok(lines.at(-2).endsWith(' WARN  test: refused {"weight":"6o"}'), lines.at(-2));
    assert.ok(lines.at(-1).endsWith(" ERROR test: last Error: broken"), lines.at(-1));
  }));

test("logs: when the folder fails, the app still works", () =>
  testLogs(async (setTime) => {
    setTime("2026-12-28T12:00");
    const show_warning = mock.method(console, "warn", () => {});
    const break_folder = mock.method(fake_folder, "getFileHandle", async () => {
      throw new Error("no space");
    });
    app.addPlanExercise(6, "Barbell_Squat");
    await app.writeLog("test: lost");
    assert.ok(app.useAppData.getState().plan_exercises.some((item) => item.day === 6));
    assert.ok(show_warning.mock.callCount() > 0);
    break_folder.mock.restore();
    await app.writeLog("test: works again");
    show_warning.mock.restore();
    assert.ok(readLines("log-2026-12-28.txt").at(-1).includes("works again"));
    app.removePlanExercise(6, "Barbell_Squat");
  }));

// What each browser writes in error.stack, for a function called at line 3 and another
// one at line 1 of a file of the published app, with React in the middle
const app_file = "https://test.dev/TrevoGym/assets/index-abc.js";
const library_file = "https://test.dev/TrevoGym/assets/libraries-abc.js";
const stacks = {
  Chrome: `Error: test
    at saveSet (${app_file}:3:5)
    at Object.run (${library_file}:9:99)
    at ${app_file}:1:1`,
  Safari: `saveSet@${app_file}:3:5\nrun@${library_file}:9:99\n@${app_file}:1:1`,
  Firefox: `saveSet@${app_file}:3:5\nrun@${library_file}:9:99\n@${app_file}:1:1\n`,
};
// The source map: line 1 comes from App.jsx:1, and line 3 from AppData.js:8
const source_map = {
  version: 3,
  names: [],
  sources: ["../../src/App.jsx", "../../src/data/AppData.js"],
  mappings: "AAAA;;ACOA",
};

test("code places: the same in Chrome, Safari and Firefox, and each file is read once", async () => {
  const fake_fetch = mock.method(globalThis, "fetch", async (address) =>
    String(address).endsWith(".map")
      ? Response.json(source_map)
      : // The text is also in the code itself, as in the published app
        new Response('split("//# sourceMappingURL=")\n//# sourceMappingURL=index-abc.js.map\n'),
  );
  const all_places = await Promise.all(
    Array.from({ length: 300 }, (_, index) => {
      const stack = Object.values(stacks)[index % 3];
      return app.getCodePlaces(Object.assign(new Error("test"), { stack }));
    }),
  );
  fake_fetch.mock.restore();
  for (const places of all_places) {
    assert.deepEqual(places, ["saveSet (src/data/AppData.js:8)", "src/App.jsx:1"]);
  }
  assert.equal(fake_fetch.mock.callCount(), 2); // the file and its map
});

test("code places: without a source map, or without an error, the log is still written", () =>
  testLogs(async (setTime) => {
    setTime("2026-12-28T12:00");
    const fake_fetch = mock.method(globalThis, "fetch", async () => {
      throw new TypeError("no internet");
    });
    const stack = stacks.Safari.replaceAll("abc", "other");
    const reasons = [Object.assign(new Error("broken"), { stack }), "a text", undefined, null, {}];
    for (const reason of reasons) await app.writeError("test: error", reason);
    fake_fetch.mock.restore();
    const lines = readLines("log-2026-12-28.txt");
    assert.equal(lines.length, reasons.length);
    assert.ok(lines[1].endsWith("ERROR test: error a text"), lines[1]);
    const full_text = log_files.get("log-2026-12-28.txt").toString();
    assert.ok(full_text.includes("index-other.js:3:5"), "the stack of the browser is lost");
  }));

// ---------- Step 7: what goes to the account ----------

// 5 years, 3 or 4 workouts a week, 20 sets each
function makeOnlineTestData() {
  const workout_sets = [];
  for (let day = 0; day < 5 * 365; day += 2) {
    const date = new Date(Date.UTC(2022, 0, 1 + day)).toISOString().slice(0, 10);
    for (let set = 1; set <= 20; set++) {
      workout_sets.push({ date, exerciseId: `Exercise.${set % 5}/[a]`, set, weight: 62.5, reps: 8 });
    }
  }
  return {
    plan_exercises: [
      { day: 2, exerciseId: "B", sets: 3, reps: 8 },
      { day: 0, exerciseId: "Z", sets: 3, reps: 8 },
      { day: 0, exerciseId: "A", sets: 4, reps: 10 },
    ],
    own_exercises: [makeOwnExercise("own_1", "Pec deck", "chest")],
    workout_sets,
  };
}

const no_data = { plan_exercises: [], own_exercises: [], workout_sets: [] };
const sortByText = (items) => items.map((item) => JSON.stringify(item)).sort();

// Signed in, without internet: the changes wait in unsent_changes
function testSignedIn(runTest) {
  emptyApp();
  app.useAppData.setState({ account: { id: "abc", email: "test@example.com" } });
  try {
    runTest(() => getData().unsent_changes);
  } finally {
    app.clearData();
  }
  assert.deepEqual(getData().unsent_changes, {});
}

test("online: 5 years become changes and come back the same", () => {
  const data = makeOnlineTestData();
  const changes = app.getChanges(no_data, data);
  assert.equal(Object.keys(changes).length, data.workout_sets.length + 3);
  const same_data = app.applyChanges(no_data, JSON.parse(JSON.stringify(changes)));
  assert.deepEqual(sortByText(same_data.workout_sets), sortByText(data.workout_sets));
  assert.deepEqual(same_data.own_exercises, data.own_exercises);
  const monday = same_data.plan_exercises.filter((item) => item.day === 0);
  assert.deepEqual(monday.map((item) => item.exerciseId), ["Z", "A"], "the order of the day");
  assert.deepEqual(app.getChanges(data, data), {});
  assert.deepEqual(app.applyChanges(data, app.getChanges(data, no_data)), no_data);
});

test("online: 300 random changes on top of the old data always give the new data", () => {
  let data = makeOnlineTestData();
  data = { ...data, workout_sets: data.workout_sets.slice(0, 100) };
  const first_data = data;
  let changes = {};
  for (let count = 0; count < 300; count++) {
    const number = (count * 7919) % 120; // the same in every run, but in no order
    const workout_sets = data.workout_sets.filter((item, index) => index !== number);
    const new_set = makeSet("2026-12-28", number, count, 8);
    if (count % 3 > 0) {
      workout_sets.push(new_set);
    }
    const unique_sets = [...new Map(workout_sets.map((item) =>
      [`${item.date} ${item.exerciseId} ${item.set}`, item])).values()];
    const plan_exercises = count % 5 === 0 ? data.plan_exercises.toReversed() : data.plan_exercises;
    const new_data = { ...data, plan_exercises, workout_sets: unique_sets };
    changes = { ...changes, ...app.getChanges(data, new_data) };
    data = new_data;
  }
  const result = app.applyChanges(first_data, changes);
  assert.deepEqual(sortByText(result.workout_sets), sortByText(data.workout_sets));
  assert.deepEqual(app.getChanges(result, data), {});
});

test("online: signed in, each change waits to be sent, once for each item", () =>
  testSignedIn((getUnsent) => {
    for (let weight = 1; weight <= 200; weight++) {
      app.saveWorkoutSet(makeSet("2026-12-28", 1, weight, 8));
    }
    assert.equal(Object.keys(getUnsent()).length, 1);
    app.addPlanExercise(0, "Pullups");
    app.addPlanExercise(0, "Barbell_Squat");
    app.removeWorkoutSet("2026-12-28", makeSet("2026-12-28", 1, 1, 1).exerciseId, 1);
    const [set_change, day_change] = Object.values(getUnsent());
    assert.equal(set_change.is_removed, true);
    assert.equal(day_change.item.exercises.length, 2); // the whole day
    app.changeLanguage("en");
    app.changeLanguage("pt");
    assert.equal(Object.keys(getUnsent()).length, 2, "the language is not sent");
  }));

test("online: a change made while the others are being sent is not lost", () =>
  testSignedIn((getUnsent) => {
    app.saveWorkoutSet(makeSet("2026-12-28", 1, 60, 8));
    app.saveWorkoutSet(makeSet("2026-12-28", 2, 60, 8));
    const sent_changes = getUnsent();
    app.saveWorkoutSet(makeSet("2026-12-28", 1, 65, 8));
    app.confirmSent(sent_changes);
    assert.deepEqual(Object.values(getUnsent()).map((change) => change.item.weight), [65]);
    // The account still has the old weight: the one of the phone stays on top
    app.loadOnlineData({ ...no_data, workout_sets: [makeSet("2026-12-28", 1, 60, 8)] });
    assert.equal(getData().workout_sets[0].weight, 65);
    // What another device removed goes away
    app.confirmSent(getUnsent());
    app.loadOnlineData(no_data);
    assert.equal(getData().workout_sets.length, 0);
  }));

test("online: closed by itself, the changes still wait for the same account", () => {
  testSignedIn((getUnsent) => {
    app.saveWorkoutSet(makeSet("2026-12-28", 1, 60, 8));
    app.closeAccount();
    assert.deepEqual([getData().account, getData().closed_account_id], [null, "abc"]);
    app.saveWorkoutSet(makeSet("2026-12-28", 2, 60, 8));
    assert.equal(Object.keys(getUnsent()).length, 2);
    app.clearData();
    assert.equal(getData().closed_account_id, null);
  });
});

test("online: the first time joins both, and the account wins in the same set", () => {
  const phone_data = {
    ...no_data,
    plan_exercises: [{ day: 0, exerciseId: "A", sets: 3, reps: 8 }],
    workout_sets: [makeSet("2026-12-28", 1, 60, 8), makeSet("2026-12-28", 2, 60, 8)],
  };
  const online_data = { ...no_data, workout_sets: [makeSet("2026-12-28", 2, 99, 8)] };
  const unsent_changes = app.getMissingItems(online_data, phone_data);
  assert.equal(Object.keys(unsent_changes).length, 2);
  const joined_data = app.applyChanges(online_data, unsent_changes);
  assert.deepEqual(joined_data.workout_sets.map((item) => item.weight).sort(), [60, 99]);
  assert.equal(joined_data.plan_exercises.length, 1);
});

test("online: a backup loaded while signed in also takes out what it does not have", () =>
  testSignedIn((getUnsent) => {
    const backup = app.readBackupText(app.makeBackupText());
    app.saveWorkoutSet(makeSet("2026-12-28", 1, 60, 8));
    app.confirmSent(getUnsent());
    app.loadBackup(backup);
    assert.deepEqual(Object.values(getUnsent()).map((change) => change.is_removed), [true]);
    assert.ok(getData().account, "the account closed");
  }));

test("online: the backup file has nothing of the account", () =>
  testSignedIn(() => {
    app.saveWorkoutSet(makeSet("2026-12-28", 1, 60, 8));
    const backup_text = app.makeBackupText();
    assert.ok(!backup_text.includes("example.com") && !backup_text.includes("unsent"));
  }));

test("online: an account of Firebase closes, and the data stays", async () => {
  const state = { ...makeOnlineTestData(), account: { id: "old", email: "a@example.com" } };
  saved_texts.set("trevogym-data", JSON.stringify({ state, version: 2 }));
  await app.useAppData.persist.rehydrate();
  assert.equal(getData().account, null);
  assert.equal(getData().workout_sets.length, state.workout_sets.length);
  assert.deepEqual(getData().plan_exercises, state.plan_exercises); // the days do not move again
  emptyApp();
});
