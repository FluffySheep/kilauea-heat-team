# Kilauea Heat — Team Schedule

Simple, read-only web viewer for the **`Schedule` tab** of our team Google Sheet so teammates can check match times, locations, availability, waivers, and yellow schedule changes without needing a Google account.

## Features
- **Schedule Grid & Mobile List:** Shows weekly Date, Time, Vs Team, Opp. Captain Phone, Location, Women/Men roster with NTRP ranks & waivers (`✅`/`❌`), yellow schedule-change highlights, and a 3-line ≤ 7.0 mixed doubles check.
- **Private Sheet + Server-Side Passcode:** `apps-script/Code.gs` reads only the `Schedule` tab (`gid=1781350520`) after verifying `TEAM_PASSCODE` in Google Apps Script `ScriptProperties`. No real roster data or passcode is stored in this repository.

## Setup & Deploy
1. Follow [`apps-script/README.md`](./apps-script/README.md) to deploy `apps-script/Code.gs` and set `TEAM_PASSCODE`.
2. Add your Web App URL in `.env.local` (`VITE_APPS_SCRIPT_URL=...`).
3. Run `npm run deploy:pages` to publish to GitHub Pages.

## Scripts
- `npm run dev` — local dev server
- `npm run typecheck` — TypeScript check
- `npm test` — unit & component tests
- `npm run build` — production build
- `npm run deploy:pages` — build and deploy to `gh-pages`
