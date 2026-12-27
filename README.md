```text
   ██████╗ ██╗████████╗██╗    ██╗██████╗  █████╗ ██████╗ ██████╗ ███████╗██████╗
  ██╔════╝ ██║╚══██╔══╝██║    ██║██╔══██╗██╔══██╗██╔══██╗██╔══██╗██╔════╝██╔══██╗
  ██║  ███╗██║   ██║   ██║ █╗ ██║██████╔╝███████║██████╔╝██████╔╝█████╗  ██║  ██║
  ██║   ██║██║   ██║   ██║███╗██║██╔══██╗██╔══██║██╔═══╝ ██╔═══╝ ██╔══╝  ██║  ██║
  ╚██████╔╝██║   ██║   ╚███╔███╔╝██║  ██║██║  ██║██║     ██║     ███████╗██████╔╝
   ╚═════╝ ╚═╝   ╚═╝    ╚══╝╚══╝ ╚═╝  ╚═╝╚═╝  ╚═╝╚═╝     ╚═╝     ╚══════╝╚═════╝
                         [ BY @mannish01 // v1.0.0 ]
```

<div align="center">

[![Live App](https://img.shields.io/badge/LIVE_DEMO-WORKERS.DEV-e2b714?style=for-the-badge&logo=cloudflare&logoColor=323437&labelColor=2c2e31)](https://gitwrapped-retro.mannish01.workers.dev/)
[![GitHub Pages](https://img.shields.io/badge/BACKUP-GH_PAGES-e2b714?style=for-the-badge&logo=github&logoColor=323437&labelColor=2c2e31)](https://mannish01.github.io/gitwrapped-retro/)
![React](https://img.shields.io/badge/REACT-19-e2b714?style=for-the-badge&logo=react&logoColor=323437&labelColor=2c2e31)
![Vite](https://img.shields.io/badge/VITE-8-e2b714?style=for-the-badge&logo=vite&logoColor=323437&labelColor=2c2e31)
![Tailwind](https://img.shields.io/badge/TAILWIND-v4-e2b714?style=for-the-badge&logo=tailwindcss&logoColor=323437&labelColor=2c2e31)
![Groq AI](https://img.shields.io/badge/AI-GROQ-e2b714?style=for-the-badge&labelColor=2c2e31)
![Themes](https://img.shields.io/badge/THEMES-22_%2B_CUSTOM-e2b714?style=for-the-badge&labelColor=2c2e31)

**> enter any github username to view your commits, streaks, pull requests, and top repositories.**  
_interactive 3d code city · time machine · commit snake · live groq ai roast/hype · 10s story reel · global leaderboard · 1v1 battle_

### **[→ Launch Live App: gitwrapped-retro.mannish01.workers.dev](https://gitwrapped-retro.mannish01.workers.dev/)**

</div>

---

## `[ 01 // SCREENSHOTS ]`

### Home (`serika dark`)
![GitWrapped Home Screen](docs/screenshots/home.png)

### Wrapped Overview (`matrix` theme)
![GitWrapped Matrix Theme Overview](docs/screenshots/overview-matrix.png)

> **Quick try:** Visit [https://gitwrapped-retro.mannish01.workers.dev/?user=mannish01&theme=serika_dark](https://gitwrapped-retro.mannish01.workers.dev/?user=mannish01&theme=serika_dark) or click **`demo`** on the home screen for an instant showcase.

---

## `[ 02 // CHAPTERS & MODES ]`

```text
+-----+--------------------+---------------------------------------------------------------------+
| ID  | MODULE             | DESCRIPTION                                                         |
+-----+--------------------+---------------------------------------------------------------------+
| 01  | STATS OVERVIEW     | hero commit counter, 5 gauge tiles, #1 language MCQ quiz, ticker    |
| 02  | 3D CODE CITY       | 360° orbit, 2-finger pinch zoom, click any tower to zoom & inspect  |
| 03  | TIME MACHINE       | multi-year evolution bar chart, yoy delta, git-diff year compare    |
| 04  | PR & REPO INTEL    | PR velocity + state filter, language donut, repo inspector modal    |
| 05  | RHYTHM & HEATMAP   | 52-week grid + pointer tooltip, monthly wave, 24h local chronotype  |
| 06  | ARCHETYPE & DNA    | class, tier ladder, Dev Twin & Polar Rival matchmaker + 1-click vs  |
| 07  | TROPHIES           | 12 unlockable achievements tagged common → mythic                   |
| 08  | ARCADE             | playable Commit Snake on your last 28 weeks of contributions        |
| 09  | ROAST / HYPE       | instant local verdict + live Groq AI on `replay`                    |
| 10  | CARD STUDIO        | Foil, Identity, Receipt, Magazine Cover, 10s .webm Reel, PNG/Share  |
+-----+--------------------+---------------------------------------------------------------------+
| TOP | LEADERBOARD        | auto-ranked Top 50 podium, search, language pills, instant battle   |
| VS  | 1V1 CODE BATTLE    | head-to-head showdown, YoY overlay, PNG poster, ?battle=a,b links   |
| ORG | ORG WRAPPED        | scan any GitHub org for top repos, stack breakdown, stars & forks   |
+-----+--------------------+---------------------------------------------------------------------+
```

---

## `[ 03 // ARCHITECTURE ]`

```text
  [ React 19 + Vite 8 + Tailwind v4 ]
                   │
                   ▼  (edge-first fetch with static fallback)
  [ Cloudflare Worker: worker.js ]
     ├── GET  /api/stats?username=&tz=     ──► GitHub REST API (GITHUB_TOKEN, 5k/hr)
     │                                     ──► Multi-year Contributions + local tz
     │                                     ──► Edge Cache (10 min TTL)
     ├── GET  /api/org?org=                ──► GitHub Org API + Edge Cache (10 min)
     ├── GET/POST /api/leaderboard         ──► Cloudflare KV (LEADERBOARD_KV, Top 50)
     ├── POST /api/ai                      ──► Groq AI (auto-discovered chat model)
     │                                     ──► Per-IP Rate Limit (5 req/min)
     │                                     ──► Edge Cache (15 min per user + mode)
     └── /*                                ──► Static SPA Assets + HTMLRewriter OG
```

---

## `[ 04 // THEME ENGINE (22 PRESETS + CUSTOM BUILDER) ]`

Inspired by **[Monkeytype](https://monkeytype.com)** — every theme smoothly swaps CSS variables across surfaces, charts, and the 3D Code City canvas:

- **22 Built-in Themes:** `serika dark`, `matrix`, `amber crt`, `dracula`, `nord`, `gruvbox dark`, `tokyo night`, `catppuccin`, `monokai`, `cyberpunk`, `vaporwave`, `solarized dark`, `rose pine`, `everforest`, `one dark`, `synthwave 84`, `terminal blue`, `bento`, `midnight`, `cherry blossom`, `paper`, `9009`.
- **Custom Theme Builder:** live color pickers for `bg`, `card`, `accent`, `caret`, `text` with real-time **WCAG contrast badge (`AAA`/`AA`/`LOW`)** and **font switcher** (`jetbrains`, `pixel`, `system`).
- **Card-only Theme Picker:** restyle your downloadable PNG/SVG card without changing the page theme.
- **Extras:** toggleable CRT scanlines (`crt`), Web Audio beep SFX (`sfx`), and procedural theme-aware retro soundtrack.

---

## `[ 05 // KEYBOARD SHORTCUTS ]`

| Key | Action |
| :--- | :--- |
| <kbd>T</kbd> / <kbd>Ctrl</kbd>+<kbd>K</kbd> | Open Theme Palette (hover to live-preview) |
| <kbd>Shift</kbd>+<kbd>←</kbd> / <kbd>→</kbd> | Cycle through all 22 themes |
| <kbd>←</kbd> / <kbd>→</kbd> | Previous / Next wrapped slide (or swipe on mobile) |
| <kbd>Space</kbd> | Toggle Story Auto-Play mode (6s per slide) |
| <kbd>WASD</kbd> / Arrows | Steer Commit Snake inside Arcade slide |
| <kbd>?</kbd> | Toggle Keyboard Shortcut cheat-sheet |
| <kbd>Esc</kbd> | Close modal / Return Home |

---

## `[ 06 // LOCAL DEVELOPMENT ]`

```bash
$ git clone https://github.com/mannish01/gitwrapped-retro.git
$ cd gitwrapped-retro
$ npm install

# Frontend only (uses public GitHub API or `demo` mode)
$ npm run dev

# Full stack (frontend + Cloudflare Worker /api/* functions)
$ npm run build
$ npm run dev:cf
```

### Deploy Your Own Copy on Cloudflare Workers
1. Fork this repo and connect it under **Cloudflare Dashboard → Workers & Pages → Create → Connect to Git**.
2. Build settings:
   - **Build command:** `npm run build`
   - **Output directory:** `dist`
3. Add **Secrets** under **Settings → Variables and Secrets**:
   - `GITHUB_TOKEN` — GitHub Personal Access Token (no scopes needed for public repos)
   - `GROQ_API_KEY` — free key from [console.groq.com/keys](https://console.groq.com/keys) *(optional: `OPENROUTER_API_KEY` also supported)*

---

## `[ 07 // SHAREABLE DEEP LINKS ]`

Every wrapped and battle supports direct shareable URLs with era and theme preserved:

```text
# Unwrap a user in a specific year & theme
https://gitwrapped-retro.mannish01.workers.dev/?user=mannish01&year=2025&theme=matrix

# Launch a direct 1v1 Code Battle matchup
https://gitwrapped-retro.mannish01.workers.dev/?battle=mannish01,torvalds&theme=serika_dark
```

---

## `[ 08 // CONTRIBUTING ]`

Contributions are very welcome — new themes, new slides, bug fixes, docs, and performance tweaks!

See **[CONTRIBUTING.md](CONTRIBUTING.md)** for the full step-by-step guide, project structure, theme format, and PR checklist.

---

<div align="center">

`built by @mannish01 with monospace, nostalgia, and too many commits.`  
**[Live App](https://gitwrapped-retro.mannish01.workers.dev/) · [GitHub Repo](https://github.com/mannish01/gitwrapped-retro) · [Contributing Guide](CONTRIBUTING.md)**

</div>
