/**
 * Mock Backend Service
 */

import type { Sound, Playlist } from '../types';

let nextSoundId = 10;
let nextPlaylistId = 1;

let sounds: Sound[] = [
  { id: 1, name: 'Bruh 💀', emoji: '💀', url: 'https://www.myinstants.com/media/sounds/movie_1.mp3', likes: 342, dislikes: 12, userLiked: false, userDisliked: false },
  { id: 2, name: 'Oof (roblox death)', emoji: '⚰️', url: 'https://www.myinstants.com/media/sounds/roblox-death-sound_1.mp3', likes: 891, dislikes: 23, userLiked: false, userDisliked: false },
  { id: 3, name: 'SHEEEESH', emoji: '🥶', url: 'https://www.myinstants.com/media/sounds/wow.mp3', likes: 567, dislikes: 8, userLiked: false, userDisliked: false },
  { id: 4, name: 'Vine Boom', emoji: '💥', url: 'https://www.myinstants.com/media/sounds/nice-one.mp3', likes: 1204, dislikes: 31, userLiked: false, userDisliked: false },
  { id: 5, name: 'Nah 💀 im dead', emoji: '☠️', url: 'https://www.myinstants.com/media/sounds/nope_2.mp3', likes: 445, dislikes: 19, userLiked: false, userDisliked: false },
  { id: 6, name: 'YEET 🚀', emoji: '🚀', url: 'https://www.myinstants.com/media/sounds/yeet.mp3', likes: 723, dislikes: 15, userLiked: false, userDisliked: false },
  { id: 7, name: 'Stonks only go up', emoji: '📈', url: 'https://www.myinstants.com/media/sounds/stonks.mp3', likes: 988, dislikes: 42, userLiked: false, userDisliked: false },
  { id: 8, name: 'Bonk (go to jail)', emoji: '🔨', url: 'https://www.myinstants.com/media/sounds/bonk.mp3', likes: 654, dislikes: 27, userLiked: false, userDisliked: false },
  { id: 9, name: 'AMOGUS 📮', emoji: '📮', url: 'https://www.myinstants.com/media/sounds/among-us-role-reveal.mp3', likes: 1337, dislikes: 69, userLiked: false, userDisliked: false },
];

let playlists: Playlist[] = [];

const uploadEmojis = ['🎤', '🎧', '🎶', '🔊', '🎸', '🥁', '🎺', '🎹', '🪇', '📢'];

export function getSounds(): Sound[] {
  return [...sounds];
}

export function addSound(title: string, file: File): Sound {
  const newSound: Sound = {
    id: nextSoundId++,
    name: title,
    emoji: uploadEmojis[Math.floor(Math.random() * uploadEmojis.length)],
    url: URL.createObjectURL(file),
    likes: 0,
    dislikes: 0,
    userLiked: false,
    userDisliked: false,
  };
  sounds = [...sounds, newSound];
  return newSound;
}

/** Like a sound — only if not already liked. If previously disliked, undo dislike. */
export function likeSound(soundId: number): void {
  sounds = sounds.map((s) => {
    if (s.id !== soundId || s.userLiked) return s;
    return {
      ...s,
      likes: s.likes + 1,
      dislikes: s.userDisliked ? s.dislikes - 1 : s.dislikes,
      userLiked: true,
      userDisliked: false,
    };
  });
}

/** Dislike a sound — only if not already disliked. If previously liked, undo like. */
export function dislikeSound(soundId: number): void {
  sounds = sounds.map((s) => {
    if (s.id !== soundId || s.userDisliked) return s;
    return {
      ...s,
      dislikes: s.dislikes + 1,
      likes: s.userLiked ? s.likes - 1 : s.likes,
      userDisliked: true,
      userLiked: false,
    };
  });
}

export function getPlaylists(): Playlist[] {
  return [...playlists];
}

export function createPlaylist(name: string): Playlist {
  const newPlaylist: Playlist = {
    id: nextPlaylistId++,
    name,
    soundIds: [],
  };
  playlists = [...playlists, newPlaylist];
  return newPlaylist;
}

export function addSoundToPlaylist(playlistId: number, soundId: number): void {
  playlists = playlists.map((p) =>
    p.id === playlistId && !p.soundIds.includes(soundId)
      ? { ...p, soundIds: [...p.soundIds, soundId] }
      : p,
  );
}

export function removeSoundFromPlaylist(playlistId: number, soundId: number): void {
  playlists = playlists.map((p) =>
    p.id === playlistId
      ? { ...p, soundIds: p.soundIds.filter((id) => id !== soundId) }
      : p,
  );
}
