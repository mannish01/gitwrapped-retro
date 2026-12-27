# Contributing to `gitwrapped-retro`

Thank you for contributing! Whether it's a new Monkeytype-inspired theme, a bug fix, a new slide, or docs polish, PRs are welcome.

---

## 1. Quick Setup

1. **Fork** this repository on GitHub.
2. **Clone** your fork:
   ```bash
   git clone https://github.com/<your-username>/gitwrapped-retro.git
   cd gitwrapped-retro
   ```
3. **Install dependencies:**
   ```bash
   npm install
   ```
4. **Create a feature branch:**
   ```bash
   git checkout -b feat/my-awesome-change
   ```
5. **Run locally:**
   - Frontend only: `npm run dev` (use username `demo` to avoid API limits)
   - Full stack with Cloudflare Worker `/api/*`:
     ```bash
     npm run build
     npm run dev:cf
     ```

---

## 2. Project Structure

```text
├── functions/api/
│   ├── stats.js          # GET /api/stats (GitHub profile, YoY, PR, chronotype + edge cache)
│   ├── org.js            # GET /api/org (GitHub org wrapped + edge cache)
│   └── ai.js             # POST /api/ai (Groq/OpenRouter + rate limit + edge cache)
├── worker.js             # Cloudflare Worker entry-point routing /api/* & ./dist
├── wrangler.toml         # Cloudflare Workers configuration
├── public/
│   ├── og-card.svg       # Social share preview card
│   ├── favicon.svg       # Retro GW favicon
│   ├── manifest.webmanifest
│   └── sw.js             # PWA service worker
└── src/
    ├── App.jsx           # Main shell, sticky scroll-blur navbar, navigation & modals
    ├── index.css         # Semantic theme variables, animations, print CSS
    ├── lib/
    │   ├── themes.js     # 22 Monkeytype-inspired theme presets
    │   ├── ThemeContext.jsx
    │   ├── githubApi.js  # Edge-first fetcher with public API fallback & local cache
    │   ├── confetti.js   # Theme-tinted confetti bursts
    │   ├── sfx.js        # Retro Web Audio UI beeps
    │   └── synth.js      # Procedural theme-aware soundtrack engine
    └── components/
        ├── ThemePicker.jsx
        ├── BattleView.jsx
        ├── OrgView.jsx
        ├── ShortcutModal.jsx
        ├── ErrorBoundary.jsx
        ├── WrappedBackdrop.jsx
        └── slides/       # 10 sequential Wrapped chapter slides
```

---

## 3. Adding a New Theme

Open `src/lib/themes.js` and append an entry to `THEMES`:

```js
{
  id: 'my_theme',
  name: 'my theme',
  mode: 'dark', // or 'light'
  bg: '#1a1b26',
  subAlt: '#16161e',
  main: '#7aa2f7',
  caret: '#bb9af7',
  sub: '#565f89',
  text: '#c0caf5',
  error: '#f7768e',
  border: 'rgba(122, 162, 247, 0.2)',
}
```

Ensure readable contrast between `bg` and `text` (at least `4.5:1` — you can verify it using the built-in **Custom Theme Builder** contrast badge).

---

## 4. Commit Message Convention

We use [Conventional Commits](https://www.conventionalcommits.org/):

- `feat(scope): ...` — new feature
- `fix(scope): ...` — bug fix
- `style(scope): ...` — visual/CSS changes with no logic change
- `perf(scope): ...` — performance improvement
- `docs(scope): ...` — documentation updates
- `chore(scope): ...` — tooling/config updates

---

## 5. Before Opening a Pull Request

1. Make sure the production build succeeds with zero errors:
   ```bash
   npm run build
   ```
2. Test with the **`demo`** profile (and at least one real GitHub username if touching API code).
3. Never commit `.env` files, API keys, or tokens.
4. Open a Pull Request describing **what** changed, **why**, and attach a screenshot/GIF for UI changes.

Thanks for helping make `gitwrapped-retro` better!
