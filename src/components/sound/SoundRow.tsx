import type { ReactNode } from 'react';
import { Lock } from 'lucide-react';
import { useReactions } from '../../hooks/useReactions';
import type { Sound } from '../../types';
import { formatCount, formatTime } from '../../utils/format';
import OwnerLink from './OwnerLink';

interface SoundRowProps {
  sound: Sound;
  playing: boolean;
  onFire: () => void;
  /** Extra control on the far right (e.g. remove-from-crate). */
  trailing?: ReactNode;
  menu?: ReactNode;
  /** Line under the title instead of the owner (e.g. "played 3× · 2h ago"). */
  subtitle?: string;
}

/** Dense catalogue row — library, crates, profiles. Tap the face to fire. */
export default function SoundRow({
  sound,
  playing,
  onFire,
  trailing,
  menu,
  subtitle,
}: SoundRowProps) {
  const { toggleLike, toggleDislike } = useReactions();

  return (
    <div
      data-sound-row={sound.name}
      className={`group flex items-center gap-3 rounded-lg px-2 py-2 transition-colors ${
        playing ? 'bg-volt/15' : 'hover:bg-overlay'
      }`}
    >
      <button
        type="button"
        aria-label={`Play ${sound.name}`}
        onClick={onFire}
        className={`chunk chunk-press flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-xl shadow-hard-sm ${
          playing ? 'bg-volt' : 'bg-card'
        }`}
      >
        <span aria-hidden>{sound.emoji}</span>
      </button>
      <div className="min-w-0 flex-1">
        {/* Duplicate trigger for the big hit area; the tile is the tab stop. */}
        <button
          type="button"
          tabIndex={-1}
          aria-hidden
          onClick={onFire}
          className="flex max-w-full items-center gap-1.5 text-left text-sm font-bold"
        >
          <span className="truncate">{sound.name}</span>
          {playing && (
            <span className="vu shrink-0 text-volt">
              <span />
              <span />
              <span />
              <span />
            </span>
          )}
          {!sound.isPublic && <Lock size={11} className="shrink-0 text-muted" />}
        </button>
        <span className="block truncate text-xs text-muted">
          {subtitle ?? <OwnerLink sound={sound} />}
        </span>
      </div>

      {/* Tags — desktop garnish */}
      <span className="hidden max-w-48 shrink-0 gap-1 overflow-hidden lg:flex">
        {sound.tags.slice(0, 2).map((t) => (
          <span key={t} className="sticker rounded-full border border-line px-1.5 py-0.5 text-muted">
            #{t}
          </span>
        ))}
      </span>

      <span className="sticker tnum hidden w-20 shrink-0 text-right text-faint sm:inline">
        {formatCount(sound.playCount)} plays
      </span>
      <span className="sticker tnum w-10 shrink-0 text-right text-faint">
        {formatTime((sound.durationMs ?? 0) / 1000)}
      </span>

      <button
        type="button"
        aria-label={sound.userLiked ? `Unlike ${sound.name}` : `Like ${sound.name}`}
        aria-pressed={sound.userLiked}
        onClick={() => toggleLike(sound)}
        className={`tnum flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-extrabold transition-colors ${
          sound.userLiked ? 'bg-cyan text-accent-ink' : 'text-muted hover:bg-overlay hover:text-ink'
        }`}
      >
        W <span>{formatCount(sound.likes)}</span>
      </button>
      <button
        type="button"
        aria-label={
          sound.userDisliked ? `Remove dislike from ${sound.name}` : `Dislike ${sound.name}`
        }
        aria-pressed={sound.userDisliked}
        onClick={() => toggleDislike(sound)}
        className={`tnum hidden shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-extrabold transition-colors sm:flex ${
          sound.userDisliked
            ? 'bg-coral text-accent-ink'
            : 'text-muted hover:bg-overlay hover:text-ink'
        }`}
      >
        L <span>{formatCount(sound.dislikes)}</span>
      </button>

      {menu}
      {trailing}
    </div>
  );
}
