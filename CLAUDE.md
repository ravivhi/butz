# Reading with Butz (קוֹרְאִים עִם בּוּץ)

The full guide is AGENTS.md (commands, layout, rules, how-tos, gotchas), loaded here:

@AGENTS.md

## Key rules (short version; AGENTS.md has the details)

- **Before pushing:** `npm run check` (content validation, engine tests and type check) must pass.
- **Auto-push:** every time you finish a request, run `npm run check` plus any single test that covers the change. If they pass, commit and push right away, without asking. If they fail, fix the problem first; never push red tests. Push **before** the e2e tests, which run on GitHub. A push to `main` publishes ravivh.com/butz right away and updates the Android app on phones. Ask first only for something risky, like deleting data or a big rewrite.
- **Other sessions' commits:** if one has a problem, fix it in a new commit on top; never rewrite it.
- **Never run the full e2e suite locally.** It runs on GitHub after every push. Locally, run only a single failing test: `npx playwright test -g "..."`.
- **Never rename the saved-progress key** (`butz:v1`). Renaming it wipes children's progress.
- **Android (`android-twa/`):** build from PowerShell only and never run `bubblewrap update`. Raise the version code only when `android-twa/` changes (PUBLISHING.md §4).
- **No sync to other repos.** This repo stands alone.

## After every push: watch the GitHub checks

Every time you push, do this without being asked:

1. Start `node scripts/watch-ci.mjs` in the background. It waits for the commit's runs (Pages deploy and e2e) and prints a short result.
2. When it finishes, tell the user whether it passed or failed.
3. If it failed:
   - Fix the problem and run `npm run check`.
   - Commit, push, and watch the new run too.
