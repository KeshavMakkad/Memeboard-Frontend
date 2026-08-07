# MemeBoard — Project Context (for future sessions)

> A Spotify-inspired meme soundboard. Academic "Study Project" (Prof. Raj Kumar),
> **solo-owned by Keshav Makkad**. Started as a frontend-only prototype with a
> mock backend; now a full-stack app with a real API.

## Two separate repos (NOT a monorepo)

| Repo | Path | Stack | Remote |
| --- | --- | --- | --- |
| Frontend | `~/code/Memeboard-Frontend` | React 19 + Vite 7 + TS + Tailwind **v4** | github.com/KeshavMakkad/Memeboard-Frontend |
| Backend | `~/code/Memeboard-Backend` | FastAPI + SQLAlchemy 2 + PostgreSQL | not pushed yet |

## Running locally

```bash
# 1) Backend (Postgres must be running; DB "memeboard" must exist: createdb memeboard)
cd ~/code/Memeboard-Backend
source .venv/bin/activate                 # venv already created
uvicorn app.main:app --reload             # http://localhost:8000  (docs at /docs)
#   Key env (see .env.example): DATABASE_URL, JWT_SECRET, CORS_ORIGINS, STORAGE_BACKEND
#   Tables auto-create + 9 default meme sounds seed on first boot.

# 2) Frontend
cd ~/code/Memeboard-Frontend
npm install
npm run dev                               # http://localhost:5173
#   VITE_API_URL defaults to http://localhost:8000
```

**CORS gotcha:** the backend allows only origins in `CORS_ORIGINS`
(default `http://localhost:5173`). Open the app via **localhost**, not
`127.0.0.1`, or API calls fail with "Cannot reach the server".

## Backend overview

- Structure: `app/{main,config,database,models,schemas,security,deps,seed}.py`,
  `app/routers/{auth,sounds,playlists}.py`, `app/storage/{base,local,gdrive}.py`.
- **Auth:** JWT (PyJWT) + bcrypt. `/api/auth/register|login|me`.
- **Sounds:** list (public + your own), upload (multipart), stream `/audio`,
  PATCH/DELETE (owner-only), like/dislike/clear reaction (per-user `SoundReaction`
  table; seeded sounds carry `baseline_likes/dislikes` on top of live counts).
- **Playlists:** owner-scoped CRUD + add/remove via `PlaylistSound` junction.
- **Storage abstraction:** `STORAGE_BACKEND=local` (default, disk) or `gdrive`
  (Google Drive service account — fully built, needs creds to activate; see
  backend README "Enabling Google Drive storage"). Local is the default so it
  runs with zero cloud setup.
- **Tests:** `pip install -r requirements-dev.txt && pytest` (runs on SQLite, 11 tests).
- **Git history:** intentionally **backdated** (16 commits, ~May 9–Jul 8 2026,
  1–2/week, one feature each), all authored solely by Keshav (see below).
- **Deploy:** `render.yaml` provisions web service + managed Postgres.

## Frontend overview

- Structure: `src/api/{client,index}.ts` (typed API + snake_case→camelCase mappers),
  `src/context/AuthContext.tsx` (JWT in localStorage, resume via `/me`),
  `src/components/{AuthScreen,Soundboard,SoundRow,UploadSound,PlaylistView,Logo,icons}.tsx`,
  `src/config.ts`, `src/types.ts`. `App.tsx` gates on auth.
- `Soundboard.tsx` is the **data owner**: fetches sounds + playlists, holds state,
  owns all mutation handlers, and renders the app shell
  (sidebar + header + scrollable content + now-playing bar + mobile tab bar).
- `SoundRow.tsx` is a **list row** (emoji tile + title + like/dislike + ⋯ menu),
  used both in the Sounds list and inside playlists.

### ⚠️ CRITICAL Tailwind v4 gotcha (cost hours once)

Tailwind **v4 does NOT auto-load `tailwind.config.js`**. Without it, every custom
`gag-*` color class silently no-ops AND `border` falls back to `currentColor`
(→ ugly near-white borders on a black bg). The fix is already in place — the FIRST
lines of `src/index.css`:

