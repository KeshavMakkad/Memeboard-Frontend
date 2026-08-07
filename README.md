# MemeBoard – Frontend

A meme soundboard with drum-machine pads, neon-green gradients, and a real
transport bar — built with **React 19, TypeScript, Vite, Tailwind CSS, and
Framer Motion**. This is the web client; it talks to the
[MemeBoard API](https://github.com/KeshavMakkad/Memeboard-Backend) (FastAPI +
PostgreSQL) for auth, sounds, uploads, reactions, playlists, and the social
graph.

## Features

- 🔐 Account sign-up / login (JWT), with sessions that persist across reloads
- 🎛️ Pad-grid soundboard: tap a pad to fire the sound, lit pad + VU bars while playing
- ⏯️ Transport bar with a real seek bar, pause/resume, replay, next, and volume
- 🏠 Server-composed home shelves (jump back in, made for you, trending, new)
  with per-sound recommendation reasons
- 🔍 Server-side search + tag chips + trending/new/goated/beloved sorting,
  paginated with "load more"
- 🏷️ Tag sounds on upload/edit (max 5); client probes and reports audio duration
- 📈 Engagement telemetry: every listen reports how long, completed, and from
  which surface (board/search/playlist/…) — feeds recommendations + stats
- 👍 / 👎 Per-user likes and dislikes (toggleable)
- ⬆️ Upload sounds (drag & drop) with a pad emoji and **public/private**
  visibility; private audio streams through an authorized blob URL
- ✏️ Edit your own sounds: rename, re-emoji, re-tag, flip visibility
- 📚 Library: recently played history + liked sounds
- 📋 Playlists ("crates") with compact list rows
- 📊 Stats: eight-tile receipts, 30-day activity chart, heavy rotation, top tags
- 🌗 Light / dark themes

## Quick start

You need the backend running first (see its README). Then:

```bash
npm install
cp .env.example .env    # optional; defaults to http://localhost:8000
npm run dev
```

Open **http://localhost:5173**.

### Configuration

| Variable | Default | Description |
| -------- | ------- | ----------- |
| `VITE_API_URL` | `http://localhost:8000` | Base URL of the MemeBoard API |

## Project structure

```
src/
├── api/
│   ├── client.ts           # fetch wrapper (auth header, error normalization)
│   └── index.ts            # typed API calls + response mappers
├── context/
│   ├── AuthContext.tsx     # auth state (login/register/logout, token persistence)
│   └── ThemeContext.tsx    # light/dark theme persistence
├── hooks/
│   └── usePlayer.ts        # shared <audio> element: play/seek/volume/progress
├── components/
│   ├── AuthScreen.tsx      # login / register with the pad-wall marketing panel
│   ├── AppShell.tsx        # nav rail, data owner, toasts, modals, transport
│   ├── BoardView.tsx       # search/sort/filter + recommended strip + pad grid
│   ├── SoundPad.tsx        # one drum-machine pad
│   ├── SoundListRow.tsx    # compact row (playlists, dense lists)
│   ├── SoundMenu.tsx       # ⋯ popover (dislike, download, playlists, edit, delete)
│   ├── PlaylistsView.tsx   # crate management
│   ├── LibraryView.tsx     # history + liked tabs
│   ├── StatsView.tsx       # receipts, 30-day chart, heavy rotation, top tags
│   ├── TransportBar.tsx    # bottom transport with live seek bar
│   ├── UploadModal.tsx     # drag-and-drop upload with tags + emoji picker
│   ├── EditSoundModal.tsx  # owner-only sound editor
│   ├── EmojiPicker.tsx     # curated meme-emoji grid
│   ├── TagsInput.tsx       # comma-separated tags with chip preview
│   └── ui.tsx              # Modal, Switch, VuBars, LedDot, EmptyState
├── config.ts               # env-derived config
├── types.ts                # shared types
└── App.tsx                 # auth gate
```

## Tech stack

- **React 19** + **TypeScript**
- **Vite 7** build tooling
- **Tailwind CSS v4** styling (console tokens via CSS variables)
- **Framer Motion** animations, **lucide-react** icons

## Deployment

Deploys cleanly to Vercel/Netlify. Set `VITE_API_URL` to your deployed API URL
and add that frontend origin to the backend's `CORS_ORIGINS`.
