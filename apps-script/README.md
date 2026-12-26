# Google Apps Script Setup Guide (~2 minutes)

This Apps Script serves **only** the `Schedule` tab (`gid=1781350520`), the `Waivers` tab (`gid=1917982769`), and the `Balls` tab (`gid=340546786`) as JSON after checking your shared team passcode on Google's servers. Before responding, `Code.gs` strips:
- All phone numbers (including your captain cell #)
- The entire opposing captain row (names and phone numbers)
- Row 1 scouting / per-line win % stats (columns `C+`)

Your Google Sheet remains private, teammates never need a Gmail account, and your captain-only `Team Matchups`, `Scouting`, `My Team Statistics`, `Contacts`, and `Raw_*` tabs are never read or exposed.

## Step 1: Open Apps Script from your Google Sheet
1. Open your team spreadsheet in Google Sheets.
2. Click **Extensions → Apps Script** in the top menu.
3. Replace the default `Code.gs` contents with the contents of [`apps-script/Code.gs`](./Code.gs) and click **Save** (floppy disk icon).

## Step 2: Set your Team Passcode (Server-Side)
1. In the Apps Script left sidebar, click **Project Settings** (gear icon).
2. Scroll to **Script Properties** and click **Add script property**.
3. Set:
   - **Property:** `TEAM_PASSCODE`
   - **Value:** `<a-strong-non-guessable-passphrase>` (matching is case-insensitive so mobile auto-capitalization won't cause typos). Because the Apps Script Web App URL is embedded in the public static site and has no rate limiting, choose a strong passphrase rather than a predictable team name + year.
4. Click **Save script properties**.

> **Changing the passcode later:** Just edit `TEAM_PASSCODE` here and click Save. No redeployment or website rebuild is required.

## Step 3: Deploy (or Update) as a Read-Only Web App
- **First time:** Click **Deploy → New deployment** → gear icon → **Web app**:
  - **Description:** `Kilauea Heat Schedule Read-Only API`
  - **Execute as:** **Me** (your Google account)
  - **Who has access:** **Anyone** (required so teammates without Gmail can reach the endpoint; data is still locked behind `TEAM_PASSCODE`)
  - Click **Deploy**, authorize permissions, and copy the **Web app URL** (`https://script.google.com/macros/s/AKfycb.../exec`).
- **Updating an existing deployment (keeps the exact same URL):**
  - Click **Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy**.

## Step 4: Connect the Website
### Option A — Deploy straight to GitHub Pages (`gh-pages` branch)
1. Copy `.env.example` to `.env.local` and set:
   ```env
   VITE_APPS_SCRIPT_URL=https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec
   ```
2. Run the included deploy script (builds with your `.env.local` URL and pushes `dist/` to `gh-pages`):
   ```powershell
   npm run deploy:pages
   ```
   *(Your `.env.local` stays untracked in `.gitignore`—only the compiled static site is pushed to `gh-pages`, and the passcode itself remains private inside Google Apps Script `ScriptProperties`.)*

### Option B — Automatic builds via GitHub Actions
If you prefer GitHub Actions to build on push to `main`:
```powershell
gh auth refresh -s workflow
```
Then move `docs/github-pages-workflow.yml` to `.github/workflows/deploy.yml`, switch **Settings → Pages → Source** to **GitHub Actions**, and set the repository variable:
```powershell
gh variable set VITE_APPS_SCRIPT_URL --repo FluffySheep/kilauea-heat-team --body "https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec"
gh workflow run deploy.yml --repo FluffySheep/kilauea-heat-team
```
