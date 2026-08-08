import type { Sound } from '../../types';
import { formatCount } from '../../utils/format';

interface ShelfCardProps {
  sound: Sound;
  /** The server's pitch for why this is here — pure personality, show it. */
  reason?: string;
  playing: boolean;
  onFire: () => void;
}

/** One card on a home shelf: a big pressable emoji tile. */
export default function ShelfCard({ sound, reason, playing, onFire }: ShelfCardProps) {
  return (
    <div className="w-28 shrink-0 snap-start sm:w-36">
      <button
        type="button"
        aria-label={`Play ${sound.name}`}
        onClick={onFire}
        className={`chunk chunk-press relative flex aspect-square w-full items-center justify-center text-4xl transition-colors sm:text-5xl ${
          playing ? 'bg-volt' : 'bg-card hover:bg-overlay'
        }`}
      >
        <span aria-hidden>{sound.emoji}</span>
        {playing && (
          <span aria-hidden className="vu absolute bottom-2 right-2 text-accent-ink">
            <span />
            <span />
            <span />
            <span />
          </span>
        )}
      </button>
      <p className="mt-2 truncate text-sm font-bold" title={sound.name}>
        {sound.name}
      </p>
      <p className="sticker tnum text-faint">{formatCount(sound.playCount)} plays</p>
      {reason && <p className="sticker mt-1 line-clamp-2 normal-case text-cyan-text">{reason}</p>}
    </div>
  );
}
