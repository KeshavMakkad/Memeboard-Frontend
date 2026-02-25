import { useState } from 'react';
import type { Sound } from '../types';

interface SoundButtonProps {
  sound: Sound;
  gradient: string;
}

const SoundButton = ({ sound, gradient }: SoundButtonProps) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [audio] = useState(new Audio(sound.url));

  const playSound = () => {
    // Reset audio if already playing
    if (isPlaying) {
      audio.currentTime = 0;
    }

    setIsPlaying(true);
    audio.play().catch((error) => {
      console.error('Error playing audio:', error);
      setIsPlaying(false);
    });

    // Reset playing state when audio ends
    audio.onended = () => {
      setIsPlaying(false);
    };
  };

  return (
    <button
      className={`
        relative min-h-[140px] px-6 py-8 rounded-2xl cursor-pointer
        transition-all duration-300 ease-out
        shadow-lg hover:shadow-2xl
        hover:-translate-y-1 active:translate-y-0 active:scale-98
        overflow-hidden isolate
        ${isPlaying ? 'animate-glow' : ''}
      `}
      onClick={playSound}
      style={{ background: gradient }}
      aria-label={`Play ${sound.name}`}
    >
      {/* Hover overlay */}
      <div className="absolute inset-0 bg-white/10 opacity-0 hover:opacity-100 transition-opacity duration-300 z-10" />
      
      {/* Content */}
      <div className="relative z-20 flex flex-col items-center gap-3">
        <span className="text-5xl leading-none animate-fade-in drop-shadow-lg">
          {sound.emoji}
        </span>
        <span className="text-lg font-semibold text-white text-center drop-shadow-md">
          {sound.name}
        </span>
      </div>

      {/* Ripple effect when playing */}
      {isPlaying && (
        <div className="absolute inset-0 z-0">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 
                w-5 h-5 rounded-full bg-white/50 animate-ripple"
              style={{ animationDelay: `${i * 0.5}s` }}
            />
          ))}
        </div>
      )}
    </button>
  );
};

export default SoundButton;
