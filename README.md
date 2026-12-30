# Little

Small steps, meaningful progress. A habit tracker for the phone, with reminders in Egyptian Arabic and weekly challenges between friends.

It is a web app (React, TypeScript, Vite) that installs from Safari with **Share > Add to Home Screen**. Accounts, data and reminders run on Supabase.

## Commands

| | |
|---|---|
| `npm run dev` | Work on the app. Add `?demo` to the address for six months of sample data. |
| `npm run check` | Lint, test and build. Run it before pushing. |
| `npm run preview` | Serve the last build, with offline support and notifications. |

Pushing to `main` publishes to https://getlittle.vercel.app through Vercel, and checks the code again on GitHub. The two are separate: a failed check does not stop the publish.

## Where things are

```
src/
  domain/      The rules: dates, goals, scores, streaks, group standings. No React, no browser.
  data/        What the app remembers and sends.
    store.ts     Current state, with a copy kept on the device
    actions.ts   Every change a person can make
    sync.ts      Uploads changes and merges what comes back
    groups.ts    Groups, loaded from the server
    push.ts      Turning reminders on, their times, nudges
  components/  Pieces used by more than one screen
  screens/     One file per screen, or a folder when it has parts of its own
  app/         Which screen is showing, the tab bar, the number on the app icon
  styles/      One file per area; colours are in base.css
supabase/
  migrations/  The database, in order
  functions/remind/  Decides who to remind, writes the message, sends it
```

## Rules worth keeping

- **`domain/` stays pure.** The server runs the same files, so the app and the reminders never disagree about what is left today. The linter enforces it.
- **Changes go through `actions.ts`.** That is what saves them on the device and marks them for upload, so the app works offline.
- **A changed goal opens a new span** (`Habit.spans`). Past months keep the goal they had.
- **Groups are read only through database functions.** They check membership and return shared habits only, never notes or anything else.
- **Never edit a migration that has run.** Add a new one.

## Changing the server

```
npx supabase login
npx supabase db push --remote
npx supabase functions deploy remind --use-api
```

The keys in `src/data/cloud.ts` are public by design. Secret keys never belong in this repository.
