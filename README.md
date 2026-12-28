# Kilauea Heat — Team Schedule

Simple, read-only web viewer for the **`Schedule`**, **`Waivers`**, and **`Balls`** tabs of our team Google Sheet so teammates can check match times, locations, availability, waiver/checklist status, and ball distribution without needing a Google account.

## Features
- **Schedule Grid & Mobile List:** Shows weekly Date, Time, Vs Team, Location, Home vs. Away ball-usage guidance (Home = who should use their balls; Away = opponent provides balls), Women/Men roster with NTRP ranks, yellow schedule-change highlights, `?` tentative markers, color-coded Line 1/2/3 pills, 3-line ≤ 7.0 mixed doubles check, and 1-page landscape printing that includes both the schedule and team checklist (waivers & schedule-sent status).
- **Next Match & Balls Export (PNG & PDF):** From the **Print** menu, choose how many upcoming weeks (1 to all remaining) to export as a high-DPI PNG (for group chats) or portrait PDF showing the lineup, who uses balls (Home only; Away clearly marked opponent balls), and each teammate's balls left.
- **Team Checklist Tab:** Displays team waiver completion and schedule-sent status from the dedicated `Waivers` tab in Google Sheets without cluttering the schedule.
- **Balls Tab:** Tracks ball distributions, usage, on-hand balances, refill alerts, and the activity log from the dedicated `Balls` tab in Google Sheets.
- **Privacy by Design:** Phone numbers, opposing captain details, per-line win %, and `Team Matchups` remain strictly inside Google Sheets. `apps-script/Code.gs` strips them server-side before returning JSON, and the web app never renders them.
- **Private Sheet + Server-Side Passcode:** `apps-script/Code.gs` reads only the `Schedule` (`gid=1781350520`), `Waivers` (`gid=1917982769`), and `Balls` (`gid=340546786`) tabs after verifying `TEAM_PASSCODE` in Google Apps Script `ScriptProperties`. Private captain tabs (`Team Matchups`, `Scouting`, `My Team Statistics`, `Contacts`, `Raw_*`) are never read, and no real roster data, phone numbers, or passcode is stored in this repository.

## Setup & Deploy
1. Follow [`apps-script/README.md`](./apps-script/README.md) to deploy `apps-script/Code.gs` and set a strong `TEAM_PASSCODE`.
2. Add your Web App URL in `.env.local` (`VITE_APPS_SCRIPT_URL=...`).
3. Run `npm run deploy:pages` to publish to GitHub Pages.

## Scripts
- `npm run dev` — local dev server
- `npm run typecheck` — TypeScript check
- `npm test` — unit & component tests
- `npm run build` — production build
- `npm run deploy:pages` — build and deploy to `gh-pages`
