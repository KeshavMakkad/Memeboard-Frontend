import { useState } from 'react';
import SoundRow from './SoundRow';
import type { Sound, Playlist } from '../types';
import {
  PlusIcon,
  LockIcon,
  GlobeIcon,
  ChevronDownIcon,
  TrashIcon,
  SearchIcon,
  PlaylistIcon,
} from './icons';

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
  onDownload: (sound: Sound) => void;
}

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
  onDownload,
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
    <div>
      {/* Top actions */}
      <div className="flex items-center justify-between gap-3 mb-5">
        <p className="text-sm text-gag-muted">
          {playlists.length} {playlists.length === 1 ? 'playlist' : 'playlists'}
        </p>
        <button
          onClick={() => setShowCreateForm(true)}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl font-semibold text-sm text-white bg-gag-accent shadow-card hover:bg-gag-accentHover transition"
        >
          <PlusIcon size={16} /> New playlist
        </button>
      </div>

      {/* Create modal */}
      {showCreateForm && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setShowCreateForm(false)}
        >
          <div
            className="bg-gag-card/95 backdrop-blur-xl border border-gag-border rounded-2xl p-6 w-full max-w-md shadow-pop animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold text-gag-text mb-4">New playlist</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gag-muted mb-1.5">Name</label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                  placeholder="e.g. Favorites"
                  autoFocus
                  className="w-full px-4 py-3 rounded-lg bg-gag-bg border border-gag-border text-gag-text text-sm
                             placeholder-gag-subtle focus:outline-none focus:border-gag-accent focus:ring-1 focus:ring-gag-accent/40 transition"
                />
              </div>

              <div>
                <span className="block text-xs font-semibold text-gag-muted mb-2">Visibility</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFormIsPrivate(false)}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-lg border text-sm font-semibold transition
                      ${!formIsPrivate ? 'border-gag-accent bg-gag-accent/10 text-gag-text' : 'border-gag-border text-gag-muted hover:border-gag-subtle'}`}
                  >
                    <GlobeIcon size={16} className={!formIsPrivate ? 'text-gag-accent' : ''} /> Public
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormIsPrivate(true)}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-lg border text-sm font-semibold transition
                      ${formIsPrivate ? 'border-gag-accent bg-gag-accent/10 text-gag-text' : 'border-gag-border text-gag-muted hover:border-gag-subtle'}`}
                  >
                    <LockIcon size={16} className={formIsPrivate ? 'text-gag-accent' : ''} /> Private
                  </button>
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowCreateForm(false)}
                className="flex-1 py-2.5 rounded-lg font-semibold text-sm text-gag-muted bg-gag-bg border border-gag-border hover:text-gag-text transition"
              >
                Cancel
              </button>
              <button
                onClick={handleCreate}
                disabled={!formName.trim()}
                className="flex-1 py-2.5 rounded-xl font-semibold text-sm text-white bg-gag-accent shadow-card hover:bg-gag-accentHover transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Search */}
      {playlists.length > 0 && (
        <div className="relative mb-5 max-w-md">
          <SearchIcon size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-gag-subtle pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search playlists"
            className="w-full pl-9 pr-4 py-2.5 rounded-lg bg-gag-card border border-gag-border text-gag-text text-sm
                       placeholder-gag-subtle focus:outline-none focus:border-gag-accent transition"
          />
        </div>
      )}

      {/* Empty state */}
      {playlists.length === 0 && (
        <div className="text-center py-24 rounded-2xl border border-gag-border bg-gag-card">
          <div className="w-12 h-12 mx-auto rounded-xl bg-gag-cardHover flex items-center justify-center text-gag-muted mb-4">
            <PlaylistIcon size={24} />
          </div>
          <h2 className="text-base font-semibold text-gag-text">No playlists yet</h2>
          <p className="text-gag-muted text-sm mt-1">Create a playlist to organize your sounds.</p>
        </div>
      )}

      {playlists.length > 0 && filteredPlaylists.length === 0 && (
        <p className="text-gag-muted text-sm py-8 text-center">No playlists match "{searchQuery}".</p>
      )}

      {/* List */}
      <div className="space-y-3">
        {filteredPlaylists.map((pl) => {
          const isExpanded = expandedId === pl.id;
          const playlistSounds = pl.soundIds.map(soundById).filter(Boolean) as Sound[];
          const filteredAddSounds = getFilteredAddSounds(pl);

          return (
            <div key={pl.id} className="rounded-xl bg-gag-card border border-gag-border overflow-hidden">
              <div className="flex items-center gap-2 px-4 py-3">
                <button
                  onClick={() => {
                    setExpandedId(isExpanded ? null : pl.id);
                    setAddingToPlaylistId(null);
                    setAddSoundSearch('');
                  }}
                  className="flex items-center gap-3 flex-1 min-w-0 text-left"
                >
                  <span className="text-gag-muted shrink-0">
                    {pl.isPrivate ? <LockIcon size={18} /> : <PlaylistIcon size={18} />}
                  </span>
                  <span className="font-semibold text-gag-text truncate">{pl.name}</span>
                  <span className="text-xs font-medium text-gag-muted bg-gag-cardHover px-2 py-0.5 rounded-full shrink-0">
                    {playlistSounds.length}
                  </span>
                </button>
                <button
                  onClick={() => onDeletePlaylist(pl.id)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-gag-subtle hover:text-gag-red hover:bg-gag-cardHover transition"
                  title="Delete playlist"
                >
                  <TrashIcon size={16} />
                </button>
                <button
                  onClick={() => {
                    setExpandedId(isExpanded ? null : pl.id);
                    setAddingToPlaylistId(null);
                  }}
                  className={`w-8 h-8 rounded-lg flex items-center justify-center text-gag-muted hover:text-gag-text hover:bg-gag-cardHover transition ${isExpanded ? 'rotate-180' : ''}`}
                >
                  <ChevronDownIcon size={18} />
                </button>
              </div>

              {isExpanded && (
                <div className="border-t border-gag-border p-4">
                  {playlistSounds.length === 0 && addingToPlaylistId !== pl.id && (
                    <p className="text-gag-muted text-sm text-center py-5">
                      This playlist is empty. Add some sounds below.
                    </p>
                  )}

                  {playlistSounds.length > 0 && (
                    <div className="space-y-0.5 mb-3">
                      {playlistSounds.map((sound) => (
                        <SoundRow
                          key={sound.id}
                          sound={sound}
                          isPlaying={currentSoundId === sound.id}
                          onPlay={() => onPlaySound(sound)}
                          onLike={() => onLike(sound)}
                          onDislike={() => onDislike(sound)}
                          playlists={playlists}
                          onAddToPlaylist={onAddToPlaylist}
                          onDownload={onDownload}
                          currentPlaylistId={pl.id}
                          onRemoveFromPlaylist={onRemoveFromPlaylist}
                          canDelete={sound.ownerId != null && sound.ownerId === currentUserId}
                          onDeleteSound={onDeleteSound}
                        />
                      ))}
                    </div>
                  )}

                  <div className="border-t border-gag-border pt-3">
                    {addingToPlaylistId === pl.id ? (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={addSoundSearch}
                          onChange={(e) => setAddSoundSearch(e.target.value)}
                          placeholder="Search sounds to add"
                          autoFocus
                          className="w-full px-3 py-2 rounded-lg bg-gag-bg border border-gag-border text-gag-text text-sm
                                     placeholder-gag-subtle focus:outline-none focus:border-gag-accent transition"
                        />
                        <div className="max-h-64 overflow-y-auto space-y-0.5 pt-1">
                          {filteredAddSounds.map((s) => (
                            <button
                              key={s.id}
                              onClick={() => onAddToPlaylist(pl.id, s.id)}
                              className="w-full flex items-center gap-3 px-2 py-1.5 rounded-lg hover:bg-gag-fill transition group text-left"
                            >
                              <span className="w-9 h-9 shrink-0 rounded-lg bg-gag-fill border border-gag-border flex items-center justify-center text-lg">
                                {s.emoji}
                              </span>
                              <span className="flex-1 min-w-0 text-sm text-gag-text truncate">{s.name}</span>
                              <span className="shrink-0 flex items-center gap-1 text-xs font-semibold text-gag-accent opacity-0 group-hover:opacity-100 transition">
                                <PlusIcon size={14} /> Add
                              </span>
                            </button>
                          ))}
                        </div>
                        {filteredAddSounds.length === 0 && (
                          <p className="text-gag-muted text-xs py-2 text-center">
                            {addSoundSearch ? 'No matching sounds' : 'All sounds already added.'}
                          </p>
                        )}
                        <button
                          onClick={() => {
                            setAddingToPlaylistId(null);
                            setAddSoundSearch('');
                          }}
                          className="text-xs text-gag-muted hover:text-gag-text font-semibold transition"
                        >
                          Done
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setAddingToPlaylistId(pl.id)}
                        className="flex items-center gap-1.5 text-sm font-semibold text-gag-accent hover:text-gag-accentHover transition"
                      >
                        <PlusIcon size={16} /> Add sounds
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
