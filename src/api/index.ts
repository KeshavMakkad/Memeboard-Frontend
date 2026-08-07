import type {
  DayPlayStat,
  HistoryEntry,
  HomeSection,
  Page,
  Playlist,
  Recommendation,
  Sound,
  Tag,
  User,
  UserProfile,
  UserStats,
  UserSummary,
} from '../types';
import { ApiError, apiFetch, getToken, setToken } from './client';

export { ApiError, getToken, setToken } from './client';

// --- Raw (snake_case) shapes returned by the backend ---

interface RawUser {
  id: number;
  email: string;
  display_name: string;
  bio: string | null;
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
  owner_name: string | null;
  tags: string[];
  duration_ms: number | null;
  likes: number;
  dislikes: number;
  play_count: number;
  listener_count: number;
  user_reaction: number;
}

interface RawPage {
  items: RawSound[];
  total: number;
  limit: number;
  offset: number;
}

interface RawPlaylist {
  id: number;
  name: string;
  is_private: boolean;
  owner_id: number;
  owner_name: string;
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
  bio: r.bio,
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
  ownerName: r.owner_name,
  tags: r.tags,
  durationMs: r.duration_ms,
  likes: r.likes,
  dislikes: r.dislikes,
  playCount: r.play_count,
  listenerCount: r.listener_count,
  userLiked: r.user_reaction === 1,
  userDisliked: r.user_reaction === -1,
});

const mapPage = (r: RawPage): Page<Sound> => ({
  items: r.items.map(mapSound),
  total: r.total,
  limit: r.limit,
  offset: r.offset,
});

