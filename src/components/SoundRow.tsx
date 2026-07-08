import { useState, useEffect, useCallback } from 'react';
import type { Sound, Playlist } from '../types';

interface SoundRowProps {
  sound: Sound;
  isPlaying: boolean;
  onPlay: () => void;
  onLike: () => void;
  onDislike: () => void;
  playlists: Playlist[];
  onAddToPlaylist: (playlistId: number, soundId: number) => void;
  /** If set, this card is rendered inside a playlist — enables "Remove from Playlist" */
  currentPlaylistId?: number;
  onRemoveFromPlaylist?: (playlistId: number, soundId: number) => void;
  /** Owner-only: allow deleting the sound entirely. */
  canDelete?: boolean;
  onDeleteSound?: (soundId: number) => void;
  gradient?: string;
}

const SoundRow = ({
  sound,
  isPlaying,
  onPlay,
  onLike,
  onDislike,
  playlists,
  onAddToPlaylist,
  currentPlaylistId,
  onRemoveFromPlaylist,
  canDelete,
  onDeleteSound,
  gradient = 'from-violet-600 to-indigo-500',
}: SoundRowProps) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPos, setMenuPos] = useState({ x: 0, y: 0 });
  const [showPlaylistPicker, setShowPlaylistPicker] = useState(false);

  const closeMenu = useCallback(() => {
    setMenuOpen(false);
    setShowPlaylistPicker(false);
  }, []);

  useEffect(() => {
    if (menuOpen) {
      document.addEventListener('click', closeMenu);
      document.addEventListener('contextmenu', closeMenu);
    }
    return () => {
      document.removeEventListener('click', closeMenu);
      document.removeEventListener('contextmenu', closeMenu);
    };
  }, [menuOpen, closeMenu]);

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setMenuPos({ x: e.clientX, y: e.clientY });
    setMenuOpen(true);
    setShowPlaylistPicker(false);
  };

  const isInsidePlaylist = currentPlaylistId !== undefined;

  return (
    <>
      <div
        onContextMenu={handleContextMenu}
        className={`group rounded-xl overflow-hidden transition-all duration-200
          hover:-translate-y-0.5 hover:shadow-xl active:translate-y-0 active:scale-[0.98]
          ${isPlaying ? 'ring-2 ring-gag-accent shadow-lg shadow-gag-accent/30 scale-[1.02]' : 'shadow-md'}`}
      >
        <button
          onClick={onPlay}
          className={`w-full bg-gradient-to-br ${gradient} px-3 py-4 flex flex-col items-center justify-center cursor-pointer relative rounded-t-xl`}
        >
          {isPlaying && <div className="absolute inset-0 bg-black/20 animate-pulse rounded-t-xl" />}
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-all rounded-t-xl" />

          {!sound.isPublic && (
            <span
              className="absolute top-1.5 right-1.5 z-10 text-[10px] bg-black/40 rounded-full w-5 h-5 flex items-center justify-center"
              title="Private — only you can see this"
            >
              🔒
            </span>
          )}

          <span
            className={`text-4xl drop-shadow-lg relative z-10 transition-transform duration-200
              ${isPlaying ? '' : 'group-hover:scale-110 group-hover:-rotate-6'}`}
          >
            {sound.emoji}
          </span>
          <span className="meme-caption text-white text-xs text-center leading-tight drop-shadow-lg relative z-10 mt-2 truncate w-full px-1">
            {sound.name}
          </span>
          {isPlaying && (
            <div className="flex gap-0.5 items-end h-3 mt-1.5 relative z-10">
              {[0, 0.15, 0.3, 0.45, 0.6].map((delay, i) => (
                <div
                  key={i}
                  className="w-1 bg-white rounded-full animate-[wave_0.8s_ease-in-out_infinite]"
                  style={{ animationDelay: `${delay}s`, height: [5, 8, 12, 8, 5][i] }}
                />
              ))}
            </div>
          )}
        </button>

        {/* Bottom bar: YouTube-style like/dislike pill (toggleable) */}
        <div className="bg-gag-card px-2 py-1.5 flex items-center justify-center border-t border-gag-border rounded-b-xl">
          <div className="flex items-center bg-[#272727] rounded-full overflow-hidden">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onLike();
              }}
              className={`flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold transition-colors cursor-pointer
                ${sound.userLiked ? 'text-gag-green bg-gag-green/15' : 'text-gag-muted hover:text-gag-green hover:bg-white/5'}`}
            >
              <span>👍</span>
              <span>{sound.likes}</span>
            </button>
            <div className="w-px h-4 bg-[#505050]" />
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDislike();
              }}
              className={`flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold transition-colors cursor-pointer
                ${sound.userDisliked ? 'text-gag-red bg-gag-red/15' : 'text-gag-muted hover:text-gag-red hover:bg-white/5'}`}
            >
              <span>👎</span>
              <span>{sound.dislikes}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Spotify-style right-click context menu */}
      {menuOpen && (
        <div
          className="fixed z-[200] w-48 bg-[#282828] border border-[#3e3e3e] rounded-lg shadow-2xl py-1 animate-fade-in"
          style={{ left: menuPos.x, top: menuPos.y, boxShadow: '0 16px 48px rgba(0,0,0,0.6)' }}
          onClick={(e) => e.stopPropagation()}
        >
          {!showPlaylistPicker ? (
            <>
              <button
                onClick={() => {
                  onPlay();
                  closeMenu();
                }}
                className="w-full flex items-center gap-3 px-3 py-2 text-sm font-semibold text-[#e8e8e8] hover:bg-[#3e3e3e] transition-colors text-left"
              >
                ▶️ Play
              </button>

              {isInsidePlaylist ? (
                <button
                  onClick={() => {
                    onRemoveFromPlaylist?.(currentPlaylistId!, sound.id);
                    closeMenu();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2 text-sm font-semibold text-gag-red hover:bg-[#3e3e3e] transition-colors text-left"
                >
                  ✕ Remove from Playlist
                </button>
              ) : (
                <button
                  onClick={() => setShowPlaylistPicker(true)}
                  className="w-full flex items-center justify-between px-3 py-2 text-sm font-semibold text-[#e8e8e8] hover:bg-[#3e3e3e] transition-colors text-left"
                >
                  <span>📋 Add to Playlist</span>
                  <span className="text-xs text-[#999]">›</span>
                </button>
              )}

              <div className="border-t border-[#3e3e3e] my-1" />
              <button
                onClick={() => {
                  onLike();
                  closeMenu();
                }}
                className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-semibold transition-colors text-left
                  ${sound.userLiked ? 'text-gag-green' : 'text-[#e8e8e8] hover:bg-[#3e3e3e]'}`}
              >
                👍 {sound.userLiked ? 'Liked' : 'Like'}
              </button>
              <button
                onClick={() => {
                  onDislike();
                  closeMenu();
                }}
                className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-semibold transition-colors text-left
                  ${sound.userDisliked ? 'text-gag-red' : 'text-[#e8e8e8] hover:bg-[#3e3e3e]'}`}
              >
                👎 {sound.userDisliked ? 'Disliked' : 'Dislike'}
              </button>

              {canDelete && onDeleteSound && (
                <>
                  <div className="border-t border-[#3e3e3e] my-1" />
                  <button
                    onClick={() => {
                      onDeleteSound(sound.id);
                      closeMenu();
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2 text-sm font-semibold text-gag-red hover:bg-[#3e3e3e] transition-colors text-left"
                  >
                    🗑️ Delete Sound
                  </button>
                </>
              )}
            </>
          ) : (
            <>
              <button
                onClick={() => setShowPlaylistPicker(false)}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs font-bold text-[#999] hover:text-white hover:bg-[#3e3e3e] transition-colors text-left"
              >
                ‹ Back
              </button>
              <div className="border-t border-[#3e3e3e] my-1" />
              <div className="max-h-40 overflow-y-auto">
                {playlists.length === 0 && (
                  <p className="px-3 py-2 text-xs text-[#999] font-semibold">No playlists yet</p>
                )}
                {playlists.map((pl) => {
                  const alreadyInPlaylist = pl.soundIds.includes(sound.id);
                  return (
                    <button
                      key={pl.id}
                      onClick={() => {
                        if (!alreadyInPlaylist) onAddToPlaylist(pl.id, sound.id);
                        closeMenu();
                      }}
                      className={`w-full flex items-center gap-2 px-3 py-2 text-sm font-semibold transition-colors text-left
                        ${alreadyInPlaylist ? 'text-[#666] cursor-default' : 'text-[#e8e8e8] hover:bg-[#3e3e3e]'}`}
                      disabled={alreadyInPlaylist}
                    >
                      {alreadyInPlaylist ? '✓' : '📁'} {pl.name}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
};

export default SoundRow;
