# MemeBoard – Frontend

A soundboard for cursed 3-second audio, dressed like a real music app. The
chassis is Spotify-clean — left nav, home shelves, dense catalogue rows, a
transport bar that never leaves the bottom of the screen — and the personality
is pure arcade: volt-yellow pads with hard offset shadows that physically punch
down when you fire them.

Built with **React 19, TypeScript, Vite 7, Tailwind CSS v4, React Router,
Framer Motion, and lucide-react**. Talks to the
[MemeBoard API](https://github.com/KeshavMakkad/Memeboard-Backend) (FastAPI +
PostgreSQL) for auth, sounds, uploads, reactions, crates, stats, and the
social graph. No component library — every control is hand-built.

## The design

"Volt Arcade": an ink chassis (`#0B0C10`) or paper (`#F4F3EE`) with three loud
accents — volt yellow, hot coral, cyan — 2px edges, hard shadows, stepped VU
meters, and UPPERCASE sticker microcopy. Type is Bricolage Grotesque for
display and Instrument Sans for UI, both self-hosted. Light and dark are
designed separately (light gets black chart bars and black edges; dark gets
white edges and volt bars), and `prefers-reduced-motion` switches the motion
off.

## Features

- 🔐 Email/password sign-up and login (JWT), sessions survive reloads
- 🎛️ The board: a wall of pads — tap to fire, lit pad + VU while playing
- ⏯️ Docked transport: play/pause, replay, next-in-queue, a real seek bar,
  volume/mute — usable across every page, compact on mobile
- 🏠 Server-composed home shelves with the recommender's per-sound reasons
  ("Because you like \"sfx\"") stitched on as cyan stickers
- 🔍 Server-side search, tag chips (case-sensitive, sent exactly as the API
  returns them), and sorts: trending / new / goated / beloved / mine
- ⬆️ Drag-and-drop upload (mp3/wav/ogg/m4a, 10 MB) with tags, a pad emoji,
  public/private visibility, and client-side duration probing
- ✏️ Edit your sounds (rename, re-emoji, re-tag, flip visibility), delete them
- 👍 W / L reactions with optimistic counts and toggle-off
- 📦 Crates (playlists): create, rename, privacy, add from any sound's ⋯ menu,
  run a whole crate through the queue
- 📚 Library: recently blasted + certified Ws
- 📈 Receipts: eight stat tiles, a 30-day activity chart, heavy rotation, and
  your top tags (deep-linked to the board's tag filter)
- 👥 Creator profiles: click any owner name → bio, counts, their sounds and
  crates, follow/unfollow; edit your own display name and bio; see your
  followers and who you follow
- 🎧 Engagement telemetry on every listen (duration, completed, surface) —
  feeds recommendations and stats; private audio streams through an
  authorized blob URL
- 🌗 Light/dark themes, keyboard operability, visible focus, skeleton loading
  states, and error/empty states with actual personality

## Quick start

You need the backend running first (see its README). Then:

```bash
npm install
npm run dev          # http://localhost:5173
```

### Configuration

| Variable | Default | Description |
| -------- | ------- | ----------- |
| `VITE_API_URL` | `http://localhost:8000` | Base URL of the MemeBoard API |

## Testing

An end-to-end Playwright suite drives the real app against the real API as one
continuous user session: sign-up, uploads (public + private, with tag
verification), playback with seek-position assertions, ranged-request (206)
checks, search, tag filtering, like toggles, crate lifecycle, library, stats,
follow/unfollow, edit/delete, cross-user visibility of private sounds, session
persistence, and logout — while asserting **zero failed API calls and zero
console errors** across the whole run.

```bash
npx playwright install chromium   # once
npm run test:e2e                  # backend on :8000 required; starts Vite itself
```

## Project structure

```
src/
├── api/
│   ├── client.ts               # fetch wrapper (auth header, error normalization)
│   └── index.ts                # typed API calls + snake_case→camelCase mappers
├── context/
│   ├── AuthContext.tsx         # session state, token persistence
│   ├── ThemeContext.tsx        # light/dark, persisted, pre-paint applied
│   ├── PlayerContext.tsx       # the one shared audio element + queue + telemetry
│   ├── SoundStoreContext.tsx   # broadcast of sound patches/deletes across views
│   └── ToastContext.tsx        # toasts
├── hooks/
│   ├── useReactions.ts         # optimistic W/L toggles with rollback
│   ├── useResolveSounds.ts     # id → Sound resolution for crates
│   └── useDebounced.ts
├── components/
│   ├── chrome/                 # AppShell (sidebar / tabs), TransportBar
│   ├── sound/                  # SoundPad, SoundRow, ShelfCard, SoundMenu, OwnerLink
│   ├── modals/                 # Upload, EditSound, EditProfile, CratePicker
│   ├── EmojiPicker.tsx, TagsInput.tsx, Logo.tsx
│   └── ui.tsx                  # Button, Chip, Modal, Skeleton, EmptyState, …
├── views/                      # Home, Board, Crates, CrateDetail, Library, Stats, Profile, Auth
├── utils/                      # format helpers, tag parsing
├── index.css                   # the whole design system (Tailwind v4 CSS-first tokens)
└── App.tsx                     # providers + router + auth gate
e2e/                            # Playwright suite + WAV synthesizer
```

## Tech stack

- **React 19** + **TypeScript**
- **Vite 7** build tooling
- **Tailwind CSS v4**, CSS-first: all tokens in `index.css`, no config file
- **React Router 7** for pages (`/board`, `/crates/:id`, `/u/:id`, …)
- **Framer Motion** animations, **lucide-react** icons
- **Playwright** end-to-end tests

## Deployment

Deploys cleanly to Vercel/Netlify. Set `VITE_API_URL` to your deployed API URL
and add that frontend origin to the backend's `CORS_ORIGINS`.
