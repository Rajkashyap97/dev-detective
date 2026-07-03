# Prompts.md

Log of how AI assistance was used to build Dev-Detective.

## Prompt 1
"Build a client-side app that fetches a GitHub user by username via
`https://api.github.com/users/{username}`, renders their avatar, name, bio,
join date, and portfolio link, with a loading state and a graceful 404 state
that doesn't crash the app."

**What I reviewed afterward:** how `fetch` rejects only on network failure
(not on 4xx/5xx), why the code checks `res.status === 404` / `res.ok`
explicitly, and how `try/catch` around `await` mirrors `.then/.catch` on a
promise chain.

## Prompt 2
"Add a second fetch to the user's `repos_url`, sort by most recently pushed,
and render the top 5 as links that open in a new tab. Add a utility to format
ISO timestamps like `2023-01-25T12:00:00Z` into `25 Jan 2023`."

**What I reviewed afterward:** why repo links need
`target="_blank" rel="noopener noreferrer"` (security — prevents the new tab
from getting a handle back to `window.opener`), and how `Date` parsing works
for ISO 8601 strings.

## Prompt 3
"Add a battle mode: toggle reveals a second username input, fetch both
profiles with their repos concurrently using `Promise.all()`, reduce each
user's repos on `stargazers_count` for a total, and highlight the higher
total as the winner."

**What I reviewed afterward:** the difference between `Promise.all()`
(rejects fast if any promise rejects) and doing two sequential `await`s
(slower, no early-fail behavior); why each side of the battle wraps its own
fetch/catch internally (`loadFullCase`) so one user's 404 doesn't take down
the other's result — `Promise.all` fails the whole batch on a single
rejection, so failures need to be caught per-branch and returned as data
instead of thrown.

## Concepts I made sure I could explain before pushing
- Why `async function` implicitly wraps its return value in a Promise
- Why `await` inside a `for`/`while` loop runs sequentially (used deliberately
  in `fetchAllRepos` to avoid hammering the API with parallel page requests)
- The GitHub API's 60 req/hour unauthenticated rate limit, and how a Personal
  Access Token raises it
