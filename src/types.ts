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
  userLiked: boolean;
  userDisliked: boolean;
}

export interface Playlist {
  id: number;
  name: string;
  isPrivate: boolean;
  ownerId: number;
  soundIds: number[];
}
