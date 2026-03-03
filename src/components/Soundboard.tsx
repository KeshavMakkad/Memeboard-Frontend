import { useState } from 'react';
import SoundRow from './SoundRow';
import UploadSound from './UploadSound';
import PlaylistView from './PlaylistView';
import { getSounds, getPlaylists, likeSound, dislikeSound, addSoundToPlaylist } from '../services/mockBackend';
import type { Sound } from '../types';
import type { Playlist } from '../types';

type View = 'sounds' | 'upload' | 'playlists';

const Soundboard = () => {
  const [sounds, setSounds] = useState<Sound[]>(getSounds);
  const [playlists, setPlaylists] = useState<Playlist[]>(getPlaylists);
  const [view, setView] = useState<View>('sounds');
  const [searchQuery, setSearchQuery] = useState('');

  const [currentSound, setCurrentSound] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioMap] = useState(() => new Map<number, HTMLAudioElement>());

  const refreshData = () => {
    setSounds(getSounds());
    setPlaylists(getPlaylists());
  };

  const playSound = (sound: Sound) => {
    if (currentSound !== null) {
      const currentAudio = audioMap.get(currentSound);
      if (currentAudio) {
        currentAudio.pause();
        currentAudio.currentTime = 0;
      }
    }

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
      if (sound) playSound(sound);
    }
  };

  const handlePlayNext = () => {
    if (currentSound !== null) {
      const currentIndex = sounds.findIndex(s => s.id === currentSound);
      const nextIndex = (currentIndex + 1) % sounds.length;
      playSound(sounds[nextIndex]);
    }
  };

  const handleUpload = () => {
    refreshData();
    setView('sounds');
  };

  const handleLike = (soundId: number) => {
    likeSound(soundId);
    refreshData();
  };

  const handleDislike = (soundId: number) => {
    dislikeSound(soundId);
    refreshData();
  };

  const handleAddToPlaylist = (playlistId: number, soundId: number) => {
    addSoundToPlaylist(playlistId, soundId);
    refreshData();
  };

  const currentlyPlaying = sounds.find(s => s.id === currentSound);

  const filteredSounds = sounds.filter(s =>
    s.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const navItems: { key: View; emoji: string; label: string }[] = [
    { key: 'sounds', emoji: '🔊', label: 'Sounds' },
    { key: 'upload', emoji: '⬆️', label: 'Upload' },
    { key: 'playlists', emoji: '📋', label: 'Playlists' },
  ];

  const cardGradients = [
    'from-rose-600 to-orange-500',
    'from-violet-600 to-indigo-500',
    'from-emerald-600 to-teal-500',
    'from-amber-500 to-yellow-400',
    'from-cyan-500 to-blue-500',
    'from-pink-600 to-rose-500',
    'from-indigo-500 to-purple-600',
    'from-orange-500 to-red-500',
    'from-teal-500 to-green-500',
  ];

  return (
    <div className="min-h-screen bg-gag-bg text-gag-text font-body flex flex-col">
      {/* Top Navigation Bar */}
      <nav className="sticky top-0 z-50 bg-gag-nav border-b border-gag-border">
        <div className="max-w-6xl mx-auto px-4 flex items-center justify-between h-14">
          <div className="flex items-center gap-1">
            {navItems.map((item) => (
              <button
                key={item.key}
                onClick={() => setView(item.key)}
                className={`
                  flex items-center gap-2 px-4 py-1.5 rounded-full font-bold text-sm transition-all
                  ${view === item.key
                    ? 'bg-gag-accent text-white shadow-lg shadow-gag-accent/30'
                    : 'text-gag-muted hover:text-white hover:bg-gag-card'
                  }
                `}
              >
                <span className="text-base">{item.emoji}</span>
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            ))}
          </div>

          {view === 'sounds' && (
            <div className="flex-1 max-w-sm mx-4">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="🔍 Search sounds..."
                className="w-full px-4 py-2 rounded-full bg-gag-card border border-gag-border
                           text-white text-sm font-semibold placeholder-gag-muted/60
                           focus:outline-none focus:border-gag-accent focus:shadow-[0_0_10px_rgba(0,152,248,0.1)]
                           transition-all"
              />
            </div>
          )}

          <div className="text-xs font-bold text-gag-muted bg-gag-card px-3 py-1.5 rounded-full">
            {sounds.length} sounds
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 pb-24">
        <div className="max-w-6xl mx-auto px-4 py-6">
          {/* Sounds */}
          {view === 'sounds' && (
            <>
              {filteredSounds.length === 0 ? (
                <div className="text-center py-16">
                  <div className="text-5xl mb-3">🔍</div>
                  <p className="meme-caption text-xl text-white">NO RESULTS</p>
                  <p className="text-gag-muted text-sm font-semibold mt-1">Try a different search term</p>
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
                  {filteredSounds.map((sound, i) => (
                    <SoundRow
                      key={sound.id}
                      sound={sound}
                      isPlaying={currentSound === sound.id}
                      onPlay={() => playSound(sound)}
                      onLike={() => handleLike(sound.id)}
                      onDislike={() => handleDislike(sound.id)}
                      playlists={playlists}
                      onAddToPlaylist={handleAddToPlaylist}
                      index={i}
                      gradient={cardGradients[i % cardGradients.length]}
                    />
                  ))}
                </div>
              )}
            </>
          )}

          {view === 'upload' && <UploadSound onUpload={handleUpload} />}

          {view === 'playlists' && (
            <PlaylistView
              sounds={sounds}
              onPlaySound={playSound}
              currentSoundId={currentSound}
              onPlaylistChange={refreshData}
            />
          )}
        </div>
      </main>

      {/* Now Playing Bar */}
      {currentlyPlaying && (
        <div className="fixed bottom-0 left-0 right-0 z-50 bg-gag-nav/95 backdrop-blur-xl border-t border-gag-border">
          <div className="max-w-6xl mx-auto px-4 py-2.5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`
                w-10 h-10 rounded-lg flex items-center justify-center text-xl
                transition-all duration-300
                ${isPlaying
                  ? 'bg-gag-accent animate-pulse shadow-lg shadow-gag-accent/40'
                  : 'bg-gag-card border border-gag-border'
                }
              `}>
                {currentlyPlaying.emoji}
              </div>
              <div>
                <div className="font-extrabold text-white text-sm font-display">{currentlyPlaying.name}</div>
                <div className={`text-[10px] font-bold ${isPlaying ? 'text-gag-green' : 'text-gag-muted'}`}>
                  {isPlaying ? '🎶 NOW PLAYING' : '⏸️ Paused'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleReplay}
                className="w-9 h-9 rounded-full flex items-center justify-center text-gag-muted
                           hover:text-white hover:bg-gag-card transition-all active:scale-90"
                title="Replay"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              </button>

              <button
                onClick={() => isPlaying ? null : handleReplay()}
                className={`
                  w-10 h-10 rounded-full flex items-center justify-center transition-all
                  ${isPlaying
                    ? 'bg-gag-accent text-white cursor-default shadow-lg shadow-gag-accent/40'
                    : 'bg-white text-black hover:scale-110 active:scale-90'
                  }
                `}
                disabled={isPlaying}
              >
                {isPlaying ? (
                  <div className="flex gap-1">
                    <div className="w-1 h-4 bg-white rounded-sm"></div>
                    <div className="w-1 h-4 bg-white rounded-sm"></div>
                  </div>
                ) : (
                  <svg className="w-4 h-4 ml-0.5" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M5 4a1 1 0 011.707-.707l8 8a1 1 0 010 1.414l-8 8A1 1 0 015 20V4z"/>
                  </svg>
                )}
              </button>

              <button
                onClick={handlePlayNext}
                className="w-9 h-9 rounded-full flex items-center justify-center text-gag-muted
                           hover:text-white hover:bg-gag-card transition-all active:scale-90"
                title="Play Next"
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M4.555 5.168A1 1 0 003 6v8a1 1 0 001.555.832L10 11.202V14a1 1 0 001.555.832l6-4a1 1 0 000-1.664l-6-4A1 1 0 0010 6v2.798l-5.445-3.63z"/>
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Soundboard;
