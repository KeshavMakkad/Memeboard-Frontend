import type { ReactNode } from 'react';
import { Lock } from 'lucide-react';
import { useReactions } from '../../hooks/useReactions';
import type { Sound } from '../../types';
import { formatCount, formatTime } from '../../utils/format';
import OwnerLink from './OwnerLink';

interface SoundPadProps {
  sound: Sound;
  /** This sound is loaded in the transport and audibly playing. */
  playing: boolean;
  onFire: () => void;
  onTag?: (tag: string) => void;
  /** Kebab slot (edit / delete / crates). */
  menu?: ReactNode;
}

/**
 * One pad of the drum machine. The top face is the play button; the strip
 * below carries tags and reactions. Lights up volt while it makes noise.
 */
export default function SoundPad({ sound, playing, onFire, onTag, menu }: SoundPadProps) {
  const { toggleLike, toggleDislike } = useReactions();

  const lit = playing;
  const subtle = lit ? 'text-accent-ink/70' : 'text-muted';

  return (
    <article
      aria-label={sound.name}
      className={`chunk chunk-press flex flex-col p-2.5 transition-colors sm:p-3 ${
        lit ? 'bg-volt text-accent-ink' : 'bg-card'
      }`}
    >
      <button
        type="button"
        aria-label={`Play ${sound.name}`}
        onClick={onFire}
        className="mb-2 flex min-h-18 w-full flex-col items-start gap-1.5 text-left sm:min-h-24 sm:gap-2"
      >
        <span aria-hidden className="text-3xl leading-none sm:text-4xl">
          {sound.emoji}
        </span>
        <span className="line-clamp-2 font-display text-sm font-bold leading-snug">
          {sound.name}
        </span>
        <span className={`sticker flex items-center gap-2 ${subtle}`}>
          {lit && (
            <span aria-hidden className="vu">
              <span />
              <span />
              <span />
              <span />
            </span>
          )}
          <span className="tnum">{formatTime((sound.durationMs ?? 0) / 1000)}</span>
          <span className="tnum">{formatCount(sound.playCount)} plays</span>
          {!sound.isPublic && <Lock size={10} aria-label="Private" />}
        </span>
      </button>

      {sound.tags.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-1">
          {sound.tags.slice(0, 3).map((tag) =>
            onTag ? (
              <button
                key={tag}
                type="button"
                onClick={() => onTag(tag)}
                className={`sticker rounded-full border px-1.5 py-0.5 transition-colors ${
                  lit
                    ? 'border-accent-ink/30 text-accent-ink/80 hover:bg-accent-ink/10'
                    : 'border-line text-muted hover:border-edge hover:text-ink'
                }`}
              >
                #{tag}
              </button>
            ) : (
              <span
                key={tag}
                className={`sticker rounded-full border px-1.5 py-0.5 ${
                  lit ? 'border-accent-ink/30 text-accent-ink/80' : 'border-line text-muted'
                }`}
              >
                #{tag}
              </span>
            ),
          )}
        </div>
      )}

      <div className="mt-auto flex items-center gap-1 border-t border-line/60 pt-2">
        <button
          type="button"
          aria-label={sound.userLiked ? `Unlike ${sound.name}` : `Like ${sound.name}`}
          aria-pressed={sound.userLiked}
          onClick={() => toggleLike(sound)}
          className={`tnum flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-extrabold transition-colors ${
            sound.userLiked
              ? 'bg-cyan text-accent-ink'
              : `${subtle} hover:bg-overlay hover:text-ink`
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
          className={`tnum flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-extrabold transition-colors ${
            sound.userDisliked
              ? 'bg-coral text-accent-ink'
              : `${subtle} hover:bg-overlay hover:text-ink`
          }`}
        >
          L <span>{formatCount(sound.dislikes)}</span>
        </button>
        <span className={`ml-auto min-w-0 truncate text-[11px] ${subtle}`}>
          <OwnerLink sound={sound} />
        </span>
        {menu}
      </div>
    </article>
  );
}
