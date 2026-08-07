import { type ReactNode } from 'react';
import { Heart, Lock, Play } from 'lucide-react';
import type { PlayContext } from '../api';
import type { Playlist, Sound } from '../types';
import { formatCount, pluralPlays } from '../utils/format';
import type { SoundActions } from './soundActions';
import SoundMenu from './SoundMenu';
import { VuBars } from './ui';

/**
 * Compact row used where scanning beats tapping (playlists, library).
 * The row itself plays; like/menu/trailing controls sit on the right.
 */
export default function SoundListRow({
  sound,
  playlists,
  isActive,
  isPlaying,
  isOwner,
  actions,
  playContext = 'playlist',
  subtitle,
  trailing,
}: {
  sound: Sound;
  playlists: Playlist[];
  isActive: boolean;
  isPlaying: boolean;
  isOwner: boolean;
  actions: SoundActions;
  playContext?: PlayContext;
  /** Custom meta line (e.g. "played 4× · yesterday"); defaults to plays + owner. */
  subtitle?: string;
  /** Extra control on the far right (e.g. remove-from-playlist). */
  trailing?: ReactNode;
}) {
  const defaultSubtitle = [
    pluralPlays(sound.playCount),
    sound.ownerName ? `by ${sound.ownerName}` : null,
    sound.tags.length > 0 ? sound.tags.map((t) => `#${t}`).join(' ') : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div
      className={`group flex items-center gap-3 px-2.5 py-2 rounded-xl border transition cursor-pointer
        ${isActive ? 'border-led/50 bg-led/5' : 'border-transparent hover:bg-fill'}`}
      onClick={() => actions.play(sound, playContext)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          actions.play(sound, playContext);
        }
      }}
      aria-label={`Play ${sound.name}`}
    >
      {/* Emoji tile doubles as play indicator */}
      <div
        className={`relative w-10 h-10 rounded-lg pad-surface border flex items-center justify-center text-lg shrink-0
          ${isActive ? 'border-led/60' : 'border-line'}`}
      >
        {isPlaying ? <VuBars /> : <span aria-hidden>{sound.emoji}</span>}
        {!isPlaying && (
          <span
            className="absolute inset-0 rounded-lg bg-panel/85 hidden lg:group-hover:flex items-center justify-center text-ink"
            aria-hidden
          >
            <Play size={14} fill="currentColor" />
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-sm font-semibold text-ink truncate">{sound.name}</span>
          {!sound.isPublic && <Lock size={11} className="text-faint shrink-0" aria-label="Private" />}
        </div>
        <div className="silkscreen text-faint mt-0.5 tnum truncate">
          {subtitle ?? defaultSubtitle}
        </div>
      </div>

      <button
        onClick={(e) => {
          e.stopPropagation();
          actions.like(sound);
        }}
        aria-label={sound.userLiked ? `Unlike ${sound.name}` : `Like ${sound.name}`}
        aria-pressed={sound.userLiked}
        className={`flex items-center gap-1 px-1.5 py-1 rounded-lg text-xs font-mono transition shrink-0
          ${sound.userLiked ? 'text-led' : 'text-faint hover:text-ink hover:bg-fill2'}`}
      >
        <Heart size={13} fill={sound.userLiked ? 'currentColor' : 'none'} />
        <span className="tnum">{formatCount(sound.likes)}</span>
      </button>

      <div onClick={(e) => e.stopPropagation()} className="shrink-0 flex items-center gap-1">
        <SoundMenu sound={sound} playlists={playlists} isOwner={isOwner} actions={actions} />
        {trailing}
      </div>
    </div>
  );
}
