import { useEffect, useRef, useState } from 'react';
import { Download, FolderPlus, MoreVertical, Pencil, Trash2 } from 'lucide-react';
import * as api from '../../api';
import { ApiError } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useSoundStore } from '../../context/SoundStoreContext';
import { useToast } from '../../context/ToastContext';
import type { Sound } from '../../types';
import CratePicker from '../modals/CratePicker';
import EditSoundModal from '../modals/EditSoundModal';
import { ConfirmDialog } from '../ui';

interface SoundMenuProps {
  sound: Sound;
  /** Open upward (pads sit low in their cards; rows prefer downward). */
  up?: boolean;
}

/** The kebab: everything you can do to a sound that isn't playing it. */
export default function SoundMenu({ sound, up = false }: SoundMenuProps) {
  const { user } = useAuth();
  const { removeSound } = useSoundStore();
  const { toast } = useToast();

  const [open, setOpen] = useState(false);
  const [dialog, setDialog] = useState<'edit' | 'delete' | 'crate' | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const own = user != null && sound.ownerId === user.id;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const download = async () => {
    setOpen(false);
    try {
      await api.downloadSound(sound);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Download failed.', 'error');
    }
  };

  const destroy = async () => {
    setDialog(null);
    try {
      await api.deleteSound(sound.id);
      removeSound(sound.id);
      toast('gone. like it never happened. 🫥');
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Delete failed.', 'error');
    }
  };

  const itemClass =
    'flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm font-semibold text-ink hover:bg-overlay';

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label={`More actions for ${sound.name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex h-7 w-7 items-center justify-center rounded-md text-muted transition-colors hover:bg-overlay hover:text-ink"
      >
        <MoreVertical size={15} />
      </button>

      {open && (
        <div
          role="menu"
          aria-label={`Actions for ${sound.name}`}
          className={`chunk absolute right-0 z-30 min-w-44 bg-surface p-1 shadow-hard ${
            up ? 'bottom-full mb-1' : 'top-full mt-1'
          }`}
        >
          <button
            type="button"
            role="menuitem"
            className={itemClass}
            onClick={() => {
              setOpen(false);
              setDialog('crate');
            }}
          >
            <FolderPlus size={14} /> add to crate
          </button>
          {own && (
            <button
              type="button"
              role="menuitem"
              className={itemClass}
              onClick={() => {
                setOpen(false);
                setDialog('edit');
              }}
            >
              <Pencil size={14} /> edit
            </button>
          )}
          <button type="button" role="menuitem" className={itemClass} onClick={download}>
            <Download size={14} /> download
          </button>
          {own && (
            <button
              type="button"
              role="menuitem"
              className={`${itemClass} text-coral hover:bg-coral/10`}
              onClick={() => {
                setOpen(false);
                setDialog('delete');
              }}
            >
              <Trash2 size={14} /> delete
            </button>
          )}
        </div>
      )}

      {dialog === 'crate' && <CratePicker sound={sound} onClose={() => setDialog(null)} />}
      {dialog === 'edit' && <EditSoundModal sound={sound} onClose={() => setDialog(null)} />}
      {dialog === 'delete' && (
        <ConfirmDialog
          title={`delete “${sound.name}”?`}
          body="This yeets it permanently — off the board, out of every crate. There is no undo."
          confirmLabel="delete forever"
          onConfirm={destroy}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
}
