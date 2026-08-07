import { useState, type ComponentType } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Download,
  ListMusic,
  MoreHorizontal,
  Pencil,
  ThumbsDown,
  Trash2,
} from 'lucide-react';
import type { Playlist, Sound } from '../types';
import type { SoundActions } from './soundActions';

function MenuItem({
  icon: Icon,
  label,
  onClick,
  tone = 'default',
  disabled = false,
}: {
  icon: ComponentType<{ size?: number | string; className?: string }>;
  label: string;
  onClick: () => void;
  tone?: 'default' | 'danger';
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium transition text-left
        ${disabled
          ? 'text-faint cursor-default'
          : tone === 'danger'
            ? 'text-stop hover:bg-stop/10'
            : 'text-muted hover:text-ink hover:bg-fill'}`}
    >
      <Icon size={15} className="shrink-0" />
      <span className="truncate">{label}</span>
    </button>
  );
}

/**
 * The "⋯" popover shared by pads and list rows: dislike, download,
 * add-to-playlist, and (for the owner) edit/delete.
 */
export default function SoundMenu({
  sound,
  playlists,
  isOwner,
  actions,
  className = '',
}: {
  sound: Sound;
  playlists: Playlist[];
  isOwner: boolean;
  actions: SoundActions;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  const run = (fn: () => void) => () => {
    fn();
    close();
  };

  return (
    <div className={`relative ${className}`}>
      <button
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
        aria-label={`More actions for ${sound.name}`}
        aria-expanded={open}
        className={`w-7 h-7 rounded-lg flex items-center justify-center border transition
          ${open
            ? 'bg-raised border-line text-ink'
            : 'bg-panel/80 border-line text-muted hover:text-ink hover:bg-raised'}`}
      >
        <MoreHorizontal size={15} />
      </button>

      <AnimatePresence>
        {open && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={(e) => {
                e.stopPropagation();
                close();
              }}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: -4 }}
              transition={{ duration: 0.14 }}
              onClick={(e) => e.stopPropagation()}
              className="absolute right-0 top-8 z-50 w-56 bg-panel border border-line rounded-xl shadow-pop py-1.5 origin-top-right"
            >
              <MenuItem
                icon={ThumbsDown}
                label={sound.userDisliked ? 'Remove dislike' : 'Dislike'}
                onClick={run(() => actions.dislike(sound))}
              />
              <MenuItem icon={Download} label="Download" onClick={run(() => actions.download(sound))} />

              <div className="my-1.5 border-t border-line" />
              <div className="px-3 pt-1 pb-1.5 silkscreen text-faint">add to playlist</div>
              {playlists.length === 0 ? (
                <p className="px-3 pb-1.5 text-xs text-faint">No playlists yet.</p>
              ) : (
                playlists.map((p) => {
                  const added = p.soundIds.includes(sound.id);
                  return (
                    <MenuItem
                      key={p.id}
                      icon={added ? Check : ListMusic}
                      label={p.name}
                      disabled={added}
                      onClick={run(() => actions.addToPlaylist(p.id, sound.id))}
                    />
                  );
                })
              )}

              {isOwner && (
                <>
                  <div className="my-1.5 border-t border-line" />
                  <MenuItem icon={Pencil} label="Edit sound" onClick={run(() => actions.edit(sound))} />
                  <MenuItem
                    icon={Trash2}
                    label="Delete sound"
                    tone="danger"
                    onClick={run(() => actions.remove(sound))}
                  />
                </>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
