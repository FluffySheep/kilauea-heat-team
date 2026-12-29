# AGENTS.md — kilauea-heat-team

Instructions for AI coding agents and human contributors working in this repository.

## Stack & Architecture

- **Web app:** Vite 6 + React 19 + TypeScript + Tailwind CSS v4 + Vitest (`jsdom` + Testing Library).
- `src/` — Frontend application and unit/component tests.
- `apps-script/` — Google Apps Script integration code.
- `scripts/` — Deployment and automation scripts (including `verify.ps1`).
- `docs/` — Documentation.

## Deterministic Verification (Single Command)

Run before handing off any change:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/verify.ps1
```

Runs `npm run typecheck`, `npm run test`, and `npm run build` in order.

## Visual Verification ("Hands & Eyes")

For UI or layout changes, start the local dev/preview server and inspect the rendered page in the browser (desktop + mobile viewport where relevant), capturing screenshots for the PR description / handoff summary.

## Human Manual-Test Gate

- **Auto-merge allowed:** Pure logic, data helper, test-only, or CI/tooling PRs may merge once `scripts/verify.ps1` passes.
- **Human Manual-Test Gate REQUIRED:** Any PR touching UI, styling, navigation, forms, or user-facing flows **must STOP after automated verification**. Open the PR with screenshots and a concise **Manual Verification Checklist** (3–5 concrete items to click/check), and wait for explicit user approval before merging or chaining into the next task.

## Guardrails

- **Sync with `origin/main` before editing or deploying:** Always run `git fetch origin` and ensure local `main` is up to date with `origin/main` before starting work or deploying. Always commit and push finished changes to `origin/main` before running `npm run deploy:pages` so deploys never overwrite newer features.
- **Never run `npm run deploy:pages`** without explicit user approval.
- Never commit `.env.local` or secrets.
- When a bug or agent mistake repeats, add a Vitest regression test or rule here rather than only fixing it in chat.
- **Gmail inline images (`--inline` / `cid:`):** Do not expect an API-created `--inline` (`cid:`) draft to survive being opened and sent from the Gmail Web UI (Gmail's web composer rewrites `cid:` to a temporary draft URL and drops the `image/png` MIME part). For true inline PNGs, send via the Gmail API (`create-draft --inline` followed by `send-draft` after explicit user approval); if the user plans to edit and send from Gmail Web UI, attach the PNG as a regular attachment (no `--inline` / `cid:`).
