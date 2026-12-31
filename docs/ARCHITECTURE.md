# TrevoGym: how the code connects

Built until step 8.3 (share plans).
Update this file with every code change.

## Steps

| Step | What it adds | State |
| --- | --- | --- |
| 1 | Foundation: React, the tabs, texts in two languages, light and dark mode | built |
| 2 | Exercise list: search by name or by part of the body | built |
| 3 | Plans: a weekly plan, with exercises picked from the list, and your own exercises | built |
| 4 | Workout: sets, reps and weights of today or of an older day of this week, from the plan | built |
| 5 | Progress: charts and stats | built |
| 6 | Settings (language), logs, publish, install on the iPhone and on Android, open without internet | built |
| 7 | Accounts and online data | built |
| 8.1 | Friends: requests, accept, refuse, remove | built |
| 8.2 | See the progress of a friend | built |
| 8.3 | Share plans: see the one of a friend, and copy a day or the week | built |

The exercises are in the database, and the app also comes with a first list of them, to
work without internet. They came from
[free-exercise-db](https://github.com/yuhonas/free-exercise-db) (public domain), but nothing
is downloaded from there. The app searches in them with
[MiniSearch](https://github.com/lucaong/minisearch). See "Exercises".

The accounts and the online data are in [Supabase](https://supabase.com), a PostgreSQL
database that you can query with SQL. See "Account" and "Database".

## What runs when the app opens

```
index.html
  └─ <script src="/src/Main.jsx">
       ├─ imports Styles.css
       ├─ startLog(), startAccount(), startExercises()
       ├─ sets the language of the page (<html lang>)
       └─ createRoot(#root).render(<ErrorScreen><App /></ErrorScreen>)
            └─ App.jsx  (state: active_tab_index = 0, the first tab)
                 ├─ <SwipeScreens>  5 <section> side by side, one per tab
                 │    └─ <WorkoutScreen>, <PlansScreen>, <ProgressScreen>,
                 │       <FriendsScreen>, <SettingsScreen>
                 │         each one inside an <ErrorScreen>, which only appears if it fails,
                 │         and with a <ScreenFrame>: its top bar, and what scrolls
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

Every screen gets `onTabOpen`, to send you to another tab: `onTabOpen("tab.plans")`, and
`is_in_view`, which is true in the one you are seeing.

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
  │                        keeps chosen_date
  ├─ <DayPicker>           this week, with the numbers of the days;
  │                        the same component as in Plans
  └─ <WorkoutExerciseCard> per exercise of that date; "Last time" and "Add set".
       │                   A <FoldRow>: it starts open in the first one with sets to do
       └─ <SetRow> per set (weight, reps or seconds, "✓")
```

A set is saved with the chosen date. You can go back to the older days of this week, to
correct something; days after today cannot be chosen. The plan is only seen in Plans.
The list has the plan of that day of the week and then everything else that was done on
that date (`getDateExercises`), so every set of these days can be changed or taken out.

A set is only saved with 0 to 999 kg and 1 to 999 whole reps or seconds. With other
numbers, `SetRow` shows a red field and says what is accepted.

The numbers shown before you type come from `getSuggestedSet`, in `Calculations.js`:
the same set of the last time, or the set before it today, or the reps of the plan.

## Progress

```
<ProgressScreen>            gets workout_sets; without any, shows a message
  ├─ <WeekProgress>         this week, and the last 8 weeks or all; keeps shows_all
  │    ├─ <StatTiles>
  │    ├─ <ProgressChart type="bar">    one bar for each week
  │    └─ <HistoryList>     the numbers of each week, only with all the weeks
  └─ <ExerciseProgress>     keeps chosen_id and chosen_metric
       ├─ <StatTiles>       record, change since the first workout, workouts
       ├─ <ProgressChart type="line">   one point for each workout
       └─ <HistoryList>     the workouts of that exercise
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
  ├─ AccountCard     sign in, create, sign out, delete (Account.js)
  ├─ LanguageCard    changeLanguage("en") -> AppData.js
  └─ "Version 1.0"   app_version (Version.js), the only place with this number
```

The language is saved in `AppData.js`, and `getText` reads it from there. When it
changes, `SwipeScreens` starts every screen again (`key={language}`), so all the texts
are written again. The menu is made from the `languages` array, in `TextProperties.js`.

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
| Safari or Chrome, and the installed app | each one has its data | the same data |

A new component that opens on top of a screen needs `useBackButton(onClose)`.

## Publish

```
push to main -> .github/workflows/deploy.yml
  npm ci -> npm test -> npm run build -> dist/ -> GitHub Pages
```

If a test fails, nothing is published. The steps are in `README.md`: raise
`app_version`, in `src/Version.js`, every time. It is not the `version` of `AppData.js`,
which only changes with the shape of the data.

## Your data

Everything you create is in `src/data/AppData.js`, kept by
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
| `account` | `{ id, email }`, or `null` when you are signed out. Never the password |
| `unsent_changes` | `{ "workout_sets 2026-12-28 Barbell_Squat 1": { table, item } }`: what your account does not have yet |
| `closed_account_id` | The account that closed by itself, and that this data is still of; `null` = none |
| `workout_sets` | `{ date: "2026-12-28", exerciseId: "Barbell_Squat", set: 1, weight: 62.5, reps: 10 }` (kg) |

In the exercises with `isTimed: true` (you hold the position: plank, dead hang), `reps`
has the seconds. So the plan and the workouts have only one shape.

`version` in `AppData.js`: when the shape of the data changes, raise it and change
`updateOldData`, so the plans already saved keep working. Version 2 made Monday the
day 0 (before, it was Sunday). Version 3 closed the accounts that were in Firebase.

## Account

The account is optional. Without it, everything stays only in the phone. With it, the phone
still has everything, and the database has a copy:

```
a tap on "✓"
  AppData.js: changeData
    -> workout_sets, in the phone, at once
    -> unsent_changes: the same set, waiting to be sent    (getChanges, DataChanges.js)
  OnlineData.js: sendChanges
    -> save_my_data(changes), in the database              (database/Functions.sql)
    -> confirmSent: it leaves unsent_changes
    -> "changed", to your other devices                    (Supabase Realtime)
         OnlineData.js: receiveData -> get_my_data()
           -> loadOnlineData (AppData.js) -> the screens
```

The same, step by step and with the data that goes each way, is in
[DatabaseFlow.html](DatabaseFlow.html): open it in the browser.

| File | What it does |
| --- | --- |
| `src/online/Account.js` | Create, sign in, sign out, new password, delete |
| `src/online/OnlineData.js` | Sends, receives, and tells the other devices |
| `src/online/SupabaseProject.js` | The connection to your Supabase project |
| `src/data/DataChanges.js` | What is different between two versions of the data. No internet here |

What happens:

- **Sign in:** the data comes from the account. What you made in the phone without an
  account goes to it. If both have the same set, or a plan for the same day, the one of
  the account stays.
- **Two accounts are never mixed:** what is of one account leaves the phone when another one
  opens, and nothing is sent or received if the session is of another account
  (`checkSession`).
- **Without internet, or with the project paused:** the changes stay in `unsent_changes`,
  also with the app closed. Settings says how many. They go when the internet comes back,
  when you open the app, or with the next change. If the app was without internet for more
  than one hour, the session has to be renewed first: it can take a minute.
- **What comes from the account** takes the place of what is in the phone, with
  `unsent_changes` on top. So nothing you did is lost, and what you removed in another
  device goes away here too.
- **The same set changed in two phones:** the last one to be sent stays. A day of the plan
  counts as one thing.
- **Sign out:** the data leaves the phone, so it only works after everything was sent.
- **The account closes by itself** (the password changed in another device, for example):
  the data stays in the phone, with `closed_account_id`. Sign in to the same account, and
  what was not sent goes. With another account, it leaves the phone.
- **Delete the account:** the data leaves the database and the app. Your other
  devices do the same when they next ask for the data.
- **Forgotten password:** the link of the email opens the app with `#type=recovery` in the
  address, and `AccountCard` shows only the form for the new one.

**The address and the key** of the project are not in the code. On your PC they are in
`.env.local`, which git ignores (`.env.example` shows how to make it). On GitHub they are
secrets, which `deploy.yml` gives to the build. Whoever opens the published app can still
see them, because the browser needs them: what protects the data are the rules of the
database.

## Database

```
auth.users                 made by Supabase: email and password (encoded)
   │ 1:1
users                      id, email, created_at, username
   │
   ├──< friendships        from_id, to_id (both are users), is_accepted, created_at
   │
   ├──< exercises          id, owner_id, code, name, equipment, primary_muscles,
   │       ▲  ▲            secondary_muscles, is_timed, is_deleted
   │       │  │
   ├──< plan_exercises     user_id, day, position, exercise_id, sets, reps
   │          │
   └──< workout_sets       user_id, date, exercise_id, set_number, weight, reps

──<  one person has many          ▲  exercise_id: which exercise it is
```

| File, in `database/` | What it has | When to run it, in the SQL Editor |
| --- | --- | --- |
| `Tables.sql` | The tables, and who can see each line | Once |
| `Functions.sql` | What the app asks for: `get_exercises`, `get_my_data`, `get_data_of`, `save_my_data`, `delete_my_account` | Once, and when it changes |
| `Exercises.sql` | The first exercises of the app | Once |
| `Friends.sql` | The table of friends and what the app asks about them | Once, and when it changes |
| `Queries.sql` | Examples of queries, and how to add or change an exercise of the app | When you want |

- **`exercises`** has the ones of the app (`owner_id` is null) and the ones that each person
  created. `code` is the id that the app uses (`Barbell_Squat`); `id` is only a number, to
  link the tables. Two people can have the same `code`, but never the same `id`.
- **No repeated lines:** the primary key of `workout_sets` is person + date + exercise +
  number of the set, and the one of `plan_exercises` is person + day + exercise.
- **Rules (RLS):** the database adds "and it is yours" to everything the app asks. Even
  with the key and another app, nobody sees or changes the lines of another person.
- **Functions:** the app does not write in the tables one by one. `save_my_data` saves all
  the changes or none, and `get_my_data` gives everything in one answer.

The phone also has a copy of the exercises of the app, because the search has to work
without internet and without an account. See "Exercises".

When you add something to the data, add it to `Tables.sql`, to `get_data_of`, to
`save_my_data` and to `DataChanges.js`.

`.github/workflows/keep-awake.yml` reads one exercise three times a day, because Supabase
pauses a free project after a week almost without use.

### Copies of the database

The free plan of Supabase has no copies, so `.github/workflows/backup.yml` makes one a day:

```
pg_dump reads auth.users, auth.identities (the accounts) and all of public
  -> backup.sql: takes out everything, and puts the lines of the copy
  -> gpg locks it with BACKUP_PASSWORD -> backup.sql.gpg, 7 days in the Actions tab
```

Running it in the SQL Editor puts the database back as it was at that time: what was deleted
or changed after it comes back, and what is newer is lost. The tables, the rules and the
functions are not in it, because they are in `database/`. To turn it on and to use a copy,
see the README.

## Friends

You need an account and internet. The friends are not saved in the phone.

```
Ana writes the username of Bruno, which he chose in his "Friends" tab
  FriendsScreen -> addFriend (Friends.js) -> add_friend (database/Friends.sql)
    -> friendships: from_id = Ana, to_id = Bruno, is_accepted = false
Bruno opens the "Friends" tab
  is_in_view -> updateFriends -> get_friends -> "Requests: Ana"
Bruno accepts
  acceptFriend -> accept_friend -> is_accepted = true
    -> Ana sees it the next time she opens "Friends"
Ana taps the name of Bruno
  Friends: open_id = Bruno -> FriendProgress, in place of the list
    -> getFriendData -> get_friend_data -> are they friends? -> get_data_of(Bruno)
    -> getWeeks (the chart) and getHighlights (the 3 exercises that went up the most)
Ana taps "See the plan", and then "Copy Monday to my plan"
  FriendPlan: getDayExercises(friend_plan, day, friend_exercises)
    -> copyPlanDays (AppData.js) -> her plan, and the exercises that Bruno created
    -> unsent_changes, like any other change -> her account
```

- There is only one line for each two people. If both send a request, they are friends.
- Only the one who received the request can accept it. Removing works for both sides.
- Nobody can read `friendships` directly: the functions only touch the lines of who asks.
- **Username:** each person chooses one in the "Friends" tab, and can change it. Without one
  you cannot send requests, and nobody can find you. "Trevo" and "trevo" are the same name.
  The rules (3 to 20 letters, numbers, `_` or `.`, and only one person with each) are in the
  table, so the database says if a name is `taken` or `invalid`.
- Your friends see your username, your workouts, your plan and the exercises you created.
  Never your email.
- **The progress of a friend** is only to see, and it is asked again every time you open it.
  It never goes to `AppData.js` or to the phone, so it cannot mix with yours. If you stop
  being friends while it is open, it closes. It also closes when you go to another tab.
- **Exercises that a friend created** are not in your app. So they go along with the
  workouts, as `friend_exercises`, and `getExercise` looks there first.
- **Copying a plan** takes the place of what you had in those days, so it asks first. It is a
  copy: what the friend changes later does not change yours. The exercises that the friend
  created become yours, with the same id, so copying again does not repeat them.
- The email is not confirmed by Supabase ("Confirm email" is off), so somebody can create an
  account with the email of another person. Accept only who you know.

## When a screen fails

An error while React draws a screen would leave the whole app blank. `ErrorScreen.jsx` is
around each screen and around the app: it writes the error in the logs and shows "Start
again", which opens the app again, and "Send the logs". The data is already saved in the phone. The errors of a
tap do not need it: the screen stays, and they go to the logs (`startLog`).

## Logs

`src/logs/Log.js` writes what happens in the app to files, one for each day. Below each event
are the places in the code, from where it was written back to the tap that started it:

```
logs/                     only the last 7 days: today and the 6 before
  log-2026-12-27.txt
  log-2026-12-28.txt

22:58:02 INFO  workout: set saved {"date":"2026-12-28","exerciseId":"Leg_Press", ...}
    at changeData (src/data/AppData.js:69)
    at saveWorkoutSet (src/data/AppData.js:181)
    at saveSet (src/components/SetRow.jsx:49)
    at onDoneTap (src/components/SetRow.jsx:71)
```

**To find a problem:** look for `ERROR`. The first `at` is the line that failed, and the
events above it are what was done before. In the terminal of VS Code, Ctrl + click on a
place opens that line. In a file that came from a phone, look at the version in the last
`app: opened`: the numbers of the lines are the ones of that version.

| Level | Function | Events |
| --- | --- | --- |
| `INFO` | `writeLog` | Every change of the data (`changeData`, in `AppData.js`); app opened, left and opened again; the tab where you stopped |
| `WARN` | `writeWarning` | What the app refused: a wrong number in a set; logs that could not be sent |
| `ERROR` | `writeError` | Every error that no other part of the code takes care of (`startLog`); data that could not be read |

To add an event, call `writeLog("area: what happened", { details })`; the places are added
alone. A new function that changes the data only needs to use `changeData`.

```
something happens
  writeLog("workout: set saved", { ... })
    -> new Error() keeps where the code is now, and the event waits for its turn
    -> getCodePlaces (CodePlace.js): the stack of that error + the source maps -> file and line
    -> saveWaitingEvents adds the text at the end of the file of its day
    -> is the file new? deleteOldFiles takes out the ones before the last 7 days
```

A **source map** is a file that Vite makes, and says where each part of the code came from.
Without it, the published app only knows places like `index-BIkb2OxC.js:1:48211`. For this,
`build` in `vite.config.js` makes the source maps, keeps the names of the functions, and
puts the libraries in another file. The map of your code is kept in the phone, so it also
works without internet.

The folder is private: the browser keeps it for this app only
([origin private file system](https://developer.mozilla.org/docs/Web/API/File_System_API/Origin_private_file_system)),
and no other app opens it, not even Files on the iPhone. The way out is "Send the logs", in
the screen of an error. Nothing is sent without that tap:

```
tap "Send the logs"
  ErrorScreen -> sendLogs (LogEmail.js): a copy of each file
    -> send-logs, in Supabase (database/SendLogs.js)
         -> are they logs? allow_log_email (Logs.sql): at most 20 a day, from everybody
         -> the Gmail account of the app, with one file for each day
```

The app is public, so the address and the password are not in it: they are secrets of
Supabase, and only `send-logs` reads them.

With F5, the same text is also in the **Terminal** of VS Code, as it happens: `Log.js`
writes it in the console of the browser, and Vite sends that console there
(`forwardConsole`, in `vite.config.js`). Vite also shows the code around each error. The
published app writes only to the files.

The iPhone needs iOS 26 or newer; without it, the app works the same, only without logs.

## Exercises

```
table "exercises" (database)
  └─ get_exercises(known_version)      gives the list, or nothing if it is the same
       └─ src/online/OnlineExercises.js    asks when the app opens, when you come back to
            │                              it, and when the internet is back
            └─ src/data/AppExercises.js    keeps the list in the phone; before the first
                 │                         answer, it is src/data/Exercises.json
                 └─ src/data/ExerciseSearch.js    findExercises(search_text, chosen_area)
                      │    uses MiniSearch and src/data/ExerciseSynonyms.js
                      └─ <ExerciseList>      draws the result
                           ├─ <BodyPartSelect>
                           └─ <ExerciseRow>  one per exercise
```

**To add or change an exercise for everyone**, use the examples at the end of
`database/Queries.sql`. The phones get it the next time the app is opened with internet,
with or without an account, and the app does not have to be published again. Never change
`code`, and never delete one: old workouts need it (`is_deleted` takes it out of the search).

`Exercises.json` does not have to follow the database: it is only what a phone shows until
the first answer. A new type of equipment or muscle does need a new version of the app,
because its name in both languages is in the `.properties` files.

The exercises you create are saved in `AppData.js`. `ExerciseSearch.js` puts them in
the search, and updates it every time they change:

```
saveOwnExercise(...) -> own_exercises changes
  -> useAppData.subscribe, in ExerciseSearch.js -> MiniSearch gets the new ones
```

Each exercise says which muscles it works the most (`primaryMuscles`) and which
ones help (`secondaryMuscles`). `isTimed: true` = counted in seconds; in the ones you create, you choose it in the form.
`body_parts`, in `ExerciseSearch.js`, says which
muscles each part of the body has.

To change how the search works (typing mistakes, order of the results), change the
MiniSearch settings in `ExerciseSearch.js`: `fuzzy`, `prefix`, `bm25`.

To add another name for an exercise ("pec deck" = "Butterfly"), add a line in
`src/data/ExerciseSynonyms.js`. If what you typed is the whole name of an exercise, or
one of its synonyms, that exercise comes first. The ones that only have the same words
come after. This is done by the field `whole_names`, in `makeQuery`.

The names of the exercises are only in English. Muscles,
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

choose an older day in Workout
  DayPicker: onDayTap(0) -> WorkoutScreen: setChosenDate(the Monday of this week)
    -> getDateExercises -> the plan and the sets of that date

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

The screen tests put your plan away while they run and bring it back at the end. Their
logs go to another folder, which is deleted.
They erase the data, so they refuse to run while you are signed in to an account.
The tests are not part of the published app.

## Files

```
src/
  Main.jsx, App.jsx, Styles.css, Version.js   the start of the app, and its version
  screens/      one file per tab
  components/   the parts that the screens are made of
  hooks/        what several components need to know from the phone (today, back button)
  data/         your data, the exercise list, and what is calculated from them
  online/       the account, and the connection to Supabase
  logs/         what happens in the app, written to files
  texts/        the texts in both languages, and values turned into text
```

A new file goes in the folder of its subject. Only what starts the app stays in `src/`.

| File | Role |
| --- | --- |
| `index.html` | Page with `<div id="root">`; loads `src/Main.jsx` |
| `package.json` | The packages the app uses and the `npm` commands |
| `package-lock.json` | Exact version of each package; npm writes it, never edit it |
| `vite.config.js` | Vite settings: React, the port (5174), the installable app and the source maps |
| `.github/workflows/deploy.yml` | Tests, builds and publishes the app at every push to `main` |
| `.github/workflows/backup.yml` | Saves a locked copy of the database every day |
| `.github/workflows/keep-awake.yml` | Reads the database three times a day, so Supabase does not pause it |
| `docs/DatabaseFlow.html` | How the app and the database talk, step by step |
| `database/` | The tables, rules and functions of the database (see "Database") |
| `.env.example` | How to connect the app to your Supabase project (`.env.local`) |
| `public/icons/` | The app icon |
| `.vscode/launch.json` | VS Code Run button (F5): starts Vite, then opens the app in a Firefox connected to VS Code, for the breakpoints |
| `.vscode/extensions.json` | The VS Code extension that F5 needs |
| `tests/LogicTests.js`, `tests/ScreenTests.js` | Stress tests (see "Tests"); `AppFiles.js` opens the files of the app for the first one |
| `src/Main.jsx` | Starts the logs, the account and React |
| `src/Version.js` | `app_version`, shown in "Settings"; raise it when you publish |
| `src/App.jsx` | The `tabs` array; keeps `active_tab_index` |
| `src/Styles.css` | Colours (light and dark) and layout |
| `src/texts/TextProperties.js` | `getText(key, ...values)`, in the language chosen in Settings; the `languages` array |
| `src/texts/Text_pt.properties`, `Text_en.properties` | All UI texts (same keys) |
| `src/data/Exercises.json` | The first list of exercises, for a phone that did not get the one of the database yet |
| `src/data/AppExercises.js` | The exercises of the app, kept in the phone |
| `src/online/OnlineExercises.js` | Gets that list from the database when it changes |
| `src/data/ExerciseSynonyms.js` | Other names for the exercises; made to be edited by hand |
| `src/data/ExerciseSearch.js` | `findExercises`, `body_parts` and the MiniSearch settings; only reads the list |
| `src/components/ErrorScreen.jsx` | In place of a screen that gave an error: a message and "Start again" |
| `src/components/ExerciseList.jsx` | Search, filter and list; keeps `search_text`, `chosen_area`, `shown_count`, `form_exercise` |
| `src/components/BodyPartSelect.jsx` | Menu of parts of the body and muscles; the parent keeps the choice |
| `src/components/ExerciseRow.jsx` | One exercise: name, muscles and equipment |
| `src/data/AppData.js` | Your data: the only file that changes it; saved by Zustand |
| `src/online/Account.js`, `src/online/OnlineData.js`, `src/online/SupabaseProject.js`, `src/data/DataChanges.js` | The account and the online data (see "Account") |
| `src/components/AccountCard.jsx` | The "Account" part of Settings |
| `src/logs/Log.js` | `writeLog`, `writeWarning` and `writeError`: what happens in the app, in one file per day; keeps 7 days |
| `src/logs/CodePlace.js` | `getCodePlaces`: from an error to the files and lines of your code; used by the logs |
| `src/online/LogEmail.js` | `sendLogs`: the logs to the Gmail account of the app, when a screen fails |
| `src/texts/TextFormat.js` | Values turned into text: names of days and muscles, dates, numbers; also reads the numbers you type |
| `src/data/Calculations.js` | Exercises of a day of the plan, sets of a date and of the last time, suggested set, weeks, `progress_metrics`; only reads the data |
| `src/hooks/UseBackButton.js` | The back button of Android closes what is open |
| `src/hooks/UseDatabaseAction.js` | Runs something in the database, and says what to show meanwhile and after it |
| `src/hooks/UseToday.js` | Today's date; checks it again when you come back to the app |
| `src/screens/WorkoutScreen.jsx` | "Workout": keeps `chosen_date` |
| `src/components/WorkoutExerciseCard.jsx` | One exercise of the workout, with its sets |
| `src/components/SetRow.jsx` | One set: weight, reps (or seconds) and "✓"; warns about wrong numbers |
| `src/screens/ProgressScreen.jsx` | "Progress": this week, and one exercise |
| `src/components/WeekProgress.jsx` | Numbers of this week, and of the last weeks or all of them |
| `src/components/ExerciseProgress.jsx` | One exercise: menus, numbers, chart and old workouts |
| `src/components/ProgressChart.jsx` | A line or bar chart over time; the only file that uses Recharts |
| `src/components/HistoryList.jsx` | Dates and their texts, the newest first; keeps `shown_count` |
| `src/components/StatTiles.jsx` | Numbers side by side, with their names |
| `src/screens/FriendsScreen.jsx` | "Friends": requests, and the list of friends; keeps `open_id` |
| `src/components/FriendProgress.jsx` | The highlights of one friend: a chart, and what went up the most |
| `src/components/FriendPlan.jsx` | The plan of one friend; copies a day or the week to yours |
| `src/online/Friends.js` | Asks the database for your friends, and changes them |
| `src/screens/SettingsScreen.jsx` | "Settings": account and language |
| `src/screens/PlansScreen.jsx` | "Plans": keeps `chosen_day` and `is_adding` |
| `src/components/DayPicker.jsx` | The 7 days, with or without dates; a dot in the ones with exercises (yours or of a friend) |
| `src/components/PlanExerciseRow.jsx` | One exercise of a day: sets, reps (or seconds), order and "Remove" |
| `src/components/NumberStepper.jsx` | A number with - and +, from 1 to `highest` |
| `src/components/OwnExerciseForm.jsx` | Creates, changes and deletes an exercise of yours |
| `src/components/ScreenFrame.jsx` | What every screen has: the top bar (title, subtitle, action) and the part that scrolls |
| `src/components/OneLineText.jsx` | A text of one line; if it does not fit, a tap shows the rest |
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
