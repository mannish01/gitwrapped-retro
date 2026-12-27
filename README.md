# gitwrapped // retro

A retro, **Monkeytype-inspired GitHub Wrapped** built with React 19, Vite, Tailwind CSS v4, Framer Motion, and Recharts.

## Features

- **22 Graceful Live Themes** (`[T]` or `[Ctrl+K]`): `serika dark`, `matrix`, `amber crt`, `dracula`, `nord`, `gruvbox dark`, `tokyo night`, `catppuccin`, `monokai`, `cyberpunk`, `vaporwave`, `solarized dark`, `rose pine`, `everforest`, `one dark`, `synthwave 84`, `terminal blue`, `bento`, `midnight`, `cherry blossom`, `paper`, and `9009` — with **hover live-preview**, mode filtering (`all`/`dark`/`light`), CRT scanlines toggle, and optional retro Web Audio SFX.
- **3D Isometric Code City**: Pure HiDPI `<canvas>` contribution skyline where every day is a tower, tinted live by your active theme. Rotate `±90°`, toggle wave animation and peak-day beacon, and hover any skyscraper to inspect.
- **Year-over-Year Time Machine**: Multi-year commits comparison chart, YoY growth deltas, peak era badge, and click-to-warp into any year's full recap.
- **Deep PR & Repo Analysis**: Tabbed view with PR merge rate, average/median cycle time, PR archetype (`Surgical` / `Balanced` / `Mega-PR Architect`), largest PR spotlight, repo distribution, language DNA, and top repositories.
- **1v1 Code Battle**: Pit any two GitHub profiles head-to-head across power score, commits, streak, active days, stars, and PR merge rate.
- **Typewriter Roast & Hype Terminal**: Stat-driven `ROAST`, `HYPE`, and `TL;DR` readouts with replay and copy-to-clipboard.
- **2× PNG Card Export & Shareable URLs**: Share exact `?user=<username>&year=<YYYY>&theme=<themeId>` links and export a theme-matched developer card.
- **Zero-Config + Demo Mode**: Works directly against public GitHub APIs and the multi-year contributions API. Type `demo` to explore instantaneously, or add an optional browser-only GitHub PAT via `token` for 5,000 req/hr and PR diff stats.

## Local Development

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

## Keyboard Shortcuts

- `T` or `Ctrl+K` — Open Theme Palette (hover to preview)
- `←` / `→` — Navigate slides
- `Esc` — Return home / close modal
