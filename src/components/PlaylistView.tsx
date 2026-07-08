import { useState } from 'react';
import SoundRow from './SoundRow';
import type { Sound, Playlist } from '../types';

interface PlaylistViewProps {
  sounds: Sound[];
  playlists: Playlist[];
  currentSoundId: number | null;
  currentUserId: number | null;
  onPlaySound: (sound: Sound) => void;
  onLike: (sound: Sound) => void;
  onDislike: (sound: Sound) => void;
  onAddToPlaylist: (playlistId: number, soundId: number) => void;
  onRemoveFromPlaylist: (playlistId: number, soundId: number) => void;
  onCreatePlaylist: (name: string, isPrivate: boolean) => void;
  onDeletePlaylist: (playlistId: number) => void;
  onDeleteSound: (soundId: number) => void;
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

const PlaylistView = ({
  sounds,
  playlists,
  currentSoundId,
  currentUserId,
  onPlaySound,
  onLike,
  onDislike,
  onAddToPlaylist,
  onRemoveFromPlaylist,
  onCreatePlaylist,
  onDeletePlaylist,
  onDeleteSound,
}: PlaylistViewProps) => {
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [addingToPlaylistId, setAddingToPlaylistId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [addSoundSearch, setAddSoundSearch] = useState('');

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [formName, setFormName] = useState('');
  const [formIsPrivate, setFormIsPrivate] = useState(false);

  const soundById = (id: number) => sounds.find((s) => s.id === id);

  const handleCreate = () => {
    if (!formName.trim()) return;
    onCreatePlaylist(formName.trim(), formIsPrivate);
    setFormName('');
    setFormIsPrivate(false);
    setShowCreateForm(false);
  };

  const filteredPlaylists = playlists.filter((p) =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()),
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
          className="px-5 py-2.5 rounded-xl font-extrabold text-sm tracking-wide bg-gag-orange text-white
                     hover:bg-gag-orange/90 hover:shadow-lg hover:shadow-gag-orange/30 hover:scale-[1.03]
                     active:scale-[0.97] transition-all"
        >
          + New Playlist
        </button>
      </div>

      {/* Create Playlist Modal */}
      {showCreateForm && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm"
          onClick={() => setShowCreateForm(false)}
        >
          <div
            className="bg-gag-nav border border-gag-border rounded-2xl p-6 w-full max-w-md shadow-2xl animate-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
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
                  className="w-full px-4 py-3 rounded-xl bg-gag-bg border border-gag-border text-white text-sm
                             font-semibold placeholder-gag-muted/40 focus:outline-none focus:border-gag-orange transition-all"
                />
              </div>

              <div>
                <span className="block text-xs font-bold text-gag-muted uppercase tracking-widest mb-1.5">
                  Visibility
                </span>
                <div className="flex bg-gag-bg rounded-xl p-1 border border-gag-border">
                  <button
                    type="button"
                    onClick={() => setFormIsPrivate(false)}
                    className={`flex-1 py-2 rounded-lg text-sm font-extrabold transition-all
                      ${!formIsPrivate ? 'bg-gag-accent text-white' : 'text-gag-muted hover:text-white'}`}
                  >
                    🌍 Public
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormIsPrivate(true)}
                    className={`flex-1 py-2 rounded-lg text-sm font-extrabold transition-all
                      ${formIsPrivate ? 'bg-gag-orange text-white' : 'text-gag-muted hover:text-white'}`}
                  >
                    🔒 Private
                  </button>
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowCreateForm(false)}
                className="flex-1 py-2.5 rounded-xl font-bold text-sm text-gag-muted bg-gag-card hover:text-white hover:bg-gag-cardHover transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleCreate}
                disabled={!formName.trim()}
                className="flex-1 py-2.5 rounded-xl font-extrabold text-sm text-white bg-gag-orange
                           hover:bg-gag-orange/90 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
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
            className="w-full px-4 py-2.5 rounded-xl bg-gag-card border border-gag-border text-white text-sm
                       font-semibold placeholder-gag-muted/60 focus:outline-none focus:border-gag-accent transition-all"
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
            <div
              key={pl.id}
              className="rounded-xl bg-gag-card border border-gag-border overflow-hidden hover:border-gag-orange/40 transition-colors"
            >
              {/* Header */}
              <div className="w-full flex items-center justify-between px-5 py-3 hover:bg-gag-cardHover transition-colors">
                <button
                  onClick={() => {
                    setExpandedId(isExpanded ? null : pl.id);
                    setAddingToPlaylistId(null);
                    setAddSoundSearch('');
                  }}
                  className="flex items-center gap-3 flex-1 text-left"
                >
                  <span className="text-xl">{pl.isPrivate ? '🔒' : '📁'}</span>
                  <span className="font-extrabold text-white font-display">{pl.name}</span>
                  <span className="text-[10px] font-bold text-gag-orange bg-gag-orange/10 px-2 py-0.5 rounded-full">
                    {playlistSounds.length}
                  </span>
                </button>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onDeletePlaylist(pl.id)}
                    className="w-7 h-7 rounded-full flex items-center justify-center text-gag-muted hover:text-gag-red hover:bg-gag-red/10 transition-all"
                    title="Delete playlist"
                  >
                    🗑️
                  </button>
                  <button
                    onClick={() => {
                      setExpandedId(isExpanded ? null : pl.id);
                      setAddingToPlaylistId(null);
                    }}
                    className={`text-gag-muted text-sm transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
                  >
                    ▼
                  </button>
                </div>
              </div>

              {/* Expanded */}
              {isExpanded && (
                <div className="border-t border-gag-border p-4">
                  {playlistSounds.length === 0 && addingToPlaylistId !== pl.id && (
                    <p className="text-gag-muted text-sm font-semibold text-center py-6">
                      Empty playlist — add sounds below 👇
                    </p>
                  )}

                  {playlistSounds.length > 0 && (
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3 mb-4">
                      {playlistSounds.map((sound, i) => (
                        <SoundRow
                          key={sound.id}
                          sound={sound}
                          isPlaying={currentSoundId === sound.id}
                          onPlay={() => onPlaySound(sound)}
                          onLike={() => onLike(sound)}
                          onDislike={() => onDislike(sound)}
                          playlists={playlists}
                          onAddToPlaylist={onAddToPlaylist}
                          currentPlaylistId={pl.id}
                          onRemoveFromPlaylist={onRemoveFromPlaylist}
                          canDelete={sound.ownerId != null && sound.ownerId === currentUserId}
                          onDeleteSound={onDeleteSound}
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
                          className="w-full px-3 py-2 rounded-lg bg-gag-bg border border-gag-border text-white text-xs
                                     font-semibold placeholder-gag-muted/50 focus:outline-none focus:border-gag-accent transition-all"
                        />
                        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2 max-h-60 overflow-y-auto">
                          {filteredAddSounds.map((s, i) => (
                            <button
                              key={s.id}
                              onClick={() => onAddToPlaylist(pl.id, s.id)}
                              className={`rounded-xl bg-gradient-to-br ${cardGradients[i % cardGradients.length]}
                                         p-3 flex flex-col items-center justify-center cursor-pointer
                                         hover:scale-105 hover:shadow-lg transition-all`}
                            >
                              <span className="text-2xl">{s.emoji}</span>
                              <span className="text-white text-[9px] font-bold mt-1 truncate w-full text-center">
                                {s.name}
                              </span>
                            </button>
                          ))}
                        </div>
                        {filteredAddSounds.length === 0 && (
                          <p className="text-gag-muted text-xs font-semibold py-2 text-center">
                            {addSoundSearch ? 'No matching sounds' : 'All sounds added! 🎉'}
                          </p>
                        )}
                        <button
                          onClick={() => {
                            setAddingToPlaylistId(null);
                            setAddSoundSearch('');
                          }}
                          className="text-xs text-gag-muted hover:text-white font-bold transition-colors"
                        >
                          Done
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setAddingToPlaylistId(pl.id)}
                        className="text-sm font-bold text-gag-green hover:text-gag-green/80 hover:underline transition-colors"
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
