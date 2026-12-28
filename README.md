# TrevoGym

A gym notebook for the iPhone and Android: weekly plans, sets, reps and weights, progress
and friends. Built with React, one step at a time.

How the code works and what comes next: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Run it on your PC

You need [Node.js](https://nodejs.org) (the LTS version).

First time only, in the terminal (downloads React and Vite into `node_modules/`):

```
npm.cmd install
```

Then, in VS Code, press **F5**. The app opens in Firefox.

Without VS Code: `npm.cmd run dev`, then open http://localhost:5174/

## Publish it (GitHub Pages)

Only once: on GitHub, in the repository, **Settings > Pages > Source = GitHub Actions**.
With a free account, the repository must be public.

Then, every push to `main` tests, builds and publishes the app by itself (see the
**Actions** tab). It opens at https://andre-n-costa.github.io/TrevoGym/

To try the finished app on your PC first: `npm.cmd run build`, then
`npm.cmd run preview`.

## Install it on the iPhone

1. Open the address above in Safari > Share > **Add to Home Screen**.
2. Open it from the new icon, once with internet. After that it works without it.

Install it before you write down workouts: the iPhone keeps the data of Safari and the
data of the installed app apart. To move them, use **Settings > Backup** in the app.

## Install it on Android

1. Open the address above in Chrome > menu (three dots) > **Add to Home screen** >
   **Install**.
2. Open it from the new icon, once with internet. After that it works without it.

To change from one phone to another, also between iPhone and Android, use
**Settings > Backup**. After a new version, open the app, close it and open it again.

## Exercises

They come from [free-exercise-db](https://github.com/yuhonas/free-exercise-db)
(public domain) and are already in the project. To get a newer list:
`npm.cmd run update-exercises`.
