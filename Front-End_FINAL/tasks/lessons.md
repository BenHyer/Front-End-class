# Lessons

## Use plan mode and the planning skills for planning requests
- **What happened (2026-12-07):** Asked to plan the proposal, I read the docs and wrote `tasks/todo.md` directly, without entering plan mode or loading the `superpowers:writing-plans` / `brainstorming` skills.
- **Rule:** For any "plan…" request or task with 3+ steps, first load the relevant skill (`superpowers:writing-plans`, plus `superpowers:brainstorming` if design choices are open), then enter plan mode (EnterPlanMode), then write `tasks/todo.md` and check in before implementing.

## Restart Vite after git rewrites files quickly
- **What happened (2026-12-11):** After `git checkout main` + `git merge --ff-only`, `index.css` was rewritten twice in a split second. Vite's watcher caught the first write (the old file) and missed the second, so the dev server kept serving the old colors while the file on disk was correct.
- **Rule:** After switching branches or merging, if the app looks out of date, compare what Vite serves (`curl localhost:5173/src/<file>`) with the file on disk, and restart the dev server.

## Check StrictMode when an effect depends on "first render"
- **What happened (2026-12-11):** `useFocusHeading` skipped the first render with a `useRef(true)` flag. React StrictMode runs effects twice in development, so the second run moved focus on page load. A keyboard Tab check in the browser caught it; the unit tests hadn't, because they didn't use StrictMode.
- **Rule:** Don't use "is this the first run?" flags in effects. Track the value the effect last acted on, and test hooks inside `<StrictMode>`.

