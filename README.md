# Kilauea Heat — Team Schedule Showcase

A clean, mobile-friendly, read-only web app that showcases the **`Schedule` tab** of our team Google Sheet so teammates can check match times, locations, availability, waivers, and schedule changes **without needing a Gmail / Google account**.

## How It Works

- **Strictly `Schedule` tab only:** A lightweight Google Apps Script Web App (`apps-script/Code.gs`) reads *only* the `Schedule` tab (`gid=1781350520`) and never exposes other tabs.
- **Server-side passcode gate:** The shared team passcode is stored privately in Google Apps Script `ScriptProperties` — never in this repository or the built HTML/JS.
- **Preserves yellow schedule changes:** Reads both formatted values and cell background colors so yellow schedule-change highlights appear automatically.
- **3-Line 7.0 Mixed Doubles Rules:** Validates assigned court lineups (1 Woman + 1 Man, combined NTRP ≤ 7.0) and automatically flags weeks where player availability causes a ≤ 7.0 rating crunch.
- **Zero private data in Git:** No real roster names, phone numbers, or passcodes are stored in the repository; everything loads live from Apps Script after entering the team passcode.

## Setup

1. Follow [`apps-script/README.md`](./apps-script/README.md) to paste `apps-script/Code.gs` into your Google Sheet, set `TEAM_PASSCODE` in Script Properties, and deploy as a Web App.
2. Put your Web App URL in `.env.local` (`VITE_APPS_SCRIPT_URL=...`) and run `npm run deploy:pages` to publish directly to GitHub Pages (or enable the optional GitHub Actions workflow in `docs/github-pages-workflow.yml`).

## Local Development

```powershell
npm install
npm run dev
```

Copy `.env.example` to `.env.local` and set `VITE_APPS_SCRIPT_URL` to connect to your live Google Sheet.

## Scripts

- `npm run dev` — start local dev server
- `npm run typecheck` — run TypeScript compiler checks
- `npm test` — run Vitest unit & component tests
- `npm run build` — build production static bundle into `dist/`
