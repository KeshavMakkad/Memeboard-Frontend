import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Lock, Package, Plus } from 'lucide-react';
import * as api from '../api';
import { ApiError } from '../api';
import { Button, EmptyState, Skeleton, inputClass } from '../components/ui';
import { useToast } from '../context/ToastContext';
import type { Playlist } from '../types';

/** All your crates. A crate is a playlist for people who own milk crates. */
export default function CratesView() {
  const { toast } = useToast();
  const [crates, setCrates] = useState<Playlist[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    api
      .listPlaylists()
      .then(setCrates)
      .catch((err) =>
        setError(err instanceof ApiError ? err.message : 'Could not load your crates.'),
      );
  }, []);

  const create = async (e: FormEvent) => {
    e.preventDefault();
    const name = newName.trim();
    if (!name) return;
    setCreating(true);
    try {
      const crate = await api.createPlaylist(name);
      setCrates((cs) => (cs ? [crate, ...cs] : [crate]));
      setNewName('');
      toast(`“${name}” exists now 📦`);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Could not create the crate.', 'error');
    } finally {
      setCreating(false);
    }
  };

  return (
    <section aria-label="Crates" data-testid="crates">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">crates</h1>
          <p className="sticker mt-1 text-faint">
            {crates ? `${crates.length} in the stack` : 'counting…'}
          </p>
        </div>
        <form onSubmit={create} className="flex w-full gap-2 sm:w-auto">
          <label htmlFor="crate-name" className="sr-only">
            New crate name
          </label>
          <input
            id="crate-name"
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className={`${inputClass} sm:w-56`}
            placeholder="name a new crate…"
          />
          <Button type="submit" variant="volt" disabled={creating || !newName.trim()}>
            <Plus size={16} /> make it
          </Button>
        </form>
      </div>

      {error ? (
        <EmptyState emoji="💀" title="crates broke">
          {error}
        </EmptyState>
      ) : crates === null ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
      ) : crates.length === 0 ? (
        <EmptyState emoji="📦" title="zero crates">
          hoarding is a lifestyle. name a crate above, then feed it sounds from any pad's ⋯ menu.
        </EmptyState>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {crates.map((crate) => (
            <Link
              key={crate.id}
              to={`/crates/${crate.id}`}
              className="chunk chunk-press flex flex-col gap-2 bg-card p-4 transition-colors hover:bg-overlay"
            >
              <span className="flex items-center gap-2">
                <Package size={18} className="text-volt" aria-hidden />
                <span className="min-w-0 flex-1 truncate font-display text-base font-bold">
                  {crate.name}
                </span>
                {crate.isPrivate && <Lock size={13} aria-label="Private" className="text-muted" />}
              </span>
              <span className="sticker tnum text-faint">
                {crate.soundIds.length} {crate.soundIds.length === 1 ? 'sound' : 'sounds'}
              </span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
