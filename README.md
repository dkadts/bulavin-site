# Bulavin — Fine Art Portfolio & Print Shop

Static site for photographer / cinematographer Yaroslav Bulavin. Editorial portfolio + integrated print shop. 14 pages, no build step, no framework.

## Structure

- `site/` — deployed assets (HTML / CSS / JS / fonts / media).
- `CLAUDE.md` — refining protocol, design source of truth, session onboarding. **Read this before editing anything.**
- `DESIGN.md` — full design system spec (aesthetic, typography, color, spacing, motion, anti-patterns, decisions log).
- `vercel.json` — deploy config; `outputDirectory: "site"`.
- `.gitignore` — excludes local-only working folders (`visual/`, `UI-UX/`, `structure/`, `.gstack/`, `node_modules/`).

## Local preview

```bash
npx serve site
```

Open the printed URL — usually `http://localhost:3000`.

## Deploy (GitHub → Vercel)

1. Push this repo to GitHub.
2. Vercel → **New Project** → import the repo.
3. Framework preset: **Other**. Build command: *(leave empty)*. Output directory: `site`.
4. `vercel.json` at repo root already sets everything; no manual overrides needed.
5. Deploy. Subsequent pushes to the default branch auto-deploy.

## For contributors (including AI agents)

`CLAUDE.md` is the operational protocol: refining rules, commit conventions, file map, session onboarding. Do not open source files without following the Start-of-session checklist there.
