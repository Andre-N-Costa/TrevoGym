# TrevoGym

A gym notebook for the iPhone and Android: weekly plans, sets, reps and weights, progress
and friends. Built with React.

How the code works and what comes next: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Run it on your PC

You need [Node.js](https://nodejs.org) (the LTS version).

First time only, in the terminal (downloads React and Vite into `node_modules/`):

```
npm.cmd install
```

Install the VS Code extension **Debugger for Firefox** (once). Then press **F5**: the app
opens in Firefox, and the breakpoints you put in VS Code work.

It is a separate Firefox, with its own data. To have yours there, sign in to your account.

For the accounts, copy `.env.example`, name the copy `.env.local` and write the address and
the key of your Supabase project in it (see below). Without it, the app works, but only
without an account.

Without VS Code: `npm.cmd run dev`, then open http://localhost:5174/

## The database (Supabase)

Only once, in a new project of [Supabase](https://supabase.com/dashboard):

1. **SQL Editor**: paste each of these files of `database/`, in this order, and press
   **Run**: `Tables.sql`, `Functions.sql`, `Exercises.sql`, `Friends.sql`.
2. **Authentication > Sign In / Providers > Email**: turn off **Confirm email**. The email
   service that comes with Supabase only sends to you, so your friends could not confirm.
3. **Authentication > URL Configuration**: in **Site URL** write
   `https://andre-n-costa.github.io/TrevoGym/`, and add that address and
   `http://localhost:5174/` to **Redirect URLs**. The email to choose another password
   comes back to these.
4. **Connect**: copy the address and the publishable key to `.env.local`.

When `Functions.sql` or `Friends.sql` change, run them again there **before** you publish.

To see the data, write SQL in the **SQL Editor**. There are examples in
`database/Queries.sql`. What you change there also changes in the phones.

### The email to choose another password

The email service that comes with Supabase only sends to you. For your friends to get the
email too, use a Gmail account, for free. Better a new one only for the app, because they
see its address.

1. In that Google account, turn on **2-Step Verification**, and then create an
   [app password](https://myaccount.google.com/apppasswords): 16 letters, only for this.
2. In Supabase, **Authentication > Emails > SMTP Settings**, turn on the custom SMTP:

   | Field | What to write |
   | --- | --- |
   | Sender email, Username | the Gmail address, in both |
   | Sender name | TrevoGym |
   | Host, Port | `smtp.gmail.com`, `465` |
   | Password | the 16 letters, without spaces |

3. In **Emails > Templates > Reset password**, you can write it in Portuguese. Keep
   `{{ .ConfirmationURL }}`, which is the link:

   ```html
   <h2>TrevoGym</h2>
   <p>Pediste para escolher outra palavra-passe.</p>
   <p><a href="{{ .ConfirmationURL }}">Escolher a palavra-passe</a></p>
   <p>Se não foste tu, ignora este email.</p>
   ```

4. To try it: sign out of the app, write the email of another account and tap **I forgot my
   password**.

Supabase sends up to 30 of these an hour, and Gmail about 500 a day.

### The email with the logs

When a screen fails, the app can send its logs to the Gmail account of the app. The address
and the password stay in Supabase, because this repository is public. Only once:

1. **SQL Editor**: run `database/Logs.sql`. It allows at most 20 of these emails a day.
2. **Edge Functions > Deploy a new function > Via Editor**: give it the name `send-logs`,
   put all of `database/SendLogs.js` in place of the example, and press **Deploy function**.
3. **Edge Functions > Secrets**: add `GMAIL_ADDRESS` (the Gmail account of the app,
   which sends them to itself) and `GMAIL_APP_PASSWORD` (an
   [app password](https://myaccount.google.com/apppasswords) of it, without spaces).

When `SendLogs.js` changes, paste it there again. If an email does not arrive, the reason is
in **Edge Functions > send-logs > Logs**.

### Copies of the database

GitHub saves one every day, and keeps the last 7 (`.github/workflows/backup.yml`). It only
starts when that file is in `main`, and needs two secrets, in **Settings > Secrets and
variables > Actions**:

- `DATABASE_URL`: in Supabase, **Connect > Direct > Session pooler**, with the password of
  the database in place of `[YOUR-PASSWORD]`. If you do not have it, make another one in **Database >
  Settings**, only with letters and numbers. The app does not use it.
- `BACKUP_PASSWORD`: a long password that you invent. Keep it outside GitHub too, because
  without it nobody can open the copies.

To try it: **Actions > Copy the database > Run workflow**.

To use a copy. The database goes back to that moment, so **everything newer is lost**:

1. First press **Run workflow** again, to have a copy of how it is now.
2. **Actions > Copy the database**, open the day you want, download `database-copy` and
   extract it.
3. In Git Bash, in that folder: `gpg --output backup.sql --decrypt backup.sql.gpg`
4. Paste `backup.sql` in the **SQL Editor** and press **Run**. If something fails in the
   middle, nothing changes. If it is too big for the editor, use `psql`.
5. Delete `backup.sql`: it has the data of everybody.

In a new Supabase project, first run the files of `database/`, as above.

## Publish it (GitHub Pages)

Only once: on GitHub, in the repository, **Settings > Pages > Source = GitHub Actions**.
With a free account, the repository must be public.

Also only once, for the accounts: on GitHub, **Settings > Secrets and variables > Actions >
New repository secret**, two times: `VITE_SUPABASE_URL` and `VITE_SUPABASE_KEY`, with the
same values as in `.env.local`.

Then, every time:

1. Raise the number in `src/Version.js`.
2. Commit and push to `main`. GitHub tests, builds and publishes the app by itself
   (see the **Actions** tab). It opens at https://andre-n-costa.github.io/TrevoGym/

The number is at the bottom of **Settings**, so you see which version the phone has.

To try the finished app on your PC first: `npm.cmd run build`, then
`npm.cmd run preview`.

## Install it on the iPhone

1. Open the address above in Safari > Share > **Add to Home Screen**.
2. Open it from the new icon, once with internet. After that it works without it.

Install it before you write down workouts: the iPhone keeps the data of Safari and the
data of the installed app apart. To have them in both, use an account.

## Install it on Android

1. Open the address above in Chrome > menu (three dots) > **Add to Home screen** >
   **Install**.
2. Open it from the new icon, once with internet. After that it works without it.

To change from one phone to another, also between iPhone and Android, use an account.
After a new version, open the app, close it and open it again.

## Logs

The app writes what happens in it, and every error, to one file per day, as it happens, and
keeps the last 7 days. The iPhone needs iOS 26 or newer for this. When a screen fails, it
shows **Send the logs**, and they arrive in the Gmail account of the app.

On your PC, with F5, they also appear in the **Terminal** of VS Code as they happen. Below
each event are the files and lines of the code that made it: Ctrl + click opens them.

## Exercises

They are in the database, and came from
[free-exercise-db](https://github.com/yuhonas/free-exercise-db) (public domain). To add or
change one, use the examples at the end of `database/Queries.sql`, in the **SQL Editor**.
The phones get it the next time the app is opened with internet. You do not have to publish
the app again.
