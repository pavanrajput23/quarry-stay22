# Quarry for Stay22

APAC account universe and revenue-leakage audit, built for the Stay22 APAC
Commercial Lead pursuit.

- **245 named APAC accounts** scored on Intent x Audience x Leakage x Ease x Replication
- **Live weight sliders** — move one and the whole universe re-ranks
- **Leak audit crawler** — counts untagged and broken accommodation links on any public page

## Stack

Vite + React on the front end. One Vercel serverless function at
`/api/leak-audit` does the crawling (a browser can't fetch third-party pages).

No database, no environment variables, no browser storage.

## Deploy

Push to GitHub, import the repo at vercel.com. Zero config — Vercel detects Vite,
runs `npm install && npm run build`, and turns `/api/leak-audit.js` into a
serverless function automatically.

## Using the crawler responsibly

It respects `robots.txt`, refuses private addresses, and crawls one page per call.

It returns the **evidence** — the actual sample links behind every count — so any
number can be verified before it's used. It does not render JavaScript, so
SPA-heavy sites will under-report.

**Never quote a figure the crawler hasn't actually returned.** If a prospect checks
and it's wrong, that account is gone permanently.
