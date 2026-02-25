import type { Sound } from '../types';

interface SoundRowProps {
  sound: Sound;
  isPlaying: boolean;
  onPlay: () => void;
}

const SoundRow = ({ sound, isPlaying, onPlay }: SoundRowProps) => {
  return (
    <div
      className={`
        group flex items-center gap-4 px-4 py-3 rounded-lg
        hover:bg-white/5 cursor-pointer transition-all
        ${isPlaying ? 'bg-white/5' : ''}
      `}
      onClick={onPlay}
    >
      {/* Play Button / Album Art */}
      <div className="relative flex-shrink-0">
        <div className={`
          w-12 h-12 rounded-md flex items-center justify-center text-2xl
          ${isPlaying ? 'bg-primary-500' : 'bg-gray-800'}
          transition-all group-hover:scale-105
        `}>
          {isPlaying ? '▶️' : sound.emoji}
        </div>
      </div>

      {/* Sound Info */}
      <div className="flex-1 min-w-0">
        <div className={`
          font-medium truncate
          ${isPlaying ? 'text-primary-400' : 'text-white'}
        `}>
          {sound.name}
        </div>
        <div className="text-sm text-gray-400">
          Meme Sound
        </div>
      </div>

      {/* Playing Indicator */}
      {isPlaying && (
        <div className="flex gap-1 items-end h-4">
          <div className="w-1 bg-primary-400 animate-[wave_1s_ease-in-out_infinite] h-2" style={{ animationDelay: '0s' }} />
          <div className="w-1 bg-primary-400 animate-[wave_1s_ease-in-out_infinite] h-3" style={{ animationDelay: '0.2s' }} />
          <div className="w-1 bg-primary-400 animate-[wave_1s_ease-in-out_infinite] h-4" style={{ animationDelay: '0.4s' }} />
          <div className="w-1 bg-primary-400 animate-[wave_1s_ease-in-out_infinite] h-2" style={{ animationDelay: '0.6s' }} />
        </div>
      )}

      {/* Duration */}
      <div className="text-sm text-gray-400 w-12 text-right">
        0:02
      </div>
    </div>
  );
};

export default SoundRow;
