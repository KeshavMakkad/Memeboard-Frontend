import type { Playlist, Sound, User, UserStats } from '../types';
import { ApiError, apiFetch, setToken } from './client';

export { ApiError, getToken, setToken } from './client';

// --- Raw (snake_case) shapes returned by the backend ---

interface RawUser {
  id: number;
  email: string;
  display_name: string;
  created_at: string;
}

interface RawSound {
  id: number;
  title: string;
  emoji: string;
  url: string | null;
  source: 'external' | 'upload';
  is_public: boolean;
  owner_id: number | null;
  likes: number;
  dislikes: number;
  play_count: number;
  listener_count: number;
  user_reaction: number;
}

interface RawPlaylist {
  id: number;
  name: string;
  is_private: boolean;
  owner_id: number;
  sound_ids: number[];
}

interface RawToken {
  access_token: string;
  token_type: string;
  user: RawUser;
}

// --- Mappers ---

const mapUser = (r: RawUser): User => ({
  id: r.id,
  email: r.email,
  displayName: r.display_name,
  createdAt: r.created_at,
});

const mapSound = (r: RawSound): Sound => ({
  id: r.id,
  name: r.title,
  emoji: r.emoji,
  url: r.url,
  source: r.source,
  isPublic: r.is_public,
  ownerId: r.owner_id,
  likes: r.likes,
  dislikes: r.dislikes,
  playCount: r.play_count,
  listenerCount: r.listener_count,
  userLiked: r.user_reaction === 1,
  userDisliked: r.user_reaction === -1,
});

const mapPlaylist = (r: RawPlaylist): Playlist => ({
  id: r.id,
  name: r.name,
  isPrivate: r.is_private,
  ownerId: r.owner_id,
  soundIds: r.sound_ids,
});

// --- Auth ---

export interface AuthResult {
  token: string;
  user: User;
}

export async function register(
  email: string,
  displayName: string,
  password: string,
): Promise<AuthResult> {
  const raw = await apiFetch<RawToken>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, display_name: displayName, password }),
  });
  setToken(raw.access_token);
  return { token: raw.access_token, user: mapUser(raw.user) };
}

export async function login(email: string, password: string): Promise<AuthResult> {
  const raw = await apiFetch<RawToken>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  setToken(raw.access_token);
  return { token: raw.access_token, user: mapUser(raw.user) };
}

export async function fetchMe(): Promise<User> {
  return mapUser(await apiFetch<RawUser>('/api/auth/me'));
}

// --- Sounds ---

export async function listSounds(): Promise<Sound[]> {
  const raw = await apiFetch<RawSound[]>('/api/sounds');
  return raw.map(mapSound);
}

export async function uploadSound(
  title: string,
  file: File,
  isPublic: boolean,
): Promise<Sound> {
  const form = new FormData();
  form.append('title', title);
  form.append('is_public', String(isPublic));
  form.append('file', file);
  return mapSound(await apiFetch<RawSound>('/api/sounds/upload', { method: 'POST', body: form }));
}

export async function likeSound(id: number): Promise<Sound> {
  return mapSound(await apiFetch<RawSound>(`/api/sounds/${id}/like`, { method: 'POST' }));
}

export async function dislikeSound(id: number): Promise<Sound> {
  return mapSound(await apiFetch<RawSound>(`/api/sounds/${id}/dislike`, { method: 'POST' }));
}

export async function clearReaction(id: number): Promise<Sound> {
  return mapSound(await apiFetch<RawSound>(`/api/sounds/${id}/reaction`, { method: 'DELETE' }));
}

export async function deleteSound(id: number): Promise<void> {
  await apiFetch<void>(`/api/sounds/${id}`, { method: 'DELETE' });
}

/** Log that the current user played a sound (feeds recommendations). */
export async function recordPlay(id: number): Promise<void> {
  await apiFetch<void>(`/api/sounds/${id}/play`, { method: 'POST' });
}

export async function listRecommendations(limit = 6): Promise<Sound[]> {
  const raw = await apiFetch<RawSound[]>(`/api/recommendations?limit=${limit}`);
  return raw.map(mapSound);
}

// --- Stats ---

interface RawUserStats {
  total_plays: number;
  unique_sounds: number;
  sounds_uploaded: number;
  likes_given: number;
  top_sounds: { sound: RawSound; plays: number }[];
}

/** The signed-in user's listening activity (totals + most-played sounds). */
export async function fetchStats(): Promise<UserStats> {
  const raw = await apiFetch<RawUserStats>('/api/stats/me');
  return {
    totalPlays: raw.total_plays,
    uniqueSounds: raw.unique_sounds,
    soundsUploaded: raw.sounds_uploaded,
    likesGiven: raw.likes_given,
    topSounds: raw.top_sounds.map((t) => ({ sound: mapSound(t.sound), plays: t.plays })),
  };
}

/** Fetch a sound's audio and save it to the device for offline use. */
export async function downloadSound(sound: Sound): Promise<void> {
  if (!sound.url) throw new ApiError(0, 'No audio available to download.');
  const res = await fetch(sound.url);
  if (!res.ok) throw new ApiError(res.status, 'Could not download this sound.');
  const blob = await res.blob();
  const ext = (blob.type.split('/')[1] || 'mp3').replace('mpeg', 'mp3');
  const safeName = sound.name.replace(/[^\w\s-]/g, '').trim() || 'sound';
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = `${safeName}.${ext}`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(objectUrl);
}

// --- Playlists ---

export async function listPlaylists(): Promise<Playlist[]> {
  const raw = await apiFetch<RawPlaylist[]>('/api/playlists');
  return raw.map(mapPlaylist);
}

export async function createPlaylist(name: string, isPrivate = false): Promise<Playlist> {
  const raw = await apiFetch<RawPlaylist>('/api/playlists', {
    method: 'POST',
    body: JSON.stringify({ name, is_private: isPrivate }),
  });
  return mapPlaylist(raw);
}

export async function deletePlaylist(id: number): Promise<void> {
  await apiFetch<void>(`/api/playlists/${id}`, { method: 'DELETE' });
}

export async function addSoundToPlaylist(playlistId: number, soundId: number): Promise<Playlist> {
  const raw = await apiFetch<RawPlaylist>(`/api/playlists/${playlistId}/sounds`, {
    method: 'POST',
    body: JSON.stringify({ sound_id: soundId }),
  });
  return mapPlaylist(raw);
}

export async function removeSoundFromPlaylist(
  playlistId: number,
  soundId: number,
): Promise<Playlist> {
  const raw = await apiFetch<RawPlaylist>(`/api/playlists/${playlistId}/sounds/${soundId}`, {
    method: 'DELETE',
  });
  return mapPlaylist(raw);
}
