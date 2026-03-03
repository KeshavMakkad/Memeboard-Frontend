import { useState } from 'react';
import SoundRow from './SoundRow';
import {
  getPlaylists,
  createPlaylist,
  addSoundToPlaylist,
  removeSoundFromPlaylist,
  likeSound,
  dislikeSound,
  getSounds,
} from '../services/mockBackend';
import type { Sound, Playlist } from '../types';

interface PlaylistViewProps {
  sounds: Sound[];
  onPlaySound: (sound: Sound) => void;
  currentSoundId: number | null;
  onPlaylistChange: () => void;
}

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

const PlaylistView = ({ sounds, onPlaySound, currentSoundId, onPlaylistChange }: PlaylistViewProps) => {
  const [playlists, setPlaylists] = useState<Playlist[]>(getPlaylists());
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [addingToPlaylistId, setAddingToPlaylistId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [addSoundSearch, setAddSoundSearch] = useState('');

  // Create playlist form state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [formName, setFormName] = useState('');
  const [formDescription, setFormDescription] = useState('');

  const refreshPlaylists = () => {
    setPlaylists(getPlaylists());
    onPlaylistChange();
  };

  const handleCreate = () => {
    if (!formName.trim()) return;
    createPlaylist(formName.trim());
    setFormName('');
    setFormDescription('');
    setShowCreateForm(false);
    refreshPlaylists();
  };

  const handleAddSound = (playlistId: number, soundId: number) => {
    addSoundToPlaylist(playlistId, soundId);
    refreshPlaylists();
  };

  const handleRemoveSound = (playlistId: number, soundId: number) => {
    removeSoundFromPlaylist(playlistId, soundId);
    refreshPlaylists();
  };

  const handleLike = (soundId: number) => {
    likeSound(soundId);
    onPlaylistChange();
  };

  const handleDislike = (soundId: number) => {
    dislikeSound(soundId);
    onPlaylistChange();
  };

  const handleAddToPlaylist = (playlistId: number, soundId: number) => {
    addSoundToPlaylist(playlistId, soundId);
    refreshPlaylists();
  };

  const soundById = (id: number) => {
    // Get fresh sounds from backend to have up-to-date likes
    const freshSounds = getSounds();
    return freshSounds.find((s) => s.id === id);
  };

  const filteredPlaylists = playlists.filter(p =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getFilteredAddSounds = (pl: Playlist) =>
    sounds
      .filter((s) => !pl.soundIds.includes(s.id))
      .filter((s) => s.name.toLowerCase().includes(addSoundSearch.toLowerCase()));

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header + Create button */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-extrabold font-display text-white">📋 Playlists</h2>
        <button
          onClick={() => setShowCreateForm(true)}
          className="px-5 py-2.5 rounded-xl font-extrabold text-sm tracking-wide
                     bg-gag-orange text-white
                     hover:bg-gag-orange/90 hover:shadow-lg hover:shadow-gag-orange/30
                     hover:scale-[1.03] active:scale-[0.97] transition-all"
        >
          + New Playlist
        </button>
      </div>

      {/* Create Playlist Modal */}
      {showCreateForm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm"
             onClick={() => setShowCreateForm(false)}>
          <div className="bg-gag-nav border border-gag-border rounded-2xl p-6 w-full max-w-md shadow-2xl animate-fade-in"
               onClick={(e) => e.stopPropagation()}>
            <h3 className="text-xl font-extrabold font-display text-white mb-4">Create New Playlist</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gag-muted uppercase tracking-widest mb-1.5">
                  Playlist Name *
                </label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                  placeholder="e.g. Dank Sounds 🔥"
                  autoFocus
                  className="w-full px-4 py-3 rounded-xl bg-gag-bg border border-gag-border
                             text-white text-sm font-semibold placeholder-gag-muted/40
                             focus:outline-none focus:border-gag-orange focus:shadow-[0_0_12px_rgba(255,102,0,0.15)]
                             transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gag-muted uppercase tracking-widest mb-1.5">
                  Description (optional)
                </label>
                <input
                  type="text"
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="What's this playlist about?"
                  className="w-full px-4 py-3 rounded-xl bg-gag-bg border border-gag-border
                             text-white text-sm font-semibold placeholder-gag-muted/40
                             focus:outline-none focus:border-gag-border
                             transition-all"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowCreateForm(false)}
                className="flex-1 py-2.5 rounded-xl font-bold text-sm text-gag-muted bg-gag-card
                           hover:text-white hover:bg-gag-cardHover transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleCreate}
                disabled={!formName.trim()}
                className="flex-1 py-2.5 rounded-xl font-extrabold text-sm text-white bg-gag-orange
                           hover:bg-gag-orange/90 transition-all
                           disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Create Playlist
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Search playlists */}
      {playlists.length > 0 && (
        <div className="mb-5">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="🔍 Search playlists..."
            className="w-full px-4 py-2.5 rounded-xl bg-gag-card border border-gag-border
                       text-white text-sm font-semibold placeholder-gag-muted/60
                       focus:outline-none focus:border-gag-accent focus:shadow-[0_0_10px_rgba(0,152,248,0.1)]
                       transition-all"
          />
        </div>
      )}

      {/* Empty state */}
      {playlists.length === 0 && (
        <div className="text-center py-16 bg-gag-card rounded-2xl border border-gag-border">
          <div className="text-5xl mb-3">📭</div>
          <p className="text-xl font-extrabold font-display text-white mb-1">No playlists yet</p>
          <p className="text-gag-muted text-sm font-semibold">Hit "+ New Playlist" to get started!</p>
        </div>
      )}

      {/* No search results */}
      {playlists.length > 0 && filteredPlaylists.length === 0 && (
        <div className="text-center py-12">
          <div className="text-4xl mb-2">🔍</div>
          <p className="text-gag-muted text-sm font-bold">No playlists match "{searchQuery}"</p>
        </div>
      )}

      {/* Playlist list */}
      <div className="space-y-4">
        {filteredPlaylists.map((pl) => {
          const isExpanded = expandedId === pl.id;
          const playlistSounds = pl.soundIds.map(soundById).filter(Boolean) as Sound[];
          const filteredAddSounds = getFilteredAddSounds(pl);

          return (
            <div key={pl.id} className="rounded-xl bg-gag-card border border-gag-border overflow-hidden
                                        hover:border-gag-orange/40 transition-colors">
              {/* Header */}
              <button
                onClick={() => { setExpandedId(isExpanded ? null : pl.id); setAddingToPlaylistId(null); setAddSoundSearch(''); }}
                className="w-full flex items-center justify-between px-5 py-3 hover:bg-gag-cardHover transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="text-xl">📁</span>
                  <span className="font-extrabold text-white font-display">{pl.name}</span>
                  <span className="text-[10px] font-bold text-gag-orange bg-gag-orange/10 px-2 py-0.5 rounded-full">
                    {playlistSounds.length}
                  </span>
                </div>
                <span className={`text-gag-muted text-sm transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}>
                  ▼
                </span>
              </button>

              {/* Expanded: Card grid of sounds */}
              {isExpanded && (
                <div className="border-t border-gag-border p-4">
                  {playlistSounds.length === 0 && !addingToPlaylistId && (
                    <p className="text-gag-muted text-sm font-semibold text-center py-6">
                      Empty playlist — add sounds below 👇
                    </p>
                  )}

                  {/* Sound cards grid — same layout as main sounds view */}
                  {playlistSounds.length > 0 && (
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3 mb-4">
                      {playlistSounds.map((sound, i) => (
                        <SoundRow
                          key={sound.id}
                          sound={sound}
                          isPlaying={currentSoundId === sound.id}
                          onPlay={() => onPlaySound(sound)}
                          onLike={() => handleLike(sound.id)}
                          onDislike={() => handleDislike(sound.id)}
                          playlists={playlists}
                          onAddToPlaylist={handleAddToPlaylist}
                          currentPlaylistId={pl.id}
                          onRemoveFromPlaylist={handleRemoveSound}
                          index={i}
                          gradient={cardGradients[i % cardGradients.length]}
                        />
                      ))}
                    </div>
                  )}

                  {/* Add sound section */}
                  <div className="border-t border-gag-border pt-3">
                    {addingToPlaylistId === pl.id ? (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={addSoundSearch}
                          onChange={(e) => setAddSoundSearch(e.target.value)}
                          placeholder="🔍 Search sounds to add..."
                          autoFocus
                          className="w-full px-3 py-2 rounded-lg bg-gag-bg border border-gag-border
                                     text-white text-xs font-semibold placeholder-gag-muted/50
                                     focus:outline-none focus:border-gag-accent transition-all"
                        />
                        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2 max-h-60 overflow-y-auto">
                          {filteredAddSounds.map((s, i) => (
                            <button
                              key={s.id}
                              onClick={() => handleAddSound(pl.id, s.id)}
                              className={`rounded-xl bg-gradient-to-br ${cardGradients[i % cardGradients.length]}
                                         p-3 flex flex-col items-center justify-center cursor-pointer
                                         hover:scale-105 hover:shadow-lg transition-all`}
                            >
                              <span className="text-2xl">{s.emoji}</span>
                              <span className="text-white text-[9px] font-bold mt-1 truncate w-full text-center">{s.name}</span>
                            </button>
                          ))}
                        </div>
                        {filteredAddSounds.length === 0 && (
                          <p className="text-gag-muted text-xs font-semibold py-2 text-center">
                            {addSoundSearch ? 'No matching sounds' : 'All sounds added! 🎉'}
                          </p>
                        )}
                        <button
                          onClick={() => { setAddingToPlaylistId(null); setAddSoundSearch(''); }}
                          className="text-xs text-gag-muted hover:text-white font-bold transition-colors"
                        >
                          Done
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setAddingToPlaylistId(pl.id)}
                        className="text-sm font-bold text-gag-green hover:text-gag-green/80
                                   hover:underline transition-colors"
                      >
                        + Add sound
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default PlaylistView;
