# TrevoGym: how the code connects

Version: step 6 (settings, install on the iPhone and on Android, open without internet).
Update this file with every code change.

## Steps

| Step | What it adds | State |
| --- | --- | --- |
| 1 | Foundation: React, the tabs, texts in two languages, light and dark mode | built |
| 2 | Exercise list: search by name or by part of the body | built |
| 3 | Plans: a weekly plan, with exercises picked from the list, and your own exercises | built |
| 4 | Workout: sets, reps and weights of today or of an older date, from the plan | built |
| 5 | Progress: charts and stats | built |
| 6 | Settings (language, backup), publish, install on the iPhone and on Android, open without internet | built |
| 7 | Accounts and online data | next |
| 8 | Friends: share plans, see the progress of each other | |

The exercises come from [free-exercise-db](https://github.com/yuhonas/free-exercise-db):
a file with 800+ exercises and the muscles each one works. The app searches in it with
[MiniSearch](https://github.com/lucaong/minisearch). See "Exercises".

Not decided yet: which online service keeps the accounts and the shared data (step 7).

## What runs when the app opens

```
index.html
  └─ <script src="/src/Main.jsx">
       ├─ imports Styles.css
       ├─ sets the language of the page (<html lang>)
       └─ createRoot(#root).render(<App />)
            └─ App.jsx  (state: active_tab_index = 0, the first tab)
                 ├─ <SwipeScreens>  5 <section> side by side, one per tab
                 │    └─ <WorkoutScreen>, <PlansScreen>, <ProgressScreen>,
                 │       <FriendsScreen> (only a message, for now), <SettingsScreen>
                 │         each one inside a <ScreenFrame>: its top bar, and what scrolls
                 └─ <TabBar>        5 buttons, each with its <Icon>
```

## What it looks like

```
┌──────────────────────┐
│ Monday          2/6  │  ScreenFrame   top bar: title, subtitle, action
│ 28/12/2026           │                moves sideways with its screen
├──────────────────────┤
│                      │
│  the screen scrolls  │  SwipeScreens  moves sideways
│                      │
├──────────────────────┤
│  o   o   o   o   o   │  TabBar        fixed
└──────────────────────┘
```

The colours are at the top of `src/Styles.css`: `--bar` is the top bar, and `--accent`
the main colour of everything else (lighter in dark mode).

A row that opens and closes is a `<FoldRow>`, in Plans and in Workout. It is a normal
`<details>` of HTML: with the same `name`, the browser keeps only one open.

## Tabs

Everything about a tab is in one item of the `tabs` array, in `src/App.jsx`.
The screens and the tab bar are drawn from it, so they always match.

- Remove a tab: delete its item.
- Reorder: move its item. The app opens on the first one.
- Add a tab: add an item. Its name goes in both `.properties` files,
  and its drawing in `src/components/Icon.jsx`.

Every screen gets `onTabOpen`, to send you to another tab: `onTabOpen("tab.plans")`.

## Plans

```
<PlansScreen>   keeps chosen_day and is_adding
  is_adding = false                    is_adding = true
  ├─ <DayPicker>                       └─ <ExerciseList>
  └─ <PlanExerciseRow> per exercise         └─ <OwnExerciseForm>, while creating
       a <FoldRow>: open, it shows              or changing an exercise of yours
       └─ <NumberStepper> x 2
          (sets, reps or seconds),
          "↑", "↓" and "Remove"
```

"↑" and "↓" change the order of the exercises of that day; the workout uses the same
order. "Remove" asks first, and never deletes workouts.

## Workout

```
<WorkoutScreen>            gets today's date from hooks/UseToday.js;
  │                        keeps chosen_date and plan_day
  ├─ <DateField>           in the top bar: today, or an older date
  ├─ <DayPicker>           the week of that date, with the numbers of the days;
  │                        the same component as in Plans
  ├─ "Plan: Monday"        which day of the plan
  └─ <WorkoutExerciseCard> per exercise of that day; "Last time" and "Add set".
       │                   A <FoldRow>: it starts open in the first one with sets to do
       └─ <SetRow> per set (weight, reps or seconds, "✓")
```

A set is saved with the chosen date. Another date also opens the plan of its day of the
week, but you can choose any day of the plan in the menu: a text then says in which date
it is saved. Days after today cannot be chosen.
What was done on that date and is not in that day of the plan is shown at the end
(`getOtherExercises`), so every set of an old date can be changed or taken out.

A set is only saved with 0 to 999 kg and 1 to 999 whole reps or seconds. With other
numbers, `SetRow` shows a red field and says what is accepted.

The numbers shown before you type come from `getSuggestedSet`, in `Calculations.js`:
the same set of the last time, or the set before it today, or the reps of the plan.

## Progress

```
<ProgressScreen>            gets workout_sets; without any, shows a message
  ├─ <ExerciseProgress>     keeps chosen_id and chosen_metric
  │    ├─ <StatTiles>       record, change since the first workout, workouts
  │    ├─ <ProgressChart type="line">   one point for each workout
  │    └─ <HistoryList>     the workouts of that exercise
  └─ <WeekProgress>         this week, and the last 8 weeks or all; keeps shows_all
       ├─ <StatTiles>
       ├─ <ProgressChart type="bar">    one bar for each week
       └─ <HistoryList>     the numbers of each week, only with all the weeks
```

Nothing new is saved: every number comes from `workout_sets`, calculated in
`Calculations.js` each time it is shown. [Recharts](https://recharts.github.io)
draws the charts, and only `ProgressChart.jsx` uses it.

What the chart of an exercise can show is in the `progress_metrics` array:

| Metric | 60 kg × 10 and 60 kg × 8 gives |
| --- | --- |
| `max_weight` | 60 kg, the heaviest set |
| `strength` | 80 kg, the most you could lift once (1RM), estimated: weight × (1 + reps / 30) |
| `volume` | 1080 kg, weight × reps of every set |
| `reps` | 18, all the reps; the only one for exercises without weight |
| `longest_time`, `total_time` | Only for exercises counted in seconds, in place of the last three |

`getMetrics` chooses the ones that make sense for an exercise. To add a metric, add an
item there and its text `progress.<name>` in both languages.

## Settings

```
<SettingsScreen>
  ├─ LanguageCard    changeLanguage("en") -> AppData.js
  └─ BackupCard      exportBackup / readBackupText (Backup.js), loadBackup (AppData.js)
```

The language is saved in `AppData.js`, and `getText` reads it from there. When it
changes, `SwipeScreens` starts every screen again (`key={language}`), so all the texts
are written again. The menu is made from the `languages` array, in `TextProperties.js`.

A backup is a file with everything in `AppData.js` but the language. Before it takes
the place of your data, [Valibot](https://valibot.dev) compares it with `backup_shape`,
in `Backup.js`: a wrong file is refused and your data does not change. When you add
something to the data, add it there too.

## Install and open without internet

```
npm run build
  vite-plugin-pwa (vite.config.js) also puts in dist/:
    manifest.webmanifest   name and icon of the installed app
    sw.js                  the service worker, with the list of the files to keep

the published app opens for the first time
  registerSW.js -> sw.js keeps a copy of every file in the device
from then on
  the app always opens from that copy, with or without internet
  with internet, it looks for a new version, keeps it, and shows it the next time
```

This only exists in the published app, not with F5. Your data is not part of that copy:
it stays in localStorage, and a new version does not touch it.

The icon is drawn in `public/icons/icon.svg`; the `.png` files are copies of it in the
sizes that the iPhone (180) and the manifest (192, 512) ask for. Keep the drawing in the
middle 80%, because Android may cut the icon in a circle.

## iPhone and Android

It is the same app and the same code. Only this is different:

| | iPhone (Safari) | Android (Chrome) |
| --- | --- | --- |
| Name and icon | `index.html` | the manifest, in `vite.config.js` |
| Installed app | also draws behind the clock (`100lvh`) | starts below the clock (`100dvh`) |
| Back button | there is none | closes the list or the form (`UseBackButton.js`) |
| Export the backup | share sheet | a download, if it cannot share the file |
| Safari or Chrome, and the installed app | each one has its data | the same data |

A new component that opens on top of a screen needs `useBackButton(onClose)`.

## Publish

```
push to main -> .github/workflows/deploy.yml
  npm ci -> npm test -> npm run build -> dist/ -> GitHub Pages
```

If a test fails, nothing is published. The steps to do once are in `README.md`.

## Your data

Everything you create is in `src/AppData.js`, kept by
[Zustand](https://github.com/pmndrs/zustand). It does three things for us:

```
tap + in the sets
  PlanExerciseRow: changePlanExercise(0, "Barbell_Squat", { sets: 4 })
  AppData: makes the new data
    -> Zustand redraws the components that use it (useAppData)
    -> Zustand saves it in the browser: localStorage, key "trevogym-data"
```

| Data | What one looks like |
| --- | --- |
| `plan_exercises` | `{ day: 0, exerciseId: "Barbell_Squat", sets: 3, reps: 10 }` (0 = Monday ... 6 = Sunday). Their order is the order on the screen |
| `own_exercises` | Same shape as the ones in `Exercises.json`, with `isOwn: true` (and `isDeleted: true` after you delete it: old workouts still need its name) |
| `language` | `"pt"` or `"en"` |
| `workout_sets` | `{ date: "2026-12-28", exerciseId: "Barbell_Squat", set: 1, weight: 62.5, reps: 10 }` (kg) |

In the exercises with `isTimed: true` (you hold the position: plank, dead hang), `reps`
has the seconds. So the plan, the workouts and the backup have only one shape.

`version` in `AppData.js`: when the shape of the data changes, raise it and change
`updateOldData`, so the plans already saved keep working. Version 2 made Monday the
day 0 (before, it was Sunday).

## Exercises

```
free-exercise-db (internet)
  └─ scripts/UpdateExercises.js     run by hand, only to get a newer list
       │    also adds the ones in scripts/ExtraExercises.js
       └─ src/data/Exercises.json   901 exercises, inside the app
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
ones help (`secondaryMuscles`). `isTimed: true` = counted in seconds; the script gives it
to the ones that free-exercise-db calls "static", and in yours you choose it in the form.
`body_parts`, in `ExerciseSearch.js`, says which
muscles each part of the body has.

To change how the search works (typing mistakes, order of the results), change the
MiniSearch settings in `ExerciseSearch.js`: `fuzzy`, `prefix`, `bm25`.

To add another name for an exercise ("pec deck" = "Butterfly"), add a line in
`src/data/ExerciseSynonyms.js`. If what you typed is the whole name of an exercise, or
one of its synonyms, that exercise comes first. The ones that only have the same words
come after. This is done by the field `whole_names`, in `makeQuery`.

The names of the exercises are only in English, as in free-exercise-db. Muscles,
parts of the body and equipment are in both languages, in the `.properties` files.
The instructions and the images are not in the app.

## Flows

```
tap "Plans" in the tab bar
  TabBar: onClick -> onTabTap("tab.plans")
  App: openTab("tab.plans") -> screens_element.scrollTo(...) -> the screens move (below)

the screens move (swipe, or after a tap)
  SwipeScreens: onScroll -> onTabInView(the tab that fills most of the space)
  App: setActiveTabIndex(1) -> React draws App again (only if the tab changed)
    TabBar: the button of that tab gets the class "active" (main colour)

type "sit ups" in the search field
  ExerciseList: onSearchChange -> setSearchText(...), showFirstExercises (back to the top)
    -> React draws ExerciseList again -> findExercises("sit ups", "")
         makeQuery: ("sit" AND "ups") OR "situps", and the whole name "situps" first
         MiniSearch: finds the names and synonyms, the best ones first

choose "Arms (all)" or "Biceps" in the menu
  BodyPartSelect: onChange -> onAreaChange("arms")  (or "biceps")
  ExerciseList: setChosenArea(...) -> findExercises(search_text, "arms")
    makeAreaFilter: only the exercises that work biceps, triceps or forearms
    MiniSearch: searches the name in those; without a name, shows them all,
      first the ones that work them the most

tap a day
  DayPicker: onDayTap(2) -> PlansScreen: setChosenDay(2) -> the exercises of that day

tap "+ Add", then "+" in one
  PlansScreen: setIsAdding(true) -> <ExerciseList> takes the place of the plan
  ExerciseRow: onTap -> PlansScreen: onExerciseTap(id)
    -> addPlanExercise(day, id, 10)  (30 if it is in seconds; removePlanExercise if it
       had a "✓")
  "Done": onClose -> setIsAdding(false) -> the plan again

tap "↓" in an exercise of the plan
  PlanExerciseRow: swapPlanExercises(this one, the next one) -> they change places

tap "Create exercise"
  ExerciseList: setFormExercise({ name: what you typed }) -> <OwnExerciseForm>
  "Save": saveOwnExercise(...) -> onSave(id) -> it is also added to the day

choose an old date in Workout
  DateField: onDateChange("2026-12-21")  (not called with a future or unfinished date)
  or DayPicker: onDayTap(0) -> onDateChange(the Monday of that week)
    -> WorkoutScreen: setChosenDate, setPlanDay(0) -> the plan and the sets of that date

tap an exercise in Workout or in Plans
  FoldRow: the browser opens it and closes the other one -> showRow keeps it in view

tap "✓" in a set
  SetRow: saveSet -> readNumber("62,5") = 62.5 -> wrong numbers stop here, with a warning
    -> saveWorkoutSet({ date, exerciseId, set, weight, reps })
  tap it again: removeWorkoutSet(date, exerciseId, set)

change the weight of a set that has a "✓"
  SetRow: onWeightChange -> saveSet, at each key; a wrong text is not saved,
    and when you leave the field it shows again what is saved

choose "Volume" in Progress
  ExerciseProgress: setChosenMetric("volume")
    -> getExerciseWorkouts(workout_sets, exercise_id) -> one value for each workout
    -> StatTiles and ProgressChart are drawn with the new values

choose "English" in Settings
  LanguageCard: changeLanguage("en") -> App gets the new language -> every text changes

tap "Load a copy"
  BackupCard: the file menu -> readBackupText(text) -> wrong? a warning, and stop
    -> confirm -> loadBackup(backup) -> saved -> opened again, updated if it is old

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
| `vite.config.js` | Vite settings: React, the port (5174) and the installable app |
| `.github/workflows/deploy.yml` | Tests, builds and publishes the app at every push to `main` |
| `public/icons/` | The app icon |
| `.vscode/launch.json` | VS Code Run button (F5): starts Vite, then opens the app in Firefox |
| `tests/LogicTests.js`, `tests/ScreenTests.js` | Stress tests (see "Tests"); `AppFiles.js` opens the files of the app for the first one |
| `src/Main.jsx` | Starts React |
| `src/App.jsx` | The `tabs` array; keeps `active_tab_index` |
| `src/Styles.css` | Colours (light and dark) and layout |
| `src/TextProperties.js` | `getText(key, ...values)`, in the language chosen in Settings; the `languages` array |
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
| `src/Backup.js` | Your data to a file and back; `backup_shape` says what a good file has |
| `src/TextFormat.js` | Values turned into text: names of days and muscles, dates, numbers; also reads the numbers you type |
| `src/Calculations.js` | Exercises of a day of the plan, sets of a date and of the last time, suggested set, weeks, `progress_metrics`; only reads the data |
| `src/hooks/UseBackButton.js` | The back button of Android closes what is open |
| `src/hooks/UseToday.js` | Today's date; checks it again when you come back to the app |
| `src/screens/WorkoutScreen.jsx` | "Workout": keeps `chosen_date` and `plan_day` |
| `src/components/DateField.jsx` | A date up to today, with the calendar of the phone |
| `src/components/WorkoutExerciseCard.jsx` | One exercise of the workout, with its sets |
| `src/components/SetRow.jsx` | One set: weight, reps (or seconds) and "✓"; warns about wrong numbers |
| `src/screens/ProgressScreen.jsx` | "Progress": this week, and one exercise |
| `src/components/WeekProgress.jsx` | Numbers of this week, and of the last weeks or all of them |
| `src/components/ExerciseProgress.jsx` | One exercise: menus, numbers, chart and old workouts |
| `src/components/ProgressChart.jsx` | A line or bar chart over time; the only file that uses Recharts |
| `src/components/HistoryList.jsx` | Dates and their texts, the newest first; keeps `shown_count` |
| `src/components/StatTiles.jsx` | Numbers side by side, with their names |
| `src/screens/FriendsScreen.jsx` | "Friends": only a message, until step 8 |
| `src/screens/SettingsScreen.jsx` | "Settings": language and backup |
| `src/screens/PlansScreen.jsx` | "Plans": keeps `chosen_day` and `is_adding` |
| `src/components/DayPicker.jsx` | The 7 days, with or without dates; a dot in the ones with exercises |
| `src/components/PlanExerciseRow.jsx` | One exercise of a day: sets, reps (or seconds), order and "Remove" |
| `src/components/NumberStepper.jsx` | A number with - and +, from 1 to `highest` |
| `src/components/OwnExerciseForm.jsx` | Creates, changes and deletes an exercise of yours |
| `src/components/ScreenFrame.jsx` | What every screen has: the top bar (title, subtitle, action) and the part that scrolls |
| `src/components/FoldRow.jsx` | A row that opens with a tap and closes the one that was open |
| `src/components/SwipeScreens.jsx` | Sideways scroll; calls `onTabInView` |
| `src/components/TabBar.jsx` | Bar at the bottom; calls `onTabTap` |
| `src/components/Icon.jsx` | The line drawings: `<Icon name="chart" />` |

## Code rules

The same as in FinanceApp and TrevoFinance-React:

- Variables in `snake_case` with full names: `screens_element`, never `el`.
- Functions in `camelCase`: `openTab`. The components of React start with a capital.
- The names of the fields inside the saved data are in `camelCase`: `exerciseId`,
  `isOwn`. This is how they are in the files, as in TrevoFinance-React.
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
