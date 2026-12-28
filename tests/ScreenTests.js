// ScreenTests.js: stress tests of the app on the screen: taps, swipes and typing,
// much faster than a person. Each step adds its tests to screen_tests.
//
// How to run: open the app (F5), press F12 and write in the Console:
//
//   (await import("/tests/ScreenTests.js")).runScreenTests()
//
// It is not part of the published app.

import { useAppData } from "../src/AppData.js";

const tab_count = 4;

// Your plan is put away while the tests run, and comes back at the end
export async function runScreenTests() {
  const your_data = useAppData.getState();
  const browser_confirm = window.confirm;
  window.confirm = () => true; // nobody is here to tap "OK"
  try {
    return await runEachTest();
  } finally {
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

// Waits until something is true, for 3 seconds at most
async function waitUntil(isTrue, message) {
  for (let count = 0; count < 60; count++) {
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
const getAreaMenu = () => find(".exercise_search select");
const countRows = () => findAll(".exercise_search ~ .list .row").length;

// Starts with an empty plan, on Monday, with the plan in view
async function openEmptyPlan() {
  find(".own_exercise button.secondary")?.click();
  await wait(50);
  find(".list_title button")?.click();
  await wait(50);
  useAppData.setState({ plan_exercises: [], own_exercises: [] });
  findAll(".day_picker button")[0].click();
  await wait(50);
}

async function openExerciseList() {
  if (getSearchField()) return;
  find(".screen button.primary").click();
  await waitUntil(getSearchField, "the exercise list did not open");
}

async function clearSearch() {
  await openExerciseList();
  writeInField(getSearchField(), "");
  writeInField(getAreaMenu(), "");
  await wait(100);
}

// The title, the lit button and the screen in view must be the same tab
function isTabInView(tab_index) {
  const screens_element = find(".screens");
  const tab_button = findAll(".tab_bar button")[tab_index];
  return (
    Math.abs(screens_element.scrollLeft - tab_index * screens_element.clientWidth) < 2 &&
    tab_button.classList.contains("active") &&
    findAll(".tab_bar .active").length === 1 &&
    find(".top_bar h1").textContent === tab_button.textContent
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
    for (const screen_element of findAll(".screen")) {
      check(screen_element.scrollWidth <= screen_element.clientWidth, "a screen is too wide");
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
    const screen_element = getSearchField().closest(".screen");
    screen_element.scrollTop = 3000;
    await wait(100);
    writeInField(getSearchField(), "press");
    await wait(100);
    check(screen_element.scrollTop === 0, "the list is not at the top");
  },

  async "search: Show more reaches the last exercise"() {
    await clearSearch();
    const total_count = Number(find(".exercise_search p").textContent.split(":")[1]);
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
    find(".list_title button").click();
    await waitUntil(() => findAll(".plan_exercise").length === 5, "Monday does not have 5");
    findAll(".day_picker button")[1].click();
    await waitUntil(() => findAll(".plan_exercise").length === 0, "Tuesday is not empty");
    findAll(".day_picker button")[0].click();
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
    find(".list_title button").click();
    await waitUntil(() => find(".plan_exercise"), "it is not in the plan");
    await screen_tests["layout: nothing is wider than the screen"]();
  },
};