const mapPlaylist = (r: RawPlaylist): Playlist => ({
  id: r.id,
  name: r.name,
  isPrivate: r.is_private,
  ownerId: r.owner_id,
  ownerName: r.owner_name,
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

// --- Sounds (paginated catalogue) ---

export type SoundSort = 'new' | 'old' | 'top' | 'likes' | 'trending';

export interface SoundQuery {
  q?: string;
  tag?: string;
  sort?: SoundSort;
  limit?: number;
  offset?: number;
}

export async function listSounds(query: SoundQuery = {}): Promise<Page<Sound>> {
  const params = new URLSearchParams();
  if (query.q) params.set('q', query.q);
  if (query.tag) params.set('tag', query.tag);
  if (query.sort) params.set('sort', query.sort);
  if (query.limit != null) params.set('limit', String(query.limit));
  if (query.offset != null) params.set('offset', String(query.offset));
  const qs = params.toString();
  return mapPage(await apiFetch<RawPage>(`/api/sounds${qs ? `?${qs}` : ''}`));
}

export async function listTags(): Promise<Tag[]> {
  const raw = await apiFetch<{ name: string; sound_count: number }[]>('/api/tags');
  return raw.map((t) => ({ name: t.name, soundCount: t.sound_count }));
}

export async function uploadSound(
  title: string,
  file: File,
  isPublic: boolean,
  emoji?: string,
  tags?: string[],
  durationMs?: number,
): Promise<Sound> {
  const form = new FormData();
  form.append('title', title);
  form.append('is_public', String(isPublic));
  if (emoji) form.append('emoji', emoji);
  if (tags && tags.length > 0) form.append('tags', tags.join(','));
  if (durationMs != null) form.append('duration_ms', String(Math.round(durationMs)));
  form.append('file', file);
  return mapSound(await apiFetch<RawSound>('/api/sounds/upload', { method: 'POST', body: form }));
}

/** Edit one of your own sounds: rename, re-emoji, re-tag, or flip visibility. */
export async function updateSound(
  id: number,
  patch: { title?: string; emoji?: string; isPublic?: boolean; tags?: string[] },
): Promise<Sound> {
  const body: Record<string, unknown> = {};
  if (patch.title !== undefined) body.title = patch.title;
  if (patch.emoji !== undefined) body.emoji = patch.emoji;
  if (patch.isPublic !== undefined) body.is_public = patch.isPublic;
  if (patch.tags !== undefined) body.tags = patch.tags;
  return mapSound(
    await apiFetch<RawSound>(`/api/sounds/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  );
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

/** Where a play started; free-form but keep to the suggested vocabulary. */
export type PlayContext =
  | 'board'
  | 'playlist'
  | 'search'
  | 'recommendation'
  | 'profile'
  | 'liked'
  | 'history'
  | 'home'
  | 'stats';

/** Log a completed listen (feeds play counts, stats, and recommendations). */
export async function recordPlay(
  id: number,
  engagement?: { durationMs?: number; completed?: boolean; context?: PlayContext },
): Promise<void> {
  const body =
    engagement === undefined
      ? undefined
      : JSON.stringify({
          duration_ms:
            engagement.durationMs != null ? Math.round(engagement.durationMs) : undefined,
          completed: engagement.completed,
          context: engagement.context,
        });
  await apiFetch<void>(`/api/sounds/${id}/play`, { method: 'POST', body });
}

/** Private sounds 404 on a bare <audio src>; fetch the bytes with auth
 *  and hand back an object URL instead. */
export async function fetchAudioObjectUrl(url: string): Promise<string> {
  const headers: HeadersInit = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(url, { headers });
  if (!res.ok) throw new ApiError(res.status, 'Could not load this audio.');
  return URL.createObjectURL(await res.blob());
}

// --- Recommendations & home feed ---

interface RawRecommendation {
  sound: RawSound;
  score: number;
  reason: string;
}

export async function listRecommendations(limit = 8): Promise<Recommendation[]> {
  const raw = await apiFetch<RawRecommendation[]>(`/api/recommendations?limit=${limit}`);
  return raw.map((r) => ({ sound: mapSound(r.sound), score: r.score, reason: r.reason }));
}

interface RawHomeSection {
  key: string;
  title: string;
  sounds: RawSound[];
}

export async function fetchHome(): Promise<HomeSection[]> {
  const raw = await apiFetch<{ sections: RawHomeSection[] }>('/api/me/home');
  return raw.sections.map((s) => ({ key: s.key, title: s.title, sounds: s.sounds.map(mapSound) }));
}

// --- Library ---

interface RawHistoryEntry {
  sound: RawSound;
  last_played_at: string;
  play_count: number;
}

export async function fetchHistory(limit = 50): Promise<Page<HistoryEntry>> {
  const raw = await apiFetch<{
    items: RawHistoryEntry[];
    total: number;
    limit: number;
    offset: number;
  }>(`/api/me/history?limit=${limit}`);
  return {
    items: raw.items.map((e) => ({
      sound: mapSound(e.sound),
      lastPlayedAt: e.last_played_at,
      playCount: e.play_count,
    })),
    total: raw.total,
    limit: raw.limit,
    offset: raw.offset,
  };
}

export async function fetchLiked(limit = 100): Promise<Page<Sound>> {
  return mapPage(await apiFetch<RawPage>(`/api/me/liked?limit=${limit}`));
}

// --- Stats ---

interface RawUserStats {
  total_plays: number;
  unique_sounds: number;
  sounds_uploaded: number;
  likes_given: number;
  likes_received: number;
  minutes_listened: number;
  follower_count: number;
  following_count: number;
  top_sounds: { sound: RawSound; plays: number }[];
  top_tags: { tag: string; plays: number }[];
  plays_by_day: { day: string; plays: number }[];
}

/** The signed-in user's listening activity (totals + most-played sounds). */
export async function fetchStats(): Promise<UserStats> {
  const raw = await apiFetch<RawUserStats>('/api/stats/me');
  return {
    totalPlays: raw.total_plays,
    uniqueSounds: raw.unique_sounds,
    soundsUploaded: raw.sounds_uploaded,
    likesGiven: raw.likes_given,
    likesReceived: raw.likes_received,
    minutesListened: raw.minutes_listened,
    followerCount: raw.follower_count,
    followingCount: raw.following_count,
    topSounds: raw.top_sounds.map((t) => ({ sound: mapSound(t.sound), plays: t.plays })),
    topTags: raw.top_tags.map((t) => ({ tag: t.tag, plays: t.plays })),
    playsByDay: raw.plays_by_day satisfies DayPlayStat[],
  };
}

/** Fetch a sound's audio (with auth, for private sounds) and save it to the
 *  device for offline use. */
export async function downloadSound(sound: Sound): Promise<void> {
  if (!sound.url) throw new ApiError(0, 'No audio available to download.');
  const headers: HeadersInit = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(sound.url, { headers });
  if (!res.ok) throw new ApiError(res.status, 'Could not download this sound.');
  const blob = await res.blob();
  const ext = (blob.type.split('/')[1] || 'mp3').replace('mpeg', 'mp3');
  const objectUrl = URL.createObjectURL(blob);
  const safeName = sound.name.replace(/[^\w\s-]/g, '').trim() || 'sound';
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = `${safeName}.${ext}`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(objectUrl);
}

// --- Users & the social graph ---

interface RawUserProfile {
  id: number;
  display_name: string;
  bio: string | null;
  created_at: string;
  sound_count: number;
  follower_count: number;
  following_count: number;
  total_plays: number;
  is_following: boolean;
}

interface RawUserSummary {
  id: number;
  display_name: string;
  bio: string | null;
}

const mapProfile = (r: RawUserProfile): UserProfile => ({
  id: r.id,
  displayName: r.display_name,
  bio: r.bio,
  createdAt: r.created_at,
  soundCount: r.sound_count,
  followerCount: r.follower_count,
  followingCount: r.following_count,
  totalPlays: r.total_plays,
  isFollowing: r.is_following,
});

const mapSummary = (r: RawUserSummary): UserSummary => ({
  id: r.id,
  displayName: r.display_name,
  bio: r.bio,
});

export async function fetchUserProfile(userId: number): Promise<UserProfile> {
  return mapProfile(await apiFetch<RawUserProfile>(`/api/users/${userId}`));
}

/** A user's sounds: public only, unless you're looking at yourself. */
export async function listUserSounds(
  userId: number,
  query: { limit?: number; offset?: number } = {},
): Promise<Page<Sound>> {
  const params = new URLSearchParams();
  if (query.limit != null) params.set('limit', String(query.limit));
  if (query.offset != null) params.set('offset', String(query.offset));
  const qs = params.toString();
  return mapPage(await apiFetch<RawPage>(`/api/users/${userId}/sounds${qs ? `?${qs}` : ''}`));
}

export async function listUserPlaylists(userId: number): Promise<Playlist[]> {
  const raw = await apiFetch<RawPlaylist[]>(`/api/users/${userId}/playlists`);
  return raw.map(mapPlaylist);
}

/** Follow/unfollow both return the fresh profile — use it to reconcile. */
export async function followUser(userId: number): Promise<UserProfile> {
  return mapProfile(
    await apiFetch<RawUserProfile>(`/api/users/${userId}/follow`, { method: 'POST' }),
  );
}

export async function unfollowUser(userId: number): Promise<UserProfile> {
  return mapProfile(
    await apiFetch<RawUserProfile>(`/api/users/${userId}/follow`, { method: 'DELETE' }),
  );
}

export async function fetchFollowers(): Promise<UserSummary[]> {
  const raw = await apiFetch<RawUserSummary[]>('/api/me/followers');
  return raw.map(mapSummary);
}

export async function fetchFollowing(): Promise<UserSummary[]> {
  const raw = await apiFetch<RawUserSummary[]>('/api/me/following');
  return raw.map(mapSummary);
}

/** Edit your own display name and/or bio. */
export async function updateMe(patch: { displayName?: string; bio?: string }): Promise<User> {
  const body: Record<string, unknown> = {};
  if (patch.displayName !== undefined) body.display_name = patch.displayName;
  if (patch.bio !== undefined) body.bio = patch.bio;
  return mapUser(await apiFetch<RawUser>('/api/me', { method: 'PATCH', body: JSON.stringify(body) }));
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

/** Rename a crate and/or flip its privacy. */
export async function updatePlaylist(
  id: number,
  patch: { name?: string; isPrivate?: boolean },
): Promise<Playlist> {
  const body: Record<string, unknown> = {};
  if (patch.name !== undefined) body.name = patch.name;
  if (patch.isPrivate !== undefined) body.is_private = patch.isPrivate;
  return mapPlaylist(
    await apiFetch<RawPlaylist>(`/api/playlists/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  );
}

export async function fetchPlaylist(id: number): Promise<Playlist> {
  return mapPlaylist(await apiFetch<RawPlaylist>(`/api/playlists/${id}`));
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
