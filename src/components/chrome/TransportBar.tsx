import { motion, useReducedMotion } from 'framer-motion';
import {
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { usePlayer } from '../../context/PlayerContext';
import { formatTime } from '../../utils/format';
import OwnerLink from '../sound/OwnerLink';
import { IconButton } from '../ui';

function Vu() {
  return (
    <span aria-hidden className="vu text-volt">
      <span />
      <span />
      <span />
      <span />
    </span>
  );
}

/**
 * The dock. Always present, never interrupts navigation. Sits above the
 * tab bar on mobile, flush with the bottom on desktop.
 */
export default function TransportBar() {
  const player = usePlayer();
  const reducedMotion = useReducedMotion();
  const { current, isPlaying } = player;

  const disabled = !current;

  return (
    <footer
      aria-label="Player"
      data-testid="transport"
      className="fixed inset-x-0 bottom-14 z-30 border-t-2 border-line bg-surface md:bottom-0"
    >
      {/* Seek strip along the top edge. */}
      <input
        type="range"
        aria-label="Seek"
        data-testid="seek"
        min={0}
        max={player.duration || 0}
        step={0.01}
        value={Math.min(player.currentTime, player.duration || 0)}
        onChange={(e) => player.seek(Number(e.target.value))}
        disabled={disabled}
        className="absolute -top-[7px] left-0 h-3 w-full cursor-pointer appearance-auto accent-volt disabled:cursor-default disabled:opacity-0"
      />

      <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-3 sm:gap-3 sm:px-4 md:h-20">
        {/* What's playing */}
        <motion.span
          aria-hidden
          animate={
            isPlaying && !reducedMotion ? { rotate: [0, -7, 7, 0] } : { rotate: 0 }
          }
          transition={
            isPlaying && !reducedMotion
              ? { repeat: Infinity, duration: 0.7, ease: 'easeInOut' }
              : { duration: 0.1 }
          }
          className={`chunk flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-lg shadow-hard-sm md:h-10 md:w-10 md:text-xl ${
            isPlaying ? 'bg-volt' : 'bg-card'
          }`}
        >
          {current ? current.emoji : '🔇'}
        </motion.span>
        <div className="min-w-0 flex-1 sm:flex-none sm:basis-48 md:basis-56">
          {current ? (
            <>
              <p className="truncate text-sm font-bold" data-testid="transport-title">
                {current.name}
              </p>
              <p className="flex items-center gap-2 truncate text-xs text-muted">
                {isPlaying && <Vu />}
                <OwnerLink sound={current} className="truncate" />
              </p>
            </>
          ) : (
            <>
              <p className="text-sm font-bold text-muted">nothing playing</p>
              <p className="sticker text-faint">go smash a pad</p>
            </>
          )}
        </div>

        {/* Controls */}
        <div className="flex items-center gap-1">
          <IconButton
            label="Replay from start"
            onClick={player.replay}
            disabled={disabled}
            className="hidden sm:inline-flex"
          >
            <RotateCcw size={18} />
          </IconButton>
          <button
            type="button"
            aria-label={isPlaying ? 'Pause' : 'Play'}
            data-testid="play-pause"
            onClick={player.toggle}
            disabled={disabled}
            className="chunk chunk-press mx-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-volt text-accent-ink disabled:opacity-40 md:h-11 md:w-11"
          >
            {isPlaying ? <Pause size={20} /> : <Play size={20} className="ml-0.5" />}
          </button>
          <IconButton label="Next sound" onClick={player.next} disabled={!player.canNext}>
            <SkipForward size={18} />
          </IconButton>
        </div>

        {/* Clock — desktop only; the strip above is the mobile seek UI. */}
        <div className="tnum hidden flex-1 items-center gap-2 text-xs text-muted md:flex">
          <span data-testid="time-current">{formatTime(player.currentTime)}</span>
          <span className="text-faint">/</span>
          <span>{formatTime(player.duration)}</span>
        </div>

        {/* Volume + unload. The mute toggle stays at every width — hiding it on
            phones left no way to unmute from a handset. The slider needs room,
            so it arrives once there is some. */}
        <div className="flex items-center gap-1">
          <IconButton
            label={player.muted ? 'Unmute' : 'Mute'}
            onClick={player.toggleMute}
          >
            {player.muted || player.volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </IconButton>
          <input
            type="range"
            aria-label="Volume"
            min={0}
            max={1}
            step={0.01}
            value={player.muted ? 0 : player.volume}
            onChange={(e) => player.setVolume(Number(e.target.value))}
            className="hidden w-24 cursor-pointer accent-volt sm:block"
          />
        </div>
        <IconButton
          label="Clear player"
          onClick={player.stop}
          disabled={disabled}
          className="hidden md:inline-flex"
        >
          <X size={18} />
        </IconButton>
      </div>
    </footer>
  );
}
