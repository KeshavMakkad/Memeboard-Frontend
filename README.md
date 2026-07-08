# MemeBoard – Frontend

A Spotify-inspired meme soundboard built with **React 19, TypeScript, Vite, and
Tailwind CSS**. This is the web client; it talks to the
[MemeBoard API](https://github.com/KeshavMakkad/Memeboard-Backend) (FastAPI +
PostgreSQL) for auth, sounds, uploads, reactions, and playlists.

## Features

- 🔐 Account sign-up / login (JWT), with sessions that persist across reloads
- 🔊 Interactive soundboard with instant playback and a now-playing bar
- 🔍 Live search across sounds and playlists
- 👍 / 👎 Per-user likes and dislikes (toggleable)
- ⬆️ Upload your own sounds as **public** or **private**
- 📋 Create playlists and add/remove sounds
- 🗑️ Delete your own uploads
- 🎭 Meme-styled dark UI with gradients and animations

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
│   ├── client.ts        # fetch wrapper (auth header, error normalization)
│   └── index.ts         # typed API calls + response mappers
├── context/
│   └── AuthContext.tsx  # auth state (login/register/logout, token persistence)
├── components/
│   ├── AuthScreen.tsx   # login / register
│   ├── Soundboard.tsx   # main shell + data owner
│   ├── SoundRow.tsx     # sound card (play, react, context menu)
│   ├── UploadSound.tsx  # upload form with visibility toggle
│   └── PlaylistView.tsx # playlist management
├── config.ts            # env-derived config
├── types.ts             # shared types
└── App.tsx              # auth gate
```

## Tech stack

- **React 19** + **TypeScript**
- **Vite 7** build tooling
- **Tailwind CSS v4** styling

## Deployment

Deploys cleanly to Vercel/Netlify. Set `VITE_API_URL` to your deployed API URL
and add that frontend origin to the backend's `CORS_ORIGINS`.
