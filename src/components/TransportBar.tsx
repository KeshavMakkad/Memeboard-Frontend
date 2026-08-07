import { motion } from 'framer-motion';
import { Pause, Play, RotateCcw, SkipForward, Volume2, VolumeX } from 'lucide-react';
import type { Player } from '../hooks/usePlayer';
import type { Sound } from '../types';
import { formatCount, formatTime, pluralPlays } from '../utils/format';
import { VuBars } from './ui';

/** Bottom transport: what's loaded, a real seek bar, and playback controls. */
export default function TransportBar({
  sound,
  player,
  onReplay,
  onNext,
}: {
  sound: Sound;
  player: Player;
  /** Restart from zero (counts as a new play). */
  onReplay: () => void;
  onNext: () => void;
}) {
  const { isPlaying, currentTime, duration, volume } = player;

  return (
    <motion.div
      initial={{ y: 64, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: 'spring', duration: 0.45, bounce: 0.15 }}
      className="shrink-0 bg-panel/85 backdrop-blur-xl border-t border-line"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-2.5 pb-2">
        <div className="flex items-center gap-3">
          {/* What's loaded */}
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div
              className={`w-10 h-10 rounded-xl pad-surface border flex items-center justify-center text-lg shrink-0
                ${isPlaying ? 'border-led/70 shadow-led' : 'border-line'}`}
              aria-hidden
            >
              {sound.emoji}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-ink truncate">{sound.name}</div>
              <div className="silkscreen text-faint mt-0.5 flex items-center gap-1.5">
                {isPlaying ? <VuBars className="h-2.5" /> : null}
                <span className="tnum">
                  {isPlaying ? 'playing' : 'paused'} · {pluralPlays(sound.playCount)}
                  {sound.listenerCount > 0 &&
                    ` · ${formatCount(sound.listenerCount)} listener${sound.listenerCount === 1 ? '' : 's'}`}
                </span>
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={onReplay}
              title="Replay from start"
              aria-label="Replay from start"
              className="w-9 h-9 rounded-full flex items-center justify-center text-muted
                         hover:text-ink hover:bg-fill transition"
            >
              <RotateCcw size={16} />
            </button>
            <button
              onClick={player.toggle}
              title={isPlaying ? 'Pause' : 'Play'}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="w-10 h-10 rounded-full flex items-center justify-center bg-led text-ledInk
                         hover:bg-ledStrong active:scale-95 transition"
            >
              {isPlaying ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}
            </button>
            <button
              onClick={onNext}
              title="Next sound"
              aria-label="Next sound"
              className="w-9 h-9 rounded-full flex items-center justify-center text-muted
                         hover:text-ink hover:bg-fill transition"
            >
              <SkipForward size={16} />
            </button>
          </div>

          {/* Volume (desktop) */}
          <div className="hidden md:flex items-center gap-2 shrink-0 w-28">
            <button
              onClick={() => player.setVolume(volume === 0 ? 1 : 0)}
              aria-label={volume === 0 ? 'Unmute' : 'Mute'}
              className="text-muted hover:text-ink transition shrink-0"
            >
              {volume === 0 ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={volume}
              onChange={(e) => player.setVolume(Number(e.target.value))}
              aria-label="Volume"
              className="w-full h-1 accent-led cursor-pointer"
            />
          </div>
        </div>

        {/* Seek row */}
        <div className="flex items-center gap-2.5 mt-1.5">
          <span className="silkscreen text-faint tnum w-9 text-right">{formatTime(currentTime)}</span>
          <input
            type="range"
            min={0}
            max={duration || 0}
            step={0.01}
            value={Math.min(currentTime, duration || 0)}
            onChange={(e) => player.seek(Number(e.target.value))}
            disabled={!duration}
            aria-label="Seek"
            className="flex-1 h-1 accent-led cursor-pointer disabled:cursor-default"
          />
          <span className="silkscreen text-faint tnum w-9">{formatTime(duration)}</span>
        </div>
      </div>
    </motion.div>
  );
}
