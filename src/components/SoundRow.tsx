import { useState, useEffect, useCallback } from 'react';
import type { Sound, Playlist } from '../types';
import { pluralPlays } from '../utils/format';
import {
  PlayIcon,
  PauseIcon,
  PlusIcon,
  ThumbUpIcon,
  ThumbDownIcon,
  TrashIcon,
  LockIcon,
  MoreIcon,
  CloseIcon,
  DownloadIcon,
} from './icons';

interface SoundRowProps {
  sound: Sound;
  isPlaying: boolean;
  onPlay: () => void;
  onLike: () => void;
  onDislike: () => void;
  playlists: Playlist[];
  onAddToPlaylist: (playlistId: number, soundId: number) => void;
  onDownload?: (sound: Sound) => void;
  currentPlaylistId?: number;
  onRemoveFromPlaylist?: (playlistId: number, soundId: number) => void;
  canDelete?: boolean;
  onDeleteSound?: (soundId: number) => void;
}

const SoundRow = ({
  sound,
  isPlaying,
  onPlay,
  onLike,
  onDislike,
  playlists,
  onAddToPlaylist,
  onDownload,
  currentPlaylistId,
  onRemoveFromPlaylist,
  canDelete,
  onDeleteSound,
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

  const openMenuAt = (x: number, y: number) => {
    setMenuPos({ x: Math.min(x, window.innerWidth - 220), y: Math.min(y, window.innerHeight - 280) });
    setMenuOpen(true);
    setShowPlaylistPicker(false);
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    openMenuAt(e.clientX, e.clientY);
  };

  const handleMoreClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    openMenuAt(r.right - 210, r.bottom + 6);
  };

  const isInsidePlaylist = currentPlaylistId !== undefined;
  const menuItem = 'w-full flex items-center gap-2.5 px-3 py-2 text-[13px] font-medium transition text-left';

  return (
    <>
      <div
        onClick={onPlay}
        onContextMenu={handleContextMenu}
        className={`group relative flex items-center gap-3 pl-2 pr-2.5 py-2 rounded-xl cursor-pointer transition-colors
          ${isPlaying ? 'bg-gag-accent/[0.08]' : 'hover:bg-gag-fill'}`}
      >
        {/* Cover + play overlay */}
        <div className={`relative w-11 h-11 shrink-0 rounded-lg overflow-hidden flex items-center justify-center border
          ${isPlaying ? 'border-gag-accent/40 bg-gag-accent/10' : 'border-gag-border bg-gag-fill'}`}>
          <span className="text-[22px] leading-none">{sound.emoji}</span>
          <span className={`absolute inset-0 bg-black/50 flex items-center justify-center text-white transition-opacity
            ${isPlaying ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
            {isPlaying ? <PauseIcon size={16} /> : <PlayIcon size={16} />}
          </span>
        </div>

        {/* Title */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className={`text-sm font-medium truncate ${isPlaying ? 'text-gag-accent' : 'text-gag-text'}`} title={sound.name}>
              {sound.name}
            </span>
            {!sound.isPublic && <LockIcon size={12} className="text-gag-subtle shrink-0" />}
          </div>
          <div className="flex items-center gap-1.5 mt-0.5 h-3.5">
            {isPlaying ? (
              <span className="flex items-center gap-1.5 text-[11px] text-gag-accent font-medium">
                <span className="flex items-end gap-[2px] h-3">
                  {[0, 0.15, 0.3].map((d) => (
                    <span key={d} className="w-[2.5px] rounded-full bg-gag-accent animate-wave" style={{ animationDelay: `${d}s` }} />
                  ))}
                </span>
                Now playing
              </span>
            ) : (
              <span className="text-[11px] text-gag-subtle truncate">
                {sound.source === 'upload' ? 'Your upload' : 'Meme sound'}
                {sound.playCount > 0 && (
                  <span className="tnum"> · {pluralPlays(sound.playCount)}</span>
                )}
              </span>
            )}
          </div>
        </div>

        {/* Reactions */}
        <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={onLike}
            className={`tnum flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold transition
              ${sound.userLiked ? 'text-gag-accent bg-gag-accent/10' : 'text-gag-muted hover:text-gag-text hover:bg-gag-fillStrong'}`}
          >
            <ThumbUpIcon size={13} /> {sound.likes}
          </button>
          <button
            onClick={onDislike}
            className={`tnum flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold transition
              ${sound.userDisliked ? 'text-gag-red bg-gag-red/10' : 'text-gag-muted hover:text-gag-text hover:bg-gag-fillStrong'}`}
          >
            <ThumbDownIcon size={13} /> {sound.dislikes}
          </button>
        </div>

        {/* More */}
        <button
          onClick={handleMoreClick}
          className="shrink-0 w-8 h-8 rounded-md flex items-center justify-center text-gag-subtle hover:text-gag-text hover:bg-gag-fillStrong transition opacity-0 group-hover:opacity-100 focus:opacity-100"
          title="More"
        >
          <MoreIcon size={16} />
        </button>
      </div>

      {/* Context menu */}
      {menuOpen && (
        <div
          className="fixed z-[200] w-52 bg-gag-card/95 backdrop-blur-xl border border-gag-border rounded-xl shadow-pop py-1.5 animate-scale-in"
          style={{ left: menuPos.x, top: menuPos.y }}
          onClick={(e) => e.stopPropagation()}
        >
          {!showPlaylistPicker ? (
            <>
              <button onClick={() => { onPlay(); closeMenu(); }} className={`${menuItem} text-gag-text hover:bg-gag-fillStrong`}>
                <PlayIcon size={15} className="text-gag-muted" /> Play
              </button>
              {isInsidePlaylist ? (
                <button onClick={() => { onRemoveFromPlaylist?.(currentPlaylistId!, sound.id); closeMenu(); }} className={`${menuItem} text-gag-text hover:bg-gag-fillStrong`}>
                  <CloseIcon size={15} className="text-gag-muted" /> Remove from playlist
                </button>
              ) : (
                <button onClick={() => setShowPlaylistPicker(true)} className={`${menuItem} justify-between text-gag-text hover:bg-gag-fillStrong`}>
                  <span className="flex items-center gap-2.5"><PlusIcon size={15} className="text-gag-muted" /> Add to playlist</span>
                  <span className="text-gag-subtle">›</span>
                </button>
              )}
              <div className="my-1 mx-2 border-t border-gag-border" />
              <button onClick={() => { onLike(); closeMenu(); }} className={`${menuItem} ${sound.userLiked ? 'text-gag-accent' : 'text-gag-text hover:bg-gag-fillStrong'}`}>
                <ThumbUpIcon size={15} className={sound.userLiked ? '' : 'text-gag-muted'} /> {sound.userLiked ? 'Liked' : 'Like'}
              </button>
              <button onClick={() => { onDislike(); closeMenu(); }} className={`${menuItem} ${sound.userDisliked ? 'text-gag-red' : 'text-gag-text hover:bg-gag-fillStrong'}`}>
                <ThumbDownIcon size={15} className={sound.userDisliked ? '' : 'text-gag-muted'} /> {sound.userDisliked ? 'Disliked' : 'Dislike'}
              </button>
              {onDownload && (
                <button onClick={() => { onDownload(sound); closeMenu(); }} className={`${menuItem} text-gag-text hover:bg-gag-fillStrong`}>
                  <DownloadIcon size={15} className="text-gag-muted" /> Download
                </button>
              )}
              {canDelete && onDeleteSound && (
                <>
                  <div className="my-1 mx-2 border-t border-gag-border" />
                  <button onClick={() => { onDeleteSound(sound.id); closeMenu(); }} className={`${menuItem} text-gag-red hover:bg-gag-fillStrong`}>
                    <TrashIcon size={15} /> Delete sound
                  </button>
                </>
              )}
            </>
          ) : (
            <>
              <button onClick={() => setShowPlaylistPicker(false)} className={`${menuItem} text-gag-muted hover:text-gag-text hover:bg-gag-fillStrong`}>
                ‹ Back
              </button>
              <div className="my-1 mx-2 border-t border-gag-border" />
              <div className="max-h-48 overflow-y-auto">
                {playlists.length === 0 && <p className="px-3 py-2 text-xs text-gag-subtle">No playlists yet</p>}
                {playlists.map((pl) => {
                  const already = pl.soundIds.includes(sound.id);
                  return (
                    <button
                      key={pl.id}
                      onClick={() => { if (!already) onAddToPlaylist(pl.id, sound.id); closeMenu(); }}
                      className={`${menuItem} ${already ? 'text-gag-subtle cursor-default' : 'text-gag-text hover:bg-gag-fillStrong'}`}
                      disabled={already}
                    >
                      {already ? '✓' : <PlusIcon size={14} className="text-gag-muted" />} {pl.name}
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
