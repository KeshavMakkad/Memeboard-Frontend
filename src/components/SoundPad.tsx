import { motion } from 'framer-motion';
import { Heart, Lock, Play } from 'lucide-react';
import type { PlayContext } from '../api';
import type { Playlist, Sound } from '../types';
import { formatCount, formatTime } from '../utils/format';
import type { SoundActions } from './soundActions';
import SoundMenu from './SoundMenu';
import { VuBars } from './ui';

/**
 * A drum-machine pad. The whole pad is the play button; like + menu float
 * on top as siblings (buttons can't nest). Lit = loaded in the transport.
 */
export default function SoundPad({
  sound,
  playlists,
  isActive,
  isPlaying,
  isOwner,
  actions,
  playContext = 'board',
}: {
  sound: Sound;
  playlists: Playlist[];
  isActive: boolean;
  isPlaying: boolean;
  isOwner: boolean;
  actions: SoundActions;
  playContext?: PlayContext;
}) {
  return (
    <motion.div layout className="relative group">
      <motion.button
        whileTap={{ scale: 0.96 }}
        onClick={() => actions.play(sound, playContext)}
        aria-label={`Play ${sound.name}`}
        className={`pad-surface w-full aspect-square rounded-2xl border text-left p-3.5 flex flex-col transition
          ${isActive
            ? 'border-led/70 shadow-led'
            : 'border-line hover:border-faint/60 hover:shadow-lift'}`}
      >
        <div className="flex items-start justify-between">
          <span className="text-3xl leading-none" aria-hidden>
            {sound.emoji}
          </span>
          {isPlaying && <VuBars className="mt-1" />}
        </div>

        <div className="mt-auto min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="font-bold text-sm text-ink leading-tight truncate">{sound.name}</span>
            {!sound.isPublic && (
              <Lock size={11} className="text-faint shrink-0" aria-label="Private" />
            )}
          </div>
          <div className="silkscreen text-faint mt-1.5 flex items-center gap-1 pr-14">
            <Play size={9} className="shrink-0" fill="currentColor" />
            <span className="tnum">{formatCount(sound.playCount)}</span>
            {sound.durationMs != null && sound.durationMs > 0 && (
              <span className="tnum">· {formatTime(sound.durationMs / 1000)}</span>
            )}
          </div>
        </div>
      </motion.button>

      {/* Floating controls (siblings of the pad button) */}
      <div
        className="absolute top-2.5 right-2.5 transition
                   lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100"
      >
        <SoundMenu sound={sound} playlists={playlists} isOwner={isOwner} actions={actions} />
      </div>

      <button
        onClick={(e) => {
          e.stopPropagation();
          actions.like(sound);
        }}
        aria-label={sound.userLiked ? `Unlike ${sound.name}` : `Like ${sound.name}`}
        aria-pressed={sound.userLiked}
        className={`absolute bottom-3 right-3 flex items-center gap-1 px-1.5 py-1 rounded-lg text-xs font-mono transition
          ${sound.userLiked
            ? 'text-led'
            : 'text-faint hover:text-ink hover:bg-fill'}`}
      >
        <Heart size={13} fill={sound.userLiked ? 'currentColor' : 'none'} />
        <span className="tnum">{formatCount(sound.likes)}</span>
      </button>
    </motion.div>
  );
}
