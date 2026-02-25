import { useState } from 'react';
import SoundRow from './SoundRow';
import type { Sound } from '../types';

const sounds: Sound[] = [
  { id: 1, name: 'Bruh', emoji: '🤦', url: 'https://www.myinstants.com/media/sounds/movie_1.mp3' },
  { id: 2, name: 'Oof', emoji: '😬', url: 'https://www.myinstants.com/media/sounds/roblox-death-sound_1.mp3' },
  { id: 3, name: 'Wow', emoji: '😲', url: 'https://www.myinstants.com/media/sounds/wow.mp3' },
  { id: 4, name: 'Nice', emoji: '👌', url: 'https://www.myinstants.com/media/sounds/nice-one.mp3' },
  { id: 5, name: 'Nope', emoji: '🙅', url: 'https://www.myinstants.com/media/sounds/nope_2.mp3' },
  { id: 6, name: 'Yeet', emoji: '🚀', url: 'https://www.myinstants.com/media/sounds/yeet.mp3' },
  { id: 7, name: 'Stonks', emoji: '📈', url: 'https://www.myinstants.com/media/sounds/stonks.mp3' },
  { id: 8, name: 'Bonk', emoji: '🔨', url: 'https://www.myinstants.com/media/sounds/bonk.mp3' },
  { id: 9, name: 'Sus', emoji: '🕵️', url: 'https://www.myinstants.com/media/sounds/among-us-role-reveal.mp3' },
];

const Soundboard = () => {
  const [currentSound, setCurrentSound] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioMap] = useState(() => new Map<number, HTMLAudioElement>());

  const playSound = (sound: Sound) => {
    // Stop current sound if playing
    if (currentSound !== null) {
      const currentAudio = audioMap.get(currentSound);
      if (currentAudio) {
        currentAudio.pause();
        currentAudio.currentTime = 0;
      }
    }

    // Play new sound
    let audio = audioMap.get(sound.id);
    if (!audio) {
      audio = new Audio(sound.url);
      audioMap.set(sound.id, audio);
    }

    audio.currentTime = 0;
    setCurrentSound(sound.id);
    setIsPlaying(true);
    
    audio.play().catch((error) => {
      console.error('Error playing audio:', error);
      setCurrentSound(null);
      setIsPlaying(false);
    });

    audio.onended = () => {
      setIsPlaying(false);
    };
  };

  const handleReplay = () => {
    if (currentSound !== null) {
      const sound = sounds.find(s => s.id === currentSound);
      if (sound) {
        playSound(sound);
      }
    }
  };

  const handlePlayNext = () => {
    if (currentSound !== null) {
      const currentIndex = sounds.findIndex(s => s.id === currentSound);
      const nextIndex = (currentIndex + 1) % sounds.length;
      playSound(sounds[nextIndex]);
    }
  };

  const currentlyPlaying = sounds.find(s => s.id === currentSound);

  return (
    <div className="flex h-screen bg-gray-950 text-white overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-black/40 border-r border-gray-800 p-6 flex flex-col">
        <div className="mb-8">
          <h1 className="text-2xl font-bold bg-gradient-to-r from-primary-400 to-primary-600 bg-clip-text text-transparent">
            MemeBoard
          </h1>
          <p className="text-sm text-gray-400 mt-1">Your Meme Library</p>
        </div>

        <nav className="flex-1 space-y-2">
          <a href="#" className="flex items-center gap-3 px-4 py-3 rounded-lg bg-white/5 text-white">
            <span className="text-xl">🎵</span>
            <span className="font-medium">All Sounds</span>
          </a>
          <a href="#" className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-all">
            <span className="text-xl">⭐</span>
            <span>Favorites</span>
          </a>
          <a href="#" className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-all">
            <span className="text-xl">🔥</span>
            <span>Popular</span>
          </a>
        </nav>

        <div className="pt-6 border-t border-gray-800">
          <div className="text-xs text-gray-500">
            {sounds.length} sounds available
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="px-8 py-6 border-b border-gray-800">
          <h2 className="text-3xl font-bold">Meme Sounds</h2>
          <p className="text-gray-400 mt-1">Classic meme sound effects</p>
        </header>

        {/* Playlist */}
        <div className="flex-1 overflow-y-auto px-8 py-4">
          {/* Column Headers */}
          <div className="flex items-center gap-4 px-4 py-3 text-xs text-gray-400 uppercase tracking-wider border-b border-gray-800 mb-2">
            <div className="w-12"></div>
            <div className="flex-1">Title</div>
            <div className="w-12 text-right">Time</div>
          </div>

          {/* Sound List */}
          <div className="space-y-1">
            {sounds.map((sound) => (
              <SoundRow
                key={sound.id}
                sound={sound}
                isPlaying={currentSound === sound.id}
                onPlay={() => playSound(sound)}
              />
            ))}
          </div>
        </div>

        {/* Now Playing Bar */}
        {currentlyPlaying && (
          <div className="border-t border-gray-800 bg-gray-900/80 backdrop-blur-lg px-8 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className={`
                  w-14 h-14 rounded-lg flex items-center justify-center text-2xl
                  ${isPlaying ? 'bg-primary-500 animate-pulse' : 'bg-gray-700'}
                `}>
                  {currentlyPlaying.emoji}
                </div>
                <div>
                  <div className="font-semibold text-white">{currentlyPlaying.name}</div>
                  <div className="text-sm text-gray-400">
                    {isPlaying ? 'Now Playing' : 'Ready to play'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4">
                {/* Replay Button */}
                <button 
                  onClick={handleReplay}
                  className="text-gray-400 hover:text-white transition-colors group"
                  title="Replay"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                </button>

                {/* Play/Pause Button */}
                <button 
                  onClick={() => isPlaying ? null : handleReplay()}
                  className={`
                    w-12 h-12 rounded-full flex items-center justify-center 
                    transition-all
                    ${isPlaying 
                      ? 'bg-primary-500 text-white cursor-default' 
                      : 'bg-white text-black hover:scale-105'
                    }
                  `}
                  disabled={isPlaying}
                >
                  {isPlaying ? (
                    <div className="flex gap-1">
                      <div className="w-1 h-4 bg-white"></div>
                      <div className="w-1 h-4 bg-white"></div>
                    </div>
                  ) : (
                    <svg className="w-5 h-5 ml-0.5" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M5 4a1 1 0 011.707-.707l8 8a1 1 0 010 1.414l-8 8A1 1 0 015 20V4z"/>
                    </svg>
                  )}
                </button>

                {/* Next Button */}
                <button 
                  onClick={handlePlayNext}
                  className="text-gray-400 hover:text-white transition-colors"
                  title="Play Next"
                >
                  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M4.555 5.168A1 1 0 003 6v8a1 1 0 001.555.832L10 11.202V14a1 1 0 001.555.832l6-4a1 1 0 000-1.664l-6-4A1 1 0 0010 6v2.798l-5.445-3.63z"/>
                  </svg>
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default Soundboard;