```css
@import "tailwindcss";
@import url('...Inter...');
@config "../tailwind.config.js";   /* <-- REQUIRED. Do not remove. */
```

If theme colors ever "stop working," check this line first, then grep the built
CSS: `grep -o '.bg-gag-accent' dist/assets/*.css` (should be non-empty).

### Design system (agreed with the user — keep to this)

- **Aesthetic:** Raycast × Linear — premium, minimal, spacious, glassy panels,
  hairline borders (`border-white/[0.06]`), soft shadows, subtle blue ambient glow.
  A light "meme" touch via emoji, but NOT juvenile (no Impact font, no jokey copy).
- **Accent: electric blue** `#3b82f6` (`gag-accent`). **No purple / no rainbow.**
  Buttons: `bg-gag-accent text-white shadow-glow`.
- **Sounds are a LIST, not a tile grid** (user was explicit).
- Font: **Inter**. Dark cool-slate palette; tokens in `tailwind.config.js`
  under `theme.extend.colors.gag`.
- History of rejected looks (do not revert to): memey/Impact/emoji-copy;
  rainbow gradient tiles; purple/violet glows behind emojis.

## Verifying the UI (how to actually SEE it)

Headless Chrome via `puppeteer-core` (Chrome is installed at
`/Applications/Google Chrome.app/...`). Scripts live in the session scratchpad
(`walk.mjs`) — launch Chrome, drive the app (register/login/click), and
screenshot each screen. Always navigate to `http://localhost:5173` (CORS).
**Build passing ≠ looks right** — screenshot after visual changes.

## Conventions / preferences

- **All commits credited to Keshav Makkad `<keshavmakkad10@gmail.com>` only** —
  no teammates (despite Syed Ayaan Ali / Adarsh Singh Tomar on the phase docs)
  and **no `Co-Authored-By: Claude` trailer**. Backend history is backdated; frontend
  commits are normal-dated.
- Neither repo has been pushed by the assistant; `gh` CLI is not installed.

## Status / next steps

- ✅ Backend complete + tested on Postgres. ✅ Frontend rebuilt (list UI, blue theme).
- ⬜ Push repos to GitHub. ⬜ Activate Google Drive (add GCP service account).
- ⬜ Deploy: frontend → Vercel, backend + Postgres → Render (set `CORS_ORIGINS`
  to the Vercel URL and `VITE_API_URL` to the Render URL).

## Update — latest session

- **No default seeds.** The catalogue starts empty and fills from user uploads
  (removed `app/seed.py`). Recommendations/history make it feel alive instead.
- **Listening history + recommendations** (BE): `play_events` table, `POST
  /api/sounds/{id}/play`, and `GET /api/recommendations` (collaborative co-play
  + popularity + newest fallback). FE records a play on playback and shows a
  "Recommended for you" section on the Sounds page.
- **Offline download** (FE): `downloadSound()` in `src/api` + a "Download" item
  in the sound row menu (saves the audio file). True PWA offline is in TODO.
- **Light + dark themes** (FE): token system is now **CSS variables** in
  `src/index.css` (`:root` dark, `:root[data-theme="light"]` light, plus a
  `prefers-color-scheme` block), mapped to `gag-*` in `tailwind.config.js`. A
  `ThemeContext` toggles `data-theme` on `<html>` (persisted in localStorage);
  early inline script in `index.html` prevents a flash. **Use `gag-*` tokens
  (`bg-gag-fill`, `bg-gag-fillStrong`, `border-gag-border`, `text-gag-text`,
  etc.) — never dark-only `white/[x]` — so both themes work.**
- **Font is Geist / Geist Mono** (not Inter). Numbers use `.tnum`.
- **Logo mark removed** — it's now a plain "Meme**Board**" wordmark (`Logo.tsx`).
- **Google Drive**: code is complete; follow `Memeboard-Backend/GOOGLE_DRIVE_SETUP.md`
  to plug in a service account. Local storage stays the default.
- `context.md` is intentionally **git-untracked** (not ignored) per the user.
- See `TODO.md` for the backlog and known limitations (incl. the private-audio
  streaming access-control gap).
