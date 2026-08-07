import { useMemo, useState, type FormEvent } from 'react';
import { ListMusic, Lock, Plus, Trash2, X } from 'lucide-react';
import type { Playlist, Sound } from '../types';
import type { SoundActions } from './soundActions';
import SoundListRow from './SoundListRow';
import { EmptyState, LedDot, Switch } from './ui';

export default function PlaylistsView({
  playlists,
  sounds,
  currentUserId,
  activeId,
  isPlaying,
  actions,
  onCreate,
  onDelete,
  onRemoveSound,
}: {
  playlists: Playlist[];
  sounds: Sound[];
  currentUserId: number | null;
  activeId: number | null;
  isPlaying: boolean;
  actions: SoundActions;
  onCreate: (name: string, isPrivate: boolean) => Promise<void>;
  onDelete: (id: number) => void;
  onRemoveSound: (playlistId: number, soundId: number) => void;
}) {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [busy, setBusy] = useState(false);

  const selected =
    playlists.find((p) => p.id === selectedId) ?? playlists[0] ?? null;

  const soundById = useMemo(() => new Map(sounds.map((s) => [s.id, s])), [sounds]);
  const tracks = selected
    ? selected.soundIds.map((id) => soundById.get(id)).filter((s): s is Sound => Boolean(s))
    : [];

  const create = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    try {
      await onCreate(trimmed, isPrivate);
      setName('');
      setIsPrivate(false);
    } catch {
      // Error already surfaced as a toast upstream; keep the form filled.
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
      <div className="grid md:grid-cols-[280px_1fr] gap-6 items-start">
        {/* Left rail: create + list */}
        <div className="space-y-5">
          <form onSubmit={create} className="bg-panel border border-line rounded-2xl p-4 space-y-3">
            <div className="silkscreen text-faint">new playlist</div>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Certified Bangers"
              maxLength={120}
              aria-label="Playlist name"
              className="w-full px-3 py-2 rounded-xl bg-fill border border-line text-sm text-ink
                         focus:outline-none focus:border-led transition"
            />
            <Switch
              checked={isPrivate}
              onChange={setIsPrivate}
              label="Private"
              hint="Only you can see it"
            />
            <button
              type="submit"
              disabled={!name.trim() || busy}
              className="w-full flex items-center justify-center gap-2 py-2 rounded-xl grad-accent
                         text-sm font-bold hover:brightness-110 transition disabled:opacity-50"
            >
              <Plus size={15} />
              Create
            </button>
          </form>

          <div>
            <div className="flex items-center gap-2 mb-2 px-1">
              <LedDot />
              <h2 className="silkscreen text-muted">crate storage</h2>
              <span className="text-[11px] text-faint tnum ml-auto">{playlists.length}</span>
            </div>
            <div className="space-y-1">
              {playlists.map((p) => {
                const isSel = selected?.id === p.id;
                return (
                  <div
                    key={p.id}
                    className={`group flex items-center gap-2 rounded-xl border transition
                      ${isSel ? 'border-led/50 bg-led/5' : 'border-transparent hover:bg-fill'}`}
                  >
                    <button
                      onClick={() => setSelectedId(p.id)}
                      className="flex-1 min-w-0 flex items-center gap-2.5 px-3 py-2.5 text-left"
                    >
                      <ListMusic size={15} className={isSel ? 'text-led' : 'text-faint'} />
                      <span className="text-sm font-semibold text-ink truncate">{p.name}</span>
                      {p.isPrivate && <Lock size={11} className="text-faint shrink-0" />}
                      <span className="silkscreen text-faint tnum ml-auto shrink-0">
                        {p.soundIds.length}
                      </span>
                    </button>
                    <button
                      onClick={() => onDelete(p.id)}
                      aria-label={`Delete playlist ${p.name}`}
                      className="mr-2 w-7 h-7 rounded-lg items-center justify-center text-faint hover:text-stop
                                 hover:bg-stop/10 transition hidden group-hover:flex focus-visible:flex shrink-0"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                );
              })}
              {playlists.length === 0 && (
                <p className="px-3 py-2 text-xs text-faint">
                  No playlists yet — name your first crate above.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Right: selected playlist tracks */}
        <div className="min-w-0">
          {selected === null ? (
            <EmptyState
              emoji="📦"
              title="No playlist selected"
              hint="Create one on the left, then add sounds from any pad's ⋯ menu."
            />
          ) : (
            <>
              <div className="flex items-baseline gap-2.5 mb-3 px-1">
                <h2 className="text-lg font-extrabold tracking-tight truncate">{selected.name}</h2>
                {selected.isPrivate && (
                  <span className="silkscreen text-faint inline-flex items-center gap-1">
                    <Lock size={10} /> private
                  </span>
                )}
                <span className="silkscreen text-faint tnum ml-auto shrink-0">
                  {tracks.length} sound{tracks.length === 1 ? '' : 's'}
                </span>
              </div>

              {tracks.length === 0 ? (
                <EmptyState
                  emoji="🕳️"
                  title="this crate is empty. tragic."
                  hint="find a pad on the board, hit ⋯, and yeet it in here."
                />
              ) : (
                <div className="space-y-0.5">
                  {tracks.map((s) => (
                    <SoundListRow
                      key={s.id}
                      sound={s}
                      playlists={playlists}
                      isActive={activeId === s.id}
                      isPlaying={isPlaying && activeId === s.id}
                      isOwner={s.ownerId != null && s.ownerId === currentUserId}
                      actions={actions}
                      trailing={
                        <button
                          onClick={() => onRemoveSound(selected.id, s.id)}
                          aria-label={`Remove ${s.name} from ${selected.name}`}
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-faint
                                     hover:text-stop hover:bg-stop/10 transition"
                        >
                          <X size={14} />
                        </button>
                      }
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
