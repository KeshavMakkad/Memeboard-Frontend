export interface Sound {
  id: number;
  name: string;
  emoji: string;
  url: string;
  likes: number;
  dislikes: number;
  userLiked: boolean;
  userDisliked: boolean;
}

export interface Playlist {
  id: number;
  name: string;
  soundIds: number[];
}
