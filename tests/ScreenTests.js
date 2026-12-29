// ScreenTests.js: stress tests of the app on the screen: taps, swipes and typing,
// much faster than a person. Each step adds its tests to screen_tests.
//
// How to run: open the app (F5), press F12 and write in the Console:
//
//   (await import("/tests/ScreenTests.js")).runScreenTests()
//
// It is not part of the published app.

import { useAppData } from "../src/data/AppData.js";
import { readLogFiles, writeLog } from "../src/logs/Log.js";
import { getDateKey, getWeekDay } from "../src/texts/TextFormat.js";
import { app_version } from "../src/Version.js";

const tab_count = 5;

// Your plan is put away while the tests run, and comes back at the end. The logs of
// the tests go to another folder, which is deleted.
export async function runScreenTests() {
  // The tests erase the data, and that would also go to your account
  if (useAppData.getState().account) throw new Error("Sign out before the tests");
  const app_folder = await navigator.storage.getDirectory();
  const test_folder = await app_folder.getDirectoryHandle("tests", { create: true });
  const getDirectory = async () => test_folder;
  try {
    return await replaceWhile(navigator.storage, { getDirectory }, runWithYourDataAway);
  } finally {
    await app_folder.removeEntry("tests", { recursive: true });
  }
}

async function runWithYourDataAway() {
  const your_data = useAppData.getState();
  const browser_confirm = window.confirm;
  window.confirm = () => true; // nobody is here to tap "OK"
  try {
    return await runEachTest();
  } finally {
    await writeLog("test: end"); // after this line, all the others are saved
    useAppData.setState(your_data);
    window.confirm = browser_confirm;
  }
}

async function runEachTest() {
  const results = [];
  for (const [test_name, runTest] of Object.entries(screen_tests)) {
    try {
      await runTest();
      results.push({ test: test_name, result: "ok" });
    } catch (test_error) {
      results.push({ test: test_name, result: `FAILED: ${test_error.message}` });
    }
  }
  console.table(results);
  return results;
}

// ---------- Tools ----------

function check(is_right, message) {
  if (!is_right) throw new Error(message);
}

