# MemeBoard — TODO

Backlog for later. Grouped by suggested features and known bugs/limitations.
(FE = frontend repo, BE = backend repo.)

## Suggested features

- [ ] **Keyboard hotkeys** (FE) — bind number/letter keys to play sounds; the
      classic "soundboard" experience. Big value, low effort.
- [ ] **True offline mode / PWA** (FE) — add a service worker + manifest and
      cache played/downloaded sounds so they play with no network. (Today's
      "Download" only saves the file to disk.)
- [ ] **Waveform + duration** (FE/BE) — show a waveform and clip length per
      sound; a seek bar in the now-playing bar.
- [ ] **Volume control** (FE) — volume slider / mute in the player.
- [ ] **Discovery / public feed** (BE/FE) — browse trending & new public sounds
      from other users; a dedicated "Explore" view.
- [ ] **Tags / categories** (BE/FE) — categorize sounds; power content-based
      recommendations and filtering.
- [ ] **Smarter recommendations** (BE) — blend content signals (tags, title
      similarity) with the current co-play/popularity model; add "trending".
- [ ] **Play counts on sounds** (BE/FE) — surface how many times a sound was
      played (data already exists in `play_events`).
- [ ] **Share links** (FE/BE) — shareable URL for a sound or public playlist.
- [ ] **Drag-to-reorder** playlist sounds (FE) — and persist an explicit order
      column instead of relying on `added_at`.
- [ ] **Custom emoji / cover** on upload (FE/BE) — let users pick the emoji
      instead of a random one.
- [ ] **Profile page** (FE/BE) — display name / avatar / your uploads.
- [ ] **Admin moderation** (BE) — the "Administrators" role from the phase docs
      (report/hide public content).
- [ ] **Password reset + email verification** (BE) — real account recovery.

## Known bugs / limitations

- [ ] **Private audio isn't access-controlled at the stream endpoint** (BE) —
      `GET /api/sounds/{id}/audio` serves by id without checking visibility, so a
      private sound is streamable if its id is guessed. Visibility is enforced on
      listing only. Needs a signed-URL or token-on-stream approach (the browser
      `<audio>` tag can't send the JWT easily).
- [ ] **No true offline** (FE) — see PWA feature above.
- [ ] **Playlist order edge case** (BE) — ordering uses `added_at`; on SQLite,
      same-second inserts can tie (Postgres is fine). Add an explicit order column.
- [ ] **No pagination** (BE/FE) — `/api/sounds` returns everything; fine for now,
      will need paging as the catalogue grows.
- [ ] **No rate limiting** (BE) — uploads/auth are unthrottled.
- [ ] **Recommendations cold start is shallow** (BE) — with few users it falls
      back to "newest public", which is reasonable but not personalized.
- [ ] **Google Drive not active by default** (BE) — local disk is the default;
      follow `Memeboard-Backend/GOOGLE_DRIVE_SETUP.md` to switch to Drive. Local
      uploads don't auto-migrate when you switch.
- [ ] **Upload size/type validation is basic** (BE) — 10 MB cap + extension/mime
      check; no deep audio validation or virus scanning.
