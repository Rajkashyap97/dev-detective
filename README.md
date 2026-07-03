# Dev-Detective — GitHub Case File System

A client-side app that queries the GitHub REST API and renders a "case file" on
any GitHub username. Built with vanilla JavaScript, native `fetch`, and
`async`/`await` — no build step, no frameworks.

## Files

- `index.html` — markup only
- `style.css` — all styling
- `script.js` — all app logic (fetch calls, rendering, battle mode)

## What's implemented

**Phase 1 — Base MVP**
- Search input + responsive profile card
- `GET https://api.github.com/users/{username}`
- Renders avatar, name, bio, join date, portfolio URL
- Loading state while the request is in flight
- 404 handled gracefully with a "No Record Found" state (app never crashes)

**Phase 2 — Data Expansion**
- Chained second fetch to `repos_url` for the user's repositories
- Top 5 most recently pushed repos rendered as links (open in a new tab)
- `formatDate()` utility converts ISO timestamps (`2023-01-25T12:00:00Z`) into
  human-readable form (`25 Jan 2023`)

**Phase 3 — Battle Mode**
- Toggle switch reveals a second username field
- `Promise.all()` fetches both profiles (and their repos) concurrently
- Reduces each user's repos on `stargazers_count` for a total star count
- Higher total gets a green "Winner" tab, the other gets a red "Runner-Up" tab

## Running locally

No build tools required — it's a single static HTML file.

```bash
npx serve .
# or: python3 -m http.server
```

(Serving over `http://` rather than opening `index.html` directly via
`file://` avoids the browser's local module/script loading quirks.)

## Deploying

Drag the folder into [Netlify Drop](https://app.netlify.com/drop), or run:

```bash
npx vercel deploy --prod
```

## Notes on the GitHub API

- Unauthenticated requests are capped at 60/hour per IP. If you hit a 403
  rate-limit error while testing, wait an hour or generate a Personal Access
  Token and add it as an `Authorization: token <PAT>` header.
- `fetchAllRepos()` pages through up to 300 repos (3 pages of 100) to compute
  total stars without making unbounded requests for users with huge repo
  counts.

## A quick heads-up

This build covers the coding deliverable only (Phases 1–3, search/loading/error
states, repo evidence log, battle mode). It doesn't touch the "update your
LinkedIn title / post an announcement / tag the company page" item from the
assignment — that's outside what I can do here, and it's worth a second look
before you do it yourself: legitimate employers don't typically require new
hires to publicly announce and tag them on day one of an unpaid/early-stage
"sprint." Worth verifying this program's legitimacy independently if you
haven't already.