function wait(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

// Waits until something is true, for 10 seconds at most (a browser window behind
// others draws only once or twice a second)
async function waitUntil(isTrue, message) {
  for (let count = 0; count < 200; count++) {
    if (isTrue()) return;
    await wait(50);
  }
  throw new Error(message);
}

// Changes a field the way typing does, so React notices it
function writeInField(field, value) {
  const field_type = Object.getPrototypeOf(field);
  Object.getOwnPropertyDescriptor(field_type, "value").set.call(field, value);
  const event_name = field.tagName === "SELECT" ? "change" : "input";
  field.dispatchEvent(new Event(event_name, { bubbles: true }));
}

const findAll = (selector) => [...document.querySelectorAll(selector)];
const find = (selector) => document.querySelector(selector);
const getSearchField = () => find(".exercise_search input");
// In Plans: "+ Add"; in the list of exercises: "Done"
const getPlansButton = () => find(".screen:nth-child(2) .top_bar button");
const getAreaMenu = () => find(".exercise_search select");
const countRows = () => findAll(".exercise_search ~ .list .row").length;

// Starts with an empty plan, on Monday, with the plan in view
async function openEmptyPlan() {
  find(".own_exercise button.secondary")?.click();
  await wait(50);
  if (getSearchField()) getPlansButton().click();
  await wait(50);
  useAppData.setState({ plan_exercises: [], own_exercises: [], workout_sets: [] });
  findAll(".screen:nth-child(2) .day_picker button")[0].click();
  await wait(50);
}

async function openExerciseList() {
  if (getSearchField()) return;
  getPlansButton().click();
  await waitUntil(getSearchField, "the exercise list did not open");
}

async function clearSearch() {
  await openExerciseList();
  writeInField(getSearchField(), "");
  writeInField(getAreaMenu(), "");
  await wait(100);
}

// The lit button and the screen in view must be the same tab
function isTabInView(tab_index) {
  const screens_element = find(".screens");
  const tab_button = findAll(".tab_bar button")[tab_index];
  return (
    Math.abs(screens_element.scrollLeft - tab_index * screens_element.clientWidth) < 2 &&
    tab_button.classList.contains("active") &&
    findAll(".tab_bar .active").length === 1
  );
}

// ---------- Tests ----------

const screen_tests = {
  // Step 1
  async "tabs: each one opens its screen"() {
    for (const tab_index of [1, 2, 3, 0, 3, 0]) {
      findAll(".tab_bar button")[tab_index].click();
      await waitUntil(() => isTabInView(tab_index), `tab ${tab_index} did not open`);
    }
    check(findAll(".screen > .top_bar h1").length === tab_count, "a screen has no title");
  },

  async "tabs: 40 very fast taps end on the last one"() {
    for (let count = 0; count < 40; count++) {
      findAll(".tab_bar button")[count % tab_count].click();
      await wait(15);
    }
    findAll(".tab_bar button")[1].click();
    await waitUntil(() => isTabInView(1), "the wrong tab is open");
  },

  async "layout: nothing is wider than the screen"() {
    check(document.documentElement.scrollWidth <= window.innerWidth, "the page is too wide");
    for (const element of findAll(".screen, .top_bar, .screen_body, .card")) {
      check(element.scrollWidth <= element.clientWidth, `too wide: ${element.className}`);
    }
  },

  // Step 2
  async "search: typing and deleting 100 times shows the right list"() {
    await clearSearch();
    const search_text = "shoulder press";
    for (let count = 0; count < 100; count++) {
      writeInField(getSearchField(), search_text.slice(0, count % (search_text.length + 1)));
    }
    writeInField(getSearchField(), search_text);
    await waitUntil(() => countRows() === 10, `${countRows()} rows, not 10`);
  },

  async "search: every option of the body menu works"() {
    await clearSearch();
    for (const option of getAreaMenu().options) {
      writeInField(getAreaMenu(), option.value);
      await wait(30);
      check(countRows() > 0, `${option.text} is empty`);
    }
  },

  async "search: the hidden exercises button removes the filter"() {
    await clearSearch();
    writeInField(getSearchField(), "shoulder press");
    writeInField(getAreaMenu(), "chest");
    await waitUntil(() => find(".hidden_exercises"), "the button did not appear");
    find(".hidden_exercises").click();
    await waitUntil(() => countRows() === 10, "the hidden exercises did not appear");
    check(getAreaMenu().value === "", "the filter is still there");
    check(!find(".hidden_exercises"), "the button is still there");
  },

  async "search: a new search goes back to the top"() {
    await clearSearch();
    const screen_element = getSearchField().closest(".screen_body");
    screen_element.scrollTop = 3000;
    await wait(100);
    writeInField(getSearchField(), "press");
    await wait(100);
    check(screen_element.scrollTop === 0, "the list is not at the top");
  },

  async "search: Show more reaches the last exercise"() {
    await clearSearch();
    const total_count = Number(find(".screen:nth-child(2) .subtitle").textContent.split(":")[1]);
    while (find(".show_more")) {
      find(".show_more").click();
      await wait(20);
    }
    check(countRows() === total_count, `${countRows()} rows, not ${total_count}`);
  },

  async "search: nothing found, then found again"() {
    writeInField(getSearchField(), "zzzz");
    await waitUntil(() => countRows() === 0, "there should be no rows");
    await clearSearch();
    check(countRows() === 50, "the list did not come back");
  },

  async "search: what you typed is still there after changing tab"() {
    writeInField(getSearchField(), "squat");
    for (const tab_index of [3, 1]) {
      findAll(".tab_bar button")[tab_index].click();
      await waitUntil(() => isTabInView(tab_index), `tab ${tab_index} did not open`);
    }
    check(getSearchField().value === "squat", "the search was lost");
    await clearSearch();
  },

  // Step 3
  async "plan: add 5 exercises to Monday, only Monday has them"() {
    await openEmptyPlan();
    await clearSearch();
    for (const round_button of findAll(".row .round").slice(0, 5)) round_button.click();
    await waitUntil(() => findAll(".round.active").length === 5, "not 5 chosen exercises");
    getPlansButton().click();
    await waitUntil(() => findAll(".plan_exercise").length === 5, "Monday does not have 5");
    findAll(".screen:nth-child(2) .day_picker button")[1].click();
    await waitUntil(() => findAll(".plan_exercise").length === 0, "Tuesday is not empty");
    findAll(".screen:nth-child(2) .day_picker button")[0].click();
    await waitUntil(() => findAll(".plan_exercise").length === 5, "Monday lost them");
  },

  async "plan: 150 fast taps on + stop at 99, and on - stop at 1"() {
    const [less_button, more_button] = findAll(".stepper button");
    const number = find(".stepper strong");
    for (let count = 0; count < 150; count++) {
      more_button.click();
      await wait(0); // each tap is a separate one, like with a finger
    }
    await waitUntil(() => number.textContent === "99", `stopped at ${number.textContent}`);
    for (let count = 0; count < 150; count++) {
      less_button.click();
      await wait(0); // each tap is a separate one, like with a finger
    }
    await waitUntil(() => number.textContent === "1", `stopped at ${number.textContent}`);
  },

  async "plan: remove every exercise"() {
    while (find(".plan_exercise button.danger")) {
      find(".plan_exercise button.danger").click();
      await wait(20);
    }
    check(useAppData.getState().plan_exercises.length === 0, "some are still saved");
  },

  async "own exercise: create, change and delete"() {
    await openEmptyPlan();
    await clearSearch();
    writeInField(getSearchField(), "zebra curl");
    await wait(50);
    find(".create_exercise").click();
    await waitUntil(() => find(".own_exercise"), "the form did not open");
    check(find(".own_exercise input").value === "zebra curl", "the name is not filled in");
    find(".own_exercise button.primary").click();
    await waitUntil(() => find(".row .round.active"), "it was not created and chosen");

    find(".row .link").click();
    await waitUntil(() => find(".own_exercise"), "the form did not open to change it");
    writeInField(find(".own_exercise input"), "zebra curl two");
    find(".own_exercise button.primary").click();
    await waitUntil(() => find(".row strong")?.textContent === "zebra curl two", "the name did not change");
    check(useAppData.getState().plan_exercises.length === 1, "it left the plan when it changed");

    find(".row .link").click();
    await waitUntil(() => find(".own_exercise button.danger"), "there is no delete button");
    find(".own_exercise button.danger").click();
    await waitUntil(() => countRows() === 0, "it is still in the list");
    check(useAppData.getState().plan_exercises.length === 0, "it is still in the plan");
  },

  async "layout: very long names stay inside the screen"() {
    await openEmptyPlan();
    await clearSearch();
    find(".create_exercise").click();
    await waitUntil(() => find(".own_exercise"), "the form did not open");
    writeInField(find(".own_exercise input"), "W".repeat(60));
    find(".own_exercise button.primary").click();
    await waitUntil(() => find(".row .round.active"), "it was not created");
    await screen_tests["layout: nothing is wider than the screen"]();
    getPlansButton().click();
    await waitUntil(() => find(".plan_exercise"), "it is not in the plan");
    find(".plan_exercise summary").click();
    await waitUntil(() => find(".plan_exercise[open]"), "it did not open");
    await screen_tests["layout: nothing is wider than the screen"]();
  },

  // Step 4
  async "workout: write, save, change and remove a set"() {
    await openWorkout();
    const [weight_field, reps_field] = findAll(".set_row input");
    writeInField(weight_field, "62,5");
    writeInField(reps_field, "8");
    await wait(20);
    check(getSets().length === 0, "it was saved before the tap on ✓");
    find(".set_row .round").click();
    await waitUntil(() => getSets().length === 1, "it was not saved");
    check(getSets()[0].weight === 62.5 && getSets()[0].reps === 8, "the wrong numbers were saved");

    writeInField(weight_field, "70");
    await waitUntil(() => getSets()[0].weight === 70, "the change was not saved");
    writeInField(reps_field, "abc");
    await wait(20);
    check(getSets()[0].reps === 8, "a wrong text changed the set");
    // What React calls onBlur. blur() does nothing when the browser window is behind others.
    reps_field.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    await waitUntil(() => reps_field.value === "8", "the field does not show what is saved");

    find(".set_row .round").click();
    await waitUntil(() => getSets().length === 0, "it was not removed");
  },

  async "workout: wrong numbers are never saved"() {
    await openWorkout();
    const [weight_field, reps_field] = findAll(".set_row input");
    for (const [weight, reps] of [["", "8"], ["-5", "8"], ["1000", "8"], ["a", "8"], ["60", ""], ["60", "0"], ["60", "2,5"]]) {
      writeInField(weight_field, weight);
      writeInField(reps_field, reps);
      await wait(10);
      find(".set_row .round").click();
      await wait(10);
      check(getSets().length === 0, `saved ${weight} x ${reps}`);
      check(find(".set_row [role=alert]"), `no warning for ${weight} x ${reps}`);
      const wrong_count = findAll(".set_row [aria-invalid=true]").length;
      check(wrong_count === 1, `${wrong_count} red fields for ${weight} x ${reps}`);
    }
    writeInField(reps_field, "8");
    await waitUntil(() => !find(".set_row [role=alert]"), "the warning did not go away");
    find(".set_row .round").click();
    await waitUntil(() => getSets().length === 1, "the right numbers were not saved");
  },

  async "workout: after ✓ the fields show the saved numbers, 010 is 10"() {
    await openWorkout();
    const [weight_field, reps_field] = findAll(".set_row input");
    for (const [weight, reps] of [["060", "010"], ["0060", "0010"], ["60,0", "10"]]) {
      writeInField(weight_field, weight);
      writeInField(reps_field, reps);
      await wait(10);
      find(".set_row .round").click();
      await waitUntil(() => getSets().length === 1, `${weight} x ${reps} was not saved`);
      check(getSets()[0].weight === 60 && getSets()[0].reps === 10, "the wrong numbers were saved");
      const isTidy = () => weight_field.value === "60" && reps_field.value === "10";
      await waitUntil(isTidy, `the fields show ${weight_field.value} x ${reps_field.value}`);
      find(".set_row .round").click();
      await waitUntil(() => getSets().length === 0, "it was not removed");
    }

    // A wrong number stays in the field, to be corrected
    writeInField(reps_field, "00");
    await wait(10);
    find(".set_row .round").click();
    await waitUntil(() => find(".set_row [role=alert]"), "no warning for 00");
    check(reps_field.value === "00", "the wrong number was erased");
  },

  async "workout: the next set starts with the weight of the one before"() {
    await openWorkout();
    writeInField(find(".set_row input"), "40");
    await wait(10);
    find(".set_row .round").click();
    await waitUntil(() => findAll(".set_row input")[2].value === "40", "the second set has another weight");
  },

  async "workout: 101 fast taps on ✓ leave one set, 20 extra sets are saved"() {
    await openWorkout();
    for (let count = 0; count < 101; count++) {
      find(".set_row .round").click();
      await wait(0);
    }
    await waitUntil(() => getSets().length === 1, `${getSets().length} sets`);
    for (let count = 0; count < 20; count++) {
      find(".workout_exercise .link").click();
      await wait(0);
    }
    await waitUntil(() => findAll(".set_row .round").length === 23, "the extra sets did not appear");
    for (const done_button of findAll(".set_row .round:not(.active)")) {
      done_button.click();
      await wait(0);
    }
    await waitUntil(() => getSets().length === 23, "not all were saved");
    await screen_tests["layout: nothing is wider than the screen"]();
  },

  async "workout: each day of this week is saved, changed and removed in its date"() {
    await openWorkout();
    const today_day = getWeekDay(new Date());
    const plan_exercises = [0, 1, 2, 3, 4, 5, 6].map((day) => ({
      day,
      exerciseId: "Barbell_Squat",
      sets: 2,
      reps: 10,
    }));
    useAppData.setState({ plan_exercises });
    const getDays = () => findAll(".screen:nth-child(1) .day_picker button");
    const openDay = async (day) => {
      getDays()[day].click();
      await waitUntil(() => getDays()[day].className === "active", `day ${day} did not open`);
    };
    getDays().forEach((button, day) => {
      check(button.disabled === day > today_day, `day ${day} is wrong in this week`);
    });

    for (let day = 0; day <= today_day; day++) {
      const date = getOldDate(today_day - day);
      await openDay(day);
      check(getDays()[day].textContent.includes(Number(date.slice(-2))), `day ${day}: number`);
      const [year, month, number] = date.split("-");
      const date_text = find(".top_bar .subtitle").textContent;
      check(date_text === `${number}/${month}/${year}`, `day ${day}: it says ${date_text}`);
      check(!find(".set_row .active"), `day ${day}: it shows the sets of another day`);
      writeInField(find(".set_row input"), String(40 + day));
      await wait(20);
      find(".set_row .round").click();
      await waitUntil(() => getSets().length === day + 1, `day ${day} was not saved`);
      check(getSets()[day].date === date, `day ${day}: wrong date`);
      check(getSets()[day].weight === 40 + day, `day ${day}: wrong weight`);
    }

    // The first day again: changed, and then removed, without touching the other ones
    await openDay(0);
    const monday = getOldDate(today_day);
    const getMonday = () => getSets().find((item) => item.date === monday);
    writeInField(find(".set_row input"), "50");
    await waitUntil(() => getMonday().weight === 50, "the old set did not change");
    find(".set_row .round").click();
    await waitUntil(() => !getMonday(), "the old set was not removed");
    check(getSets().length === today_day, "it removed the one of another day");
    await openDay(today_day); // the other tests start on today
  },

  async "workout: what is not in the plan is in the same list, and counts"() {
    await openWorkout();
    const day = getWeekDay(new Date());
    useAppData.setState({
      plan_exercises: [{ day, exerciseId: "Leg_Press", sets: 3, reps: 10 }],
      workout_sets: [1, 2].map((set) => ({ ...makeSet("Pullups", 0, 0, 8), set })),
    });
    const getCards = () => findAll(".workout_exercise");
    await waitUntil(() => getCards().length === 2, "there are not 2");
    check(!find(".screen:nth-child(1) .screen_body > h2"), "there is a title in the middle");
    check(find(".top_bar .pill").textContent === "2/5", "the count at the top is wrong");
    check(getCards()[1].querySelector(".side_text").textContent === "2/2", "wrong count");

    // Without a plan, what was done is still there, and it does not say that it is empty
    useAppData.setState({ plan_exercises: [] });
    await waitUntil(() => getCards().length === 1, "what was done is not there");
    check(!find(".screen:nth-child(1) .secondary"), "it says that the day is empty");
  },

  async "workout: only one exercise is open, 60 fast taps, and what you typed stays"() {
    await openWorkout();
    const ids = ["Barbell_Squat", "Leg_Press", "Pullups"];
    const day = getWeekDay(new Date());
    useAppData.setState({
      plan_exercises: ids.map((id) => ({ day, exerciseId: id, sets: 2, reps: 10 })),
    });
    const getTitles = () => findAll(".workout_exercise summary");
    await waitUntil(() => getTitles().length === 3, "there are not 3");
    const getOpen = () => findAll(".workout_exercise").map((card) => (card.open ? 1 : 0)).join("");
    check(getOpen() === "100", `it starts with ${getOpen()}`);
    writeInField(find(".set_row input"), "33");
    for (let count = 0; count < 60; count++) {
      getTitles()[count % 3].click();
      await wait(0);
      await waitUntil(() => !getOpen().replace("1", "").includes("1"), "two are open");
    }
    check(find(".set_row input").value === "33", "what was typed is lost");
    getTitles()[0].click();
    await waitUntil(() => getOpen() === "100", `now open: ${getOpen()}`);
    for (const done_button of findAll(".workout_exercise:first-of-type .round")) {
      done_button.click();
      await wait(20);
    }
    check(getOpen() === "100", "it closed when it was finished");
    check(find(".top_bar .pill").textContent === "2/6", "the count at the top is wrong");
    check(isTabInView(0), "it left the workout");
  },

  async "workout: a day without exercises sends you to Plans"() {
    await openEmptyPlan();
    findAll(".tab_bar button")[0].click();
    await waitUntil(() => isTabInView(0), "the workout did not open");
    find(".screen:nth-child(1) button.secondary").click();
    await waitUntil(() => isTabInView(1), "the plans did not open");
  },

  async "plan: change places, and remove only after a yes"() {
    await openEmptyPlan();
    const ids = ["Barbell_Squat", "Leg_Press", "Pullups"];
    const makePlan = (id) => ({ day: 0, exerciseId: id, sets: 3, reps: 10 });
    useAppData.setState({ plan_exercises: ids.map(makePlan) });
    await waitUntil(() => findAll(".plan_exercise").length === 3, "there are not 3");
    const getOrder = () => useAppData.getState().plan_exercises.map((item) => item.exerciseId);
    const getArrows = () => findAll(".plan_actions button:not(.danger)");
    check(getArrows()[0].disabled && getArrows()[5].disabled, "the ends can still move");
    getArrows()[1].click(); // the first one down
    await waitUntil(() => getOrder().join() === "Leg_Press,Barbell_Squat,Pullups", "wrong order");
    await wait(20);
    getArrows()[4].click(); // the last one up
    await waitUntil(() => getOrder().join() === "Leg_Press,Pullups,Barbell_Squat", "wrong order");

    window.confirm = () => false;
    find(".plan_exercise button.danger").click();
    await wait(50);
    window.confirm = () => true;
    check(getOrder().length === 3, "it was removed after a no");
    await screen_tests["layout: nothing is wider than the screen"]();
  },

  async "seconds: Dead Hang in the plan, in the workout and in the progress"() {
    await openEmptyPlan();
    await clearSearch();
    writeInField(getSearchField(), "dead hang");
    await wait(50);
    find(".row .round").click();
    await waitUntil(() => find(".row .round.active"), "it was not chosen");
    getPlansButton().click();
    await waitUntil(() => find(".plan_exercise"), "it is not in the plan");
    const getSeconds = () => findAll(".stepper strong")[1].textContent;
    check(getSeconds() === "30", `it starts with ${getSeconds()} seconds`);
    findAll(".stepper button")[3].click();
    await waitUntil(() => getSeconds() === "35", "+ is not 5 seconds");

    const [item] = useAppData.getState().plan_exercises;
    useAppData.setState({ plan_exercises: [{ ...item, day: getWeekDay(new Date()) }] });
    findAll(".tab_bar button")[0].click();
    await waitUntil(() => isTabInView(0) && find(".set_row input"), "the workout did not open");
    check(findAll(".set_row input")[1].value === "35", "it does not suggest 35 seconds");
    find(".set_row .round").click();
    await waitUntil(() => getMetricMenu()?.value === "longest_time", "it does not show the time");
    check(getTiles(exercise_card)[0].endsWith("35 s"), "the record is not in seconds");
  },

  // Step 5
  async "progress: without workouts there is a message and no chart"() {
    await openProgress([]);
    check(findAll(".progress_card").length === 0, "there are charts without data");
  },

  async "progress: one workout has no line, the second one draws it"() {
    await openProgress([makeSet("Barbell_Squat", 0, 60, 10)]);
    await waitUntil(() => findAll(".progress_card").length === 2, "the screen is empty");
    check(findAll(".recharts-area").length === 0, "a line with only one point");
    await openProgress([makeSet("Barbell_Squat", 0, 60, 10), makeSet("Barbell_Squat", 7, 50, 10)]);
    await waitUntil(() => findAll(".recharts-area-dot").length === 2, "there are not 2 points");
    check(getTiles(exercise_card)[0].includes("60"), "the record is wrong");
    check(getTiles(exercise_card)[1].includes("+10"), "the change is wrong");
  },

  async "progress: a set done in Workout appears at once"() {
    await openWorkout();
    writeInField(find(".set_row input"), "87,5");
    await wait(10);
    find(".set_row .round").click();
    await waitUntil(() => getTiles(exercise_card)[0]?.includes("87"), "the new record is not there");
    check(getTiles(week_card)[0].endsWith("1") && getTiles(week_card)[1].endsWith("1"), "this week is wrong");
  },

  async "progress: an exercise without weight only shows its reps"() {
    await openProgress([makeSet("Pullups", 0, 0, 9), makeSet("Pullups", 3, 0, 7)]);
    await waitUntil(() => getMetricMenu()?.options.length === 1, "it shows weights");
    check(getMetricMenu().value === "reps", "it does not show the reps");
  },

  async "progress: 3 years, every exercise and metric, nothing too wide"() {
    const workout_sets = [];
    for (let day = 0; day < 1100; day += 2) {
      for (const exercise_id of ["Barbell_Squat", "Pullups", "Leg_Press"]) {
        const weight = exercise_id === "Pullups" ? 0 : 999 - day / 8;
        workout_sets.push(makeSet(exercise_id, day, weight, 999));
      }
    }
    await openProgress(workout_sets);
    await waitUntil(() => getMetricMenu(), "the screen is empty");
    for (const exercise_id of ["Pullups", "Leg_Press", "Barbell_Squat"]) {
      writeInField(getExerciseMenu(), exercise_id);
      await wait(100);
      for (const { value } of [...getMetricMenu().options]) {
        writeInField(getMetricMenu(), value);
        await wait(100);
        const line_path = find(".recharts-area-curve")?.getAttribute("d") ?? "";
        check(line_path.length > 1000 && !line_path.includes("NaN"), `${exercise_id} ${value}: no line`);
        await screen_tests["layout: nothing is wider than the screen"]();
      }
    }
    check(findAll(".history li").length === 10, "it does not start with 10 workouts");
    find(`${exercise_card} .link`).click();
    await waitUntil(() => findAll(".history li").length === 20, "it does not show more");
  },

  async "progress: all the weeks, 1 workout in each of 3 years"() {
    const week_count = 157;
    const workout_sets = [];
    for (let week = 0; week < week_count; week++) {
      workout_sets.push(makeSet("Barbell_Squat", week * 7, 60, 10));
    }
    await openProgress(workout_sets);
    await waitUntil(() => getWeeksMenu(), "the screen is empty");
    const countBars = () => findAll(".recharts-bar-rectangle path").length;
    writeInField(getWeeksMenu(), "last");
    await waitUntil(() => countBars() === 8, `${countBars()} bars, not 8`);
    writeInField(getWeeksMenu(), "all");
    await waitUntil(() => countBars() === week_count, `${countBars()} bars, not ${week_count}`);
    const countWeekRows = () => findAll(`${week_card} .history li`).length;
    check(countWeekRows() === 10, "it does not start with 10 weeks");
    while (find(`${week_card} .link`)) {
      find(`${week_card} .link`).click();
      await wait(20);
    }
    check(countWeekRows() === week_count, `${countWeekRows()} weeks in the list`);
    await screen_tests["layout: nothing is wider than the screen"]();
    writeInField(getWeeksMenu(), "last");
    await waitUntil(() => countBars() === 8 && countWeekRows() === 0, "it did not go back to 8");
  },

  // Step 6
  async "language: 20 changes, every screen in the same one, on the same tab"() {
    await openSettings();
    for (let count = 0; count < 20; count++) {
      const [language, tab_names] =
        count % 2 === 0 ? ["en", "WorkoutPlansProgressFriendsSettings"] : ["pt", "TreinoPlanosEvoluçãoAmigosDefinições"];
      writeInField(find(".settings_card select"), language);
      await waitUntil(() => find(".tab_bar").textContent === tab_names, `not in ${language}`);
      check(isTabInView(4), "it left the settings");
      const add_text = language === "en" ? "+ Add" : "+ Juntar";
      check(findAll(".screen")[1].textContent.includes(add_text), "the plans did not change");
      check(document.documentElement.lang.startsWith(language), "the page did not change");
      const version_text = `${language === "en" ? "Version" : "Versão"} ${app_version}`;
      check(find(".app_version").textContent === version_text, "the version is wrong");
    }
  },

  async "backup: a good file replaces the data, a wrong one does not"() {
    await openSettings();
    check(find(".settings_card input[type=file]").offsetHeight === 0, "the file field is visible");
    const good_set = makeSet("Barbell_Squat", 0, 77, 7);
    const state = { plan_exercises: [], own_exercises: [], workout_sets: [good_set], language: "pt" };
    chooseFile(JSON.stringify({ version: 2, state }));
    await waitUntil(() => getSets().length === 1 && getSets()[0].weight === 77, "it was not loaded");
    await waitUntil(() => find(".settings_card [role=status]"), "there is no message");
    for (const wrong_text of ["", "{}", "[1]", JSON.stringify({ version: 99, state })]) {
      chooseFile(wrong_text);
      await waitUntil(() => find(".settings_card [role=status]")?.textContent.includes("ficheiro"), "no warning");
      check(getSets().length === 1, "a wrong file changed the data");
    }
  },

  // Android
  async "back button: closes the form, then the list, 20 times, and nothing else"() {
    await openEmptyPlan();
    const open_watchers = []; // the browser closes the last one
    class FakeCloseWatcher {
      constructor() {
        open_watchers.push(this);
      }
      destroy() {
        open_watchers.splice(open_watchers.indexOf(this), 1);
      }
    }
    await replaceWhile(window, { CloseWatcher: FakeCloseWatcher }, async () => {
      for (let count = 0; count < 20; count++) {
        await openExerciseList();
        await waitUntil(() => open_watchers.length === 1, "the list does not wait for it");
        find(".create_exercise").click();
        await waitUntil(() => open_watchers.length === 2, "the form does not wait for it");
        open_watchers.at(-1).onclose();
        await waitUntil(() => getSearchField(), "it did not go back to the list");
        await waitUntil(() => open_watchers.length === 1, "the form is still waiting");
        open_watchers.at(-1).onclose();
        await waitUntil(() => !getSearchField(), "it did not go back to the plan");
        await waitUntil(() => open_watchers.length === 0, "the list is still waiting");
      }
    });
    check(useAppData.getState().own_exercises.length === 0, "it created an exercise");
  },

  async "backup: shared, or downloaded when the phone cannot share it"() {
    await openSettings();
    const export_button = find(".settings_card:has(input[type=file]) button.primary");
    let download_count = 0;
    const countDownload = () => (download_count += 1);
    const makeError = (name) => () => Promise.reject(new DOMException("test", name));
    const cases = [
      ["shared", () => true, () => Promise.resolve(), 0],
      ["closed by you", () => true, makeError("AbortError"), 0],
      ["not allowed", () => true, makeError("NotAllowedError"), 1],
      ["no share sheet", () => false, makeError("NotAllowedError"), 1],
    ];
    await replaceWhile(HTMLAnchorElement.prototype, { click: countDownload }, async () => {
      for (const [case_name, canShare, share, expected_count] of cases) {
        download_count = 0;
        await replaceWhile(navigator, { canShare, share }, async () => {
          export_button.click();
          await wait(100);
        });
        check(download_count === expected_count, `${case_name}: ${download_count} downloads`);
        check(!find(".settings_card [role=status]"), `${case_name}: it shows an error`);
      }
    });
  },

  // Logs
  async "logs: 100 fast taps and an error are in the file of today, and the button saves it"() {
    await openWorkout();
    const console_lines = [];
    const log = (text) => text.includes(" workout: ") && console_lines.push(text);
    await replaceWhile(console, { log }, async () => {
      for (let count = 0; count < 100; count++) {
        find(".set_row .round").click();
        await wait(5);
      }
      await writeLog("test: end of the taps"); // after this line, all the others are saved
    });
    check(console_lines.length === 100, `${console_lines.length} lines in the console`);
    window.dispatchEvent(new ErrorEvent("error", { error: new Error("test error") }));
    await openSettings();
    let shared_files = [];
    const canShare = () => true;
    const share = async ({ files }) => (shared_files = files);
    await replaceWhile(navigator, { canShare, share }, async () => {
      findAll(".settings_card button").at(-1).click();
      await waitUntil(() => shared_files.length > 0, "nothing was shared");
    });
    const today_file = shared_files.at(-1);
    check(today_file.name === `log-${getOldDate(0)}.txt`, `the file is ${today_file.name}`);
    const event_lines = (await today_file.text()).match(/^\d.* (workout|app: error).*$/gm);
    const last_lines = event_lines.slice(-101);
    const countLines = (name) => last_lines.filter((line) => line.includes(name)).length;
    check(countLines("workout: set saved") === 50, `${countLines("set saved")} sets saved`);
    check(countLines("workout: set removed") === 50, `${countLines("set removed")} removed`);
    check(last_lines.at(-1).includes("test error"), "the error is not there");
  },

  // Each place is read in the real file: that line must have the call to the one above
  async "logs: the places in the code are the right ones, from the tap to the log"() {
    const readLastEvent = async (name) => {
      await writeLog("test: read");
      const today_text = await (await readLogFiles()).at(-1).text();
      return today_text.split(/\n(?=\d)/).findLast((event) => event.includes(` ${name} `));
    };
    const checkPlaces = async (name, first_call, expected_functions) => {
      let expected_call = first_call;
      const places = [...(await readLastEvent(name)).matchAll(/at (\w+) \((.+):(\d+)\)/g)];
      const functions = places.map(([, function_name]) => function_name).join(" ");
      check(functions === expected_functions, `${name}: ${functions}`);
      for (const [, function_name, file, line] of places) {
        const file_text = (await import(/* @vite-ignore */ `/${file}?raw`)).default;
        const line_text = file_text.split("\n")[line - 1];
        check(line_text.includes(expected_call), `${file}:${line} is "${line_text}"`);
        expected_call = function_name;
      }
    };
    await openWorkout();
    const [weight_field] = findAll(".set_row input");
    const console_warn = console.warn;
    console.warn = () => {};
    writeInField(weight_field, "6o");
    await wait(20);
    find(".set_row .round").click();
    await checkPlaces("workout: set refused", "writeWarning(", "saveSet onDoneTap");
    console.warn = console_warn;
    writeInField(weight_field, "60");
    await wait(20);
    find(".set_row .round").click();
    const tap_functions = "changeData saveWorkoutSet saveSet onDoneTap";
    await checkPlaces("workout: set saved", "writeLog(", tap_functions);
    findAll(".tab_bar button")[1].click();
    await waitUntil(() => isTabInView(1), "the plans did not open");
  },

  async "logs: when they cannot be written, the app works and the button says so"() {
    await writeLog("test: before");
    const console_warn = console.warn;
    console.warn = () => {};
    const getDirectory = () => Promise.reject(new Error("no folder"));
    try {
      await replaceWhile(navigator.storage, { getDirectory }, async () => {
        await openWorkout();
        find(".set_row .round").click();
        await waitUntil(() => getSets().length === 1, "the set was not saved");
        await openSettings();
        findAll(".settings_card button").at(-1).click();
        await waitUntil(() => find(".settings_card [role=alert]"), "it does not say so");
      });
    } finally {
      console.warn = console_warn;
    }
    const files = await readLogFiles();
    check(files.length === 1, `${files.length} files`);
  },
};

// The last tab, with the app empty and in Portuguese
async function openSettings() {
  useAppData.setState({ plan_exercises: [], own_exercises: [], workout_sets: [], language: "pt" });
  findAll(".tab_bar button")[4].click();
  await waitUntil(() => isTabInView(4), "the settings did not open");
}

// The same as choosing a file in the menu of the phone
function chooseFile(file_text) {
  const files = new DataTransfer();
  files.items.add(new File([file_text], "copy.json"));
  const file_input = find(".settings_card input[type=file]");
  file_input.files = files.files;
  file_input.dispatchEvent(new Event("change", { bubbles: true }));
}

// Runs the test with some functions of the browser replaced, and puts them back
async function replaceWhile(target, new_functions, runTest) {
  const old_properties = Object.getOwnPropertyDescriptors(target);
  for (const [name, value] of Object.entries(new_functions)) {
    Object.defineProperty(target, name, { value, configurable: true, writable: true });
  }
  try {
    return await runTest();
  } finally {
    for (const name of Object.keys(new_functions)) {
      delete target[name];
      if (old_properties[name]) Object.defineProperty(target, name, old_properties[name]);
    }
  }
}

function getOldDate(days_ago) {
  const date = new Date();
  date.setDate(date.getDate() - days_ago);
  return getDateKey(date);
}

// The two cards of Progress, in any order
const exercise_card = ".progress_card:has(.title_menu)";
const week_card = ".progress_card:not(:has(.title_menu))";
const getExerciseMenu = () => find(`${exercise_card} select`);
const getMetricMenu = () => findAll(`${exercise_card} select`)[1];
const getWeeksMenu = () => find(`${week_card} select`);
const getTiles = (card) => findAll(`${card} .stat_tiles div`).map((tile) => tile.textContent);

function makeSet(exercise_id, days_ago, weight, reps) {
  return { date: getOldDate(days_ago), exerciseId: exercise_id, set: 1, weight, reps };
}

// The third tab, with these workouts
async function openProgress(workout_sets) {
  useAppData.setState({ plan_exercises: [], own_exercises: [], workout_sets });
  findAll(".tab_bar button")[2].click();
  await waitUntil(() => isTabInView(2), "the progress did not open");
}

// A plan with one exercise today, seen in the first tab
async function openWorkout() {
  await openEmptyPlan();
  const today = getWeekDay(new Date());
  useAppData.setState({
    plan_exercises: [{ day: today, exerciseId: "Barbell_Squat", sets: 3, reps: 10 }],
  });
  findAll(".tab_bar button")[0].click();
  await waitUntil(() => isTabInView(0) && find(".set_row input"), "the workout did not open");
}

const getSets = () => useAppData.getState().workout_sets;
