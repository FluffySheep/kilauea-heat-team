# Google Apps Script Setup Guide (~2 minutes)

This Apps Script serves **only** the `Schedule` tab (`gid=1781350520`), the `Waivers` tab (`gid=1917982769`), and the succinct `Team Matchups` tab (`gid=410164632`) as JSON after checking your shared team passcode on Google's servers. Your Google Sheet remains private, teammates never need a Gmail account, and your captain-only `Scouting` and `My Team Statistics` tabs are never read or exposed.

## Step 1: Open Apps Script from your Google Sheet
1. Open your team spreadsheet in Google Sheets.
2. Click **Extensions → Apps Script** in the top menu.
3. Replace the default `Code.gs` contents with the contents of [`apps-script/Code.gs`](./Code.gs) and click **Save** (floppy disk icon).

## Step 2: Set your Team Passcode (Server-Side)
1. In the Apps Script left sidebar, click **Project Settings** (gear icon).
2. Scroll to **Script Properties** and click **Add script property**.
3. Set:
   - **Property:** `TEAM_PASSCODE`
   - **Value:** whatever shared passcode you want to text your teammates (for example, `kilauea2027` — matching is case-insensitive so mobile auto-capitalization won't cause typos).
4. Click **Save script properties**.

> **Changing the passcode later:** Just edit `TEAM_PASSCODE` here and click Save. No redeployment or website rebuild is required.

## Step 3: Deploy as a Read-Only Web App
1. Click **Deploy → New deployment** in the top right.
2. Click the gear icon next to *Select type* and choose **Web app**.
3. Configure:
   - **Description:** `Kilauea Heat Schedule Read-Only API`
   - **Execute as:** **Me** (your Google account)
   - **Who has access:** **Anyone** (required so teammates without Gmail can reach the endpoint; data is still locked behind `TEAM_PASSCODE`)
4. Click **Deploy** and authorize permissions when prompted (click *Advanced → Go to ... (unsafe)* if Google shows the unverified personal script screen).
5. Copy the **Web app URL** (it looks like `https://script.google.com/macros/s/AKfycb.../exec`).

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
