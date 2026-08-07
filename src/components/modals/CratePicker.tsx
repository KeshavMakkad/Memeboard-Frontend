import { useEffect, useState, type FormEvent } from 'react';
import { Check, Package, Plus } from 'lucide-react';
import * as api from '../../api';
import { ApiError } from '../../api';
import { useToast } from '../../context/ToastContext';
import type { Playlist, Sound } from '../../types';
import { Button, Modal, Skeleton, inputClass } from '../ui';

interface CratePickerProps {
  sound: Sound;
  onClose: () => void;
}

/** Toggle a sound in and out of your crates; spin up a new crate inline. */
export default function CratePicker({ sound, onClose }: CratePickerProps) {
  const { toast } = useToast();
  const [crates, setCrates] = useState<Playlist[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [busyId, setBusyId] = useState<number | 'create' | null>(null);

  useEffect(() => {
    api
      .listPlaylists()
      .then(setCrates)
      .catch((err) =>
        setError(err instanceof ApiError ? err.message : 'Could not load your crates.'),
      );
  }, []);

  const toggle = async (crate: Playlist) => {
    const inCrate = crate.soundIds.includes(sound.id);
    setBusyId(crate.id);
    // Optimistic flip; the server response reconciles.
    setCrates(
      (cs) =>
        cs &&
        cs.map((c) =>
          c.id === crate.id
            ? {
                ...c,
                soundIds: inCrate
                  ? c.soundIds.filter((id) => id !== sound.id)
                  : [...c.soundIds, sound.id],
              }
            : c,
        ),
    );
    try {
      const fresh = inCrate
        ? await api.removeSoundFromPlaylist(crate.id, sound.id)
        : await api.addSoundToPlaylist(crate.id, sound.id);
      setCrates((cs) => cs && cs.map((c) => (c.id === fresh.id ? fresh : c)));
      toast(inCrate ? `out of “${crate.name}”` : `yeeted into “${crate.name}” 📦`);
    } catch (err) {
      setCrates((cs) => cs && cs.map((c) => (c.id === crate.id ? crate : c)));
      toast(err instanceof ApiError ? err.message : 'Crate update failed.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const create = async (e: FormEvent) => {
    e.preventDefault();
    const name = newName.trim();
    if (!name) return;
    setBusyId('create');
    try {
      const crate = await api.createPlaylist(name);
      const withSound = await api.addSoundToPlaylist(crate.id, sound.id);
      setCrates((cs) => (cs ? [withSound, ...cs] : [withSound]));
      setNewName('');
      toast(`“${name}” exists now, and it slaps 📦`);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Could not create the crate.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Modal title={`crate “${sound.name}”`} onClose={onClose}>
      {error ? (
        <p role="alert" className="text-sm font-semibold text-coral">
          {error}
        </p>
      ) : crates === null ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-11" />
          ))}
        </div>
      ) : (
        <>
          {crates.length === 0 && (
            <p className="mb-3 text-sm text-muted">
              no crates yet. name one below and this sound moves in first.
            </p>
          )}
          <ul className="mb-4 max-h-64 space-y-1 overflow-y-auto">
            {crates.map((crate) => {
              const inCrate = crate.soundIds.includes(sound.id);
              return (
                <li key={crate.id}>
                  <button
                    type="button"
                    aria-pressed={inCrate}
                    disabled={busyId === crate.id}
                    onClick={() => toggle(crate)}
                    className={`flex w-full items-center gap-3 rounded-lg border-2 px-3 py-2 text-left text-sm font-bold transition-colors ${
                      inCrate
                        ? 'border-edge bg-cyan/15 text-ink'
                        : 'border-line hover:border-edge'
                    }`}
                  >
                    <Package size={16} className="shrink-0 text-muted" aria-hidden />
                    <span className="min-w-0 flex-1 truncate">{crate.name}</span>
                    <span className="sticker tnum text-faint">{crate.soundIds.length}</span>
                    {inCrate && <Check size={16} className="shrink-0 text-cyan-text" aria-hidden />}
                  </button>
                </li>
              );
            })}
          </ul>
          <form onSubmit={create} className="flex gap-2">
            <label htmlFor="new-crate" className="sr-only">
              New crate name
            </label>
            <input
              id="new-crate"
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className={inputClass}
              placeholder="new crate name…"
            />
            <Button type="submit" variant="volt" disabled={busyId === 'create' || !newName.trim()}>
              <Plus size={16} /> make it
            </Button>
          </form>
        </>
      )}
    </Modal>
  );
}
