# TrevoGym: how the code connects

Version: step 3 (weekly plan and your own exercises). Update this file with every code change.

## Steps

| Step | What it adds | State |
| --- | --- | --- |
| 1 | Foundation: React, the four tabs, texts in two languages, light and dark mode | built |
| 2 | Exercise list: search by name or by part of the body | built |
| 3 | Plans: a weekly plan, with exercises picked from the list, and your own exercises | built |
| 4 | Workout: sets, reps and weights of today, from the plan | next |
| 5 | Progress: charts and stats | |
| 6 | Settings (language, backup), publish, install on the iPhone, open without internet | |
| 7 | Accounts and online data | |
| 8 | Friends: share plans, see the progress of each other | |

The exercises come from [free-exercise-db](https://github.com/yuhonas/free-exercise-db):
a file with 800+ exercises and the muscles each one works. The app searches in it with [MiniSearch](https://github.com/lucaong/minisearch). See "Exercises".

Not decided yet: which online service keeps the accounts and the shared data (step 7).

## What runs when the app opens

```
index.html
  └─ <script src="/src/Main.jsx">
       ├─ imports Styles.css
       ├─ sets the language of the page (<html lang>)
       └─ createRoot(#root).render(<App />)
            └─ App.jsx  (state: active_tab_index = 0, the first tab)
                 ├─ <TopBar>        name of the active tab
                 ├─ <SwipeScreens>  4 <section> side by side, one per tab
                 │    └─ <PlansScreen> in Plans, <EmptyScreen> in the others, for now
                 └─ <TabBar>        4 buttons, each with its <Icon>
```

## What it looks like

```
┌──────────────────────┐
│        Workout       │  TopBar        fixed
├──────────────────────┤
│                      │
│  screen of the tab   │  SwipeScreens  moves sideways
│                      │
├──────────────────────┤
│  o     o     o    o  │  TabBar        fixed
└──────────────────────┘
```

## Tabs

Everything about a tab is in one item of the `tabs` array, in `src/App.jsx`.
The three parts above are drawn from it, so they always match.

- Remove a tab: delete its item.
- Reorder: move its item. The app opens on the first one.
- Add a tab: add an item. Its name goes in both `.properties` files,
  and its drawing in `src/components/Icon.jsx`.

## Plans

```
<PlansScreen>   keeps chosen_day and is_adding
  is_adding = false                    is_adding = true
  ├─ <DayPicker>                       └─ <ExerciseList>
  └─ <PlanExerciseCard> per exercise        └─ <OwnExerciseForm>, while creating
       └─ <NumberStepper> x 2                   or changing an exercise of yours
          (sets, reps)
```

## Your data

Everything you create is in `src/AppData.js`, kept by
[Zustand](https://github.com/pmndrs/zustand). It does three things for us:

```
tap + in the sets
  PlanExerciseCard: changePlanExercise(1, "Barbell_Squat", { sets: 4 })
  AppData: makes the new data
    -> Zustand redraws the components that use it (useAppData)
    -> Zustand saves it in the browser: localStorage, key "trevogym-data"
```

| Data | What one looks like |
| --- | --- |
| `plan_exercises` | `{ day: 1, exerciseId: "Barbell_Squat", sets: 3, reps: 10 }` (0 = Sunday) |
| `own_exercises` | Same shape as the ones in `Exercises.json`, with `isOwn: true` |

`version` in `AppData.js` is for later: when the shape of the data changes, raise it
and add a `migrate` function, so the plans already saved keep working.

## Exercises

```
free-exercise-db (internet)
  └─ scripts/UpdateExercises.js     run by hand, only to get a newer list
       │    also adds the ones in scripts/ExtraExercises.js
       └─ src/data/Exercises.json   898 exercises, inside the app
            └─ src/ExerciseSearch.js    findExercises(search_text, chosen_area)
                 │    uses MiniSearch and src/data/ExerciseSynonyms.js
                 └─ <ExerciseList>      draws the result
                      ├─ <BodyPartSelect>
                      └─ <ExerciseRow>  one per exercise
```

The exercises you create are saved in `AppData.js`. `ExerciseSearch.js` puts them in
the search, and updates it every time they change:

```
saveOwnExercise(...) -> own_exercises changes
  -> useAppData.subscribe, in ExerciseSearch.js -> MiniSearch gets the new ones
```

Each exercise says which muscles it works the most (`primaryMuscles`) and which
ones help (`secondaryMuscles`). `body_parts`, in `ExerciseSearch.js`, says which
muscles each part of the body has.

To change how the search works (typing mistakes, order of the results), change the
MiniSearch settings in `ExerciseSearch.js`: `fuzzy`, `prefix`, `bm25`.

To add another name for an exercise ("pec deck" = "Butterfly"), add a line in
`src/data/ExerciseSynonyms.js`. The search then finds it by both names.

The names of the exercises are only in English, as in free-exercise-db. Muscles,
parts of the body and equipment are in both languages, in the `.properties` files.
The instructions and the images are not in the app.

## Flows

```
tap "Plans" in the tab bar
  TabBar: onClick -> onTabTap(1)
  App: slideToTab(1) -> screens_element.scrollTo(...) -> the screens move (below)

the screens move (swipe, or after a tap)
  SwipeScreens: onScroll -> onTabInView(the tab that fills most of the space)
  App: setActiveTabIndex(1) -> React draws App again (only if the tab changed)
    TabBar: the button of that tab gets the class "active" (main colour)
    TopBar: gets the new title, which fades in

type "sit ups" in the search field
  ExerciseList: onSearchChange -> setSearchText(...), showFirstExercises (back to the top)
    -> React draws ExerciseList again -> findExercises("sit ups", "")
         makeQuery: ("sit" AND "ups") OR "situps"
         MiniSearch: finds the names and synonyms, the best ones first

choose "Arms (all)" or "Biceps" in the menu
  BodyPartSelect: onChange -> onAreaChange("arms")  (or "biceps")
  ExerciseList: setChosenArea(...) -> findExercises(search_text, "arms")
    makeAreaFilter: only the exercises that work biceps, triceps or forearms
    MiniSearch: searches the name in those; without a name, shows them all,
      first the ones that work them the most

tap a day
  DayPicker: onDayTap(2) -> PlansScreen: setChosenDay(2) -> the exercises of that day

tap "Add exercise", then "+" in one
  PlansScreen: setIsAdding(true) -> <ExerciseList> takes the place of the plan
  ExerciseRow: onTap -> PlansScreen: onExerciseTap(id)
    -> addPlanExercise(day, id)  (or removePlanExercise, if it had a "✓")
  "Done": onClose -> setIsAdding(false) -> the plan again

tap "Create exercise"
  ExerciseList: setFormExercise({ name: what you typed }) -> <OwnExerciseForm>
  "Save": saveOwnExercise(...) -> onSave(id) -> it is also added to the day

type a name while a body part is chosen
  ExerciseList: hidden_count = found in the whole body - found in that part
    -> more than 0: the button "9 more in the whole body" appears
    -> tap: onAreaChange("") -> the filter is removed

tap "Show more"
  ExerciseList: setShownCount(shown_count + 50) -> 50 more rows

a text is shown
  getText("tab.plans") -> finds the key in Text_pt.properties -> "Planos"
```

## Tests

Every step adds its stress tests to these two files, and all of them run again,
so a new feature cannot break an old one without us noticing.

| File | What it tests | How to run |
| --- | --- | --- |
| `tests/LogicTests.js` | Texts, data and calculations | `npm.cmd test` in the terminal |
| `tests/ScreenTests.js` | Fast taps, swipes and typing in the open app | In the app, F12 > Console: `(await import("/tests/ScreenTests.js")).runScreenTests()` |

The screen tests put your plan away while they run and bring it back at the end.
The tests are not part of the published app.

## Files

| File | Role |
| --- | --- |
| `index.html` | Page with `<div id="root">`; loads `src/Main.jsx` |
| `package.json` | The packages the app uses and the `npm` commands |
| `package-lock.json` | Exact version of each package; npm writes it, never edit it |
| `vite.config.js` | Vite settings: React and the port, 5174 |
| `.vscode/launch.json` | VS Code Run button (F5): starts Vite, then opens the app in Edge |
| `tests/LogicTests.js`, `tests/ScreenTests.js` | Stress tests (see "Tests"); `AppFiles.js` opens the files of the app for the first one |
| `src/Main.jsx` | Starts React |
| `src/App.jsx` | The `tabs` array; keeps `active_tab_index` |
| `src/Styles.css` | Colours (light and dark) and layout |
| `src/TextProperties.js` | `getText(key, ...values)`; `current_language` chooses the language |
| `src/texts/Text_pt.properties`, `Text_en.properties` | All UI texts (same keys) |
| `scripts/UpdateExercises.js` | Makes `Exercises.json`; not part of the app |
| `scripts/ExtraExercises.js` | Exercises that free-exercise-db does not have; made to be edited by hand |
| `src/data/Exercises.json` | The exercises; made by the script, never edit it |
| `src/data/ExerciseSynonyms.js` | Other names for the exercises; made to be edited by hand |
| `src/ExerciseSearch.js` | `findExercises`, `body_parts` and the MiniSearch settings; only reads the list |
| `src/components/ExerciseList.jsx` | Search, filter and list; keeps `search_text`, `chosen_area`, `shown_count`, `form_exercise` |
| `src/components/BodyPartSelect.jsx` | Menu of parts of the body and muscles; the parent keeps the choice |
| `src/components/ExerciseRow.jsx` | One exercise: name, muscles and equipment |
| `src/AppData.js` | Your data: the only file that changes it; saved by Zustand |
| `src/TextFormat.js` | Values turned into text: names of days and muscles |
| `src/screens/PlansScreen.jsx` | "Plans": keeps `chosen_day` and `is_adding` |
| `src/components/DayPicker.jsx` | The 7 days; a dot in the ones with exercises |
| `src/components/PlanExerciseCard.jsx` | One exercise of a day, with sets and reps |
| `src/components/NumberStepper.jsx` | A number with - and +, from 1 to 99 |
| `src/components/OwnExerciseForm.jsx` | Creates, changes and deletes an exercise of yours |
| `src/components/TopBar.jsx` | Bar at the top, with the name of the active tab |
| `src/components/SwipeScreens.jsx` | Sideways scroll; calls `onTabInView` |
| `src/components/TabBar.jsx` | Bar at the bottom; calls `onTabTap` |
| `src/components/Icon.jsx` | The line drawings: `<Icon name="chart" />` |
| `src/components/EmptyScreen.jsx` | Card with a message; used by the tabs that are not built yet |

## Code rules

The same as in FinanceApp and TrevoFinance-React:

- Variables in `snake_case` with full names: `screens_element`, never `el`.
- Functions in `camelCase`: `slideToTab`.
- File names start with a capital and say what is inside: `TextProperties.js`.
- Texts shown in the app are only in the `.properties` files, read with `getText`.
  Every key goes in both languages.
- Comments and documents in English, and screens are called by their English name.
- Each kind of work has its own file: screens draw, other files do the math
  and save the data.
- Data is never changed in place: functions return a new copy.
- Before writing logic by hand, look for a public library that already does it.
  Less code of our own is easier to change later.
- Similar things are drawn from one array, instead of repeating the code.
