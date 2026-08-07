export interface User {
  id: number;
  email: string;
  displayName: string;
  bio: string | null;
  createdAt: string;
}

/** Public profile of any user, incl. whether the caller follows them. */
export interface UserProfile {
  id: number;
  displayName: string;
  bio: string | null;
  createdAt: string;
  soundCount: number;
  followerCount: number;
  followingCount: number;
  totalPlays: number;
  isFollowing: boolean;
}

/** Compact user row for follower/following lists. */
export interface UserSummary {
  id: number;
  displayName: string;
  bio: string | null;
}

export interface Sound {
  id: number;
  name: string;
  emoji: string;
  url: string | null;
  source: 'external' | 'upload';
  isPublic: boolean;
  ownerId: number | null;
  ownerName: string | null;
  tags: string[];
  durationMs: number | null;
  likes: number;
  dislikes: number;
  playCount: number;
  listenerCount: number;
  userLiked: boolean;
  userDisliked: boolean;
}

/** Paginated envelope used by every sound listing endpoint. */
export interface Page<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

export interface Recommendation {
  sound: Sound;
  score: number;
  /** Human-readable, e.g. 'Because you like "dank"' — shown under the card. */
  reason: string;
}

export interface Tag {
  name: string;
  soundCount: number;
}

export interface HistoryEntry {
  sound: Sound;
  lastPlayedAt: string;
  playCount: number; // the caller's own plays of this sound
}

/** One shelf of the server-composed home feed. */
export interface HomeSection {
  key: string;
  title: string;
  sounds: Sound[];
}

export interface SoundPlayStat {
  sound: Sound;
  plays: number;
}

export interface TagPlayStat {
  tag: string;
  plays: number;
}

export interface DayPlayStat {
  day: string; // ISO date
  plays: number;
}

export interface UserStats {
  totalPlays: number;
  uniqueSounds: number;
  soundsUploaded: number;
  likesGiven: number;
  likesReceived: number;
  minutesListened: number;
  followerCount: number;
  followingCount: number;
  topSounds: SoundPlayStat[];
  topTags: TagPlayStat[];
  playsByDay: DayPlayStat[];
}

export interface Playlist {
  id: number;
  name: string;
  isPrivate: boolean;
  ownerId: number;
  ownerName: string;
  soundIds: number[];
}
