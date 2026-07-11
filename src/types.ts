export interface User {
  id: number;
  email: string;
  displayName: string;
  createdAt: string;
}

export interface Sound {
  id: number;
  name: string;
  emoji: string;
  url: string | null;
  source: 'external' | 'upload';
  isPublic: boolean;
  ownerId: number | null;
  likes: number;
  dislikes: number;
  playCount: number;
  listenerCount: number;
  userLiked: boolean;
  userDisliked: boolean;
}

export interface SoundPlayStat {
  sound: Sound;
  plays: number;
}

export interface UserStats {
  totalPlays: number;
  uniqueSounds: number;
  soundsUploaded: number;
  likesGiven: number;
  topSounds: SoundPlayStat[];
}

export interface Playlist {
  id: number;
  name: string;
  isPrivate: boolean;
  ownerId: number;
  soundIds: number[];
}
