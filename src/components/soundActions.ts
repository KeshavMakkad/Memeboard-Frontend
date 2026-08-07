import type { PlayContext } from '../api';
import type { Sound } from '../types';

/** Everything a pad or list row can do to a sound; implemented in AppShell. */
export interface SoundActions {
  /** `context` tells the backend where the listen started (engagement data). */
  play: (sound: Sound, context?: PlayContext) => void;
  like: (sound: Sound) => void;
  dislike: (sound: Sound) => void;
  download: (sound: Sound) => void;
  /** Open the edit modal (owner only). */
  edit: (sound: Sound) => void;
  /** Delete the sound (owner only). */
  remove: (sound: Sound) => void;
  addToPlaylist: (playlistId: number, soundId: number) => void;
}
