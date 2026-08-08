import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Lock, Pencil, Play, Trash2, X } from 'lucide-react';
import * as api from '../api';
import { ApiError } from '../api';
import SoundMenu from '../components/sound/SoundMenu';
import SoundRow from '../components/sound/SoundRow';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  Field,
  IconButton,
  Modal,
  Skeleton,
  inputClass,
} from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { usePlayer } from '../context/PlayerContext';
import { useSoundStore } from '../context/SoundStoreContext';
import { useToast } from '../context/ToastContext';
import type { Playlist, Sound } from '../types';
import { useResolveSounds } from '../hooks/useResolveSounds';

/** One crate: play it, prune it, rename it, or torch it. */
export default function CrateDetailView() {
  const { id } = useParams();
  const crateId = Number(id);
  const navigate = useNavigate();
  const player = usePlayer();
  const { user } = useAuth();
  const { toast } = useToast();
  const { subscribe } = useSoundStore();

  const [crate, setCrate] = useState<Playlist | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<'rename' | 'delete' | null>(null);
  const own = user != null && crate?.ownerId === user.id;

  useEffect(() => {
    let live = true;
    api
      .fetchPlaylist(crateId)
      .then((p) => {
        if (live) setCrate(p);
      })
      .catch((err) => {
        if (live) setError(err instanceof ApiError ? err.message : 'Could not load the crate.');
      });
    return () => {
      live = false;
    };
  }, [crateId]);

  const { sounds: resolved, error: resolveError } = useResolveSounds(crate?.soundIds ?? []);
  const [patched, setPatched] = useState<Map<number, Sound>>(new Map());

  // Edits/deletes made anywhere update this page too.
  useEffect(
    () =>
      subscribe((event) => {
        if (event.type === 'remove') {
          setCrate((c) => c && { ...c, soundIds: c.soundIds.filter((sid) => sid !== event.id) });
        } else {
          setPatched((m) => {
            const base = m.get(event.id) ?? resolved?.get(event.id);
            if (!base) return m;
            const next = new Map(m);
            next.set(event.id, { ...base, ...event.patch });
            return next;
          });
        }
      }),
    [subscribe, resolved],
  );

  const rows = useMemo(() => {
    if (!crate || !resolved) return null;
    return crate.soundIds.map((sid) => ({
      id: sid,
      sound: patched.get(sid) ?? resolved.get(sid) ?? null,
    }));
  }, [crate, resolved, patched]);

  const playable = useMemo(
    () => (rows ?? []).map((r) => r.sound).filter((s): s is Sound => s !== null),
    [rows],
  );

  const fire = useCallback(
    (sound: Sound) => void player.fire(sound, { context: 'playlist', queue: playable }),
    [player, playable],
  );

  const removeFromCrate = async (soundId: number) => {
    if (!crate) return;
    const before = crate;
    // Optimistic: the row leaves immediately.
    setCrate({ ...crate, soundIds: crate.soundIds.filter((sid) => sid !== soundId) });
    try {
      const fresh = await api.removeSoundFromPlaylist(crate.id, soundId);
      setCrate(fresh);
    } catch (err) {
      setCrate(before);
      toast(err instanceof ApiError ? err.message : 'Could not remove it.', 'error');
    }
  };

  const destroy = async () => {
    if (!crate) return;
    try {
      await api.deletePlaylist(crate.id);
      toast(`“${crate.name}” is no more 🫡`);
      navigate('/crates');
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Delete failed.', 'error');
      setDialog(null);
    }
  };

  if (error) {
    return (
      <EmptyState
        emoji="🕳️"
        title="crate not found"
        action={
          <Link to="/crates" className="chunk chunk-press inline-flex items-center gap-1 bg-card px-4 py-2 text-sm font-bold">
            <ArrowLeft size={16} /> back to crates
          </Link>
        }
      >
        {error}
      </EmptyState>
    );
  }

  return (
    <section aria-label={crate ? `Crate ${crate.name}` : 'Crate'} data-testid="crate-detail">
      <Link
        to="/crates"
        className="mb-4 inline-flex items-center gap-1 text-sm font-bold text-muted hover:text-ink"
      >
        <ArrowLeft size={16} /> crates
      </Link>

      {crate === null ? (
        <>
          <Skeleton className="mb-2 h-9 w-64" />
          <Skeleton className="mb-6 h-4 w-40" />
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-14" />
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="mb-6 flex flex-wrap items-center gap-3">
            <div className="min-w-full sm:min-w-0 sm:flex-1">
              <h1 className="truncate font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
                {crate.name}
              </h1>
              <p className="sticker mt-1 flex items-center gap-2 text-faint">
                <span className="tnum">
                  {crate.soundIds.length} {crate.soundIds.length === 1 ? 'sound' : 'sounds'}
                </span>
                <span>by {crate.ownerName}</span>
                {crate.isPrivate && (
                  <span className="flex items-center gap-1">
                    <Lock size={10} aria-hidden /> private
                  </span>
                )}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="volt"
                onClick={() => playable[0] && fire(playable[0])}
                disabled={playable.length === 0}
              >
                <Play size={16} /> run it
              </Button>
              {own && (
                <>
                  <IconButton label="Rename crate" onClick={() => setDialog('rename')}>
                    <Pencil size={17} />
                  </IconButton>
                  <IconButton label="Delete crate" onClick={() => setDialog('delete')}>
                    <Trash2 size={17} />
                  </IconButton>
                </>
              )}
            </div>
          </div>

          {resolveError ? (
            <EmptyState emoji="💀" title="couldn't load the sounds">
              {resolveError}
            </EmptyState>
          ) : rows === null ? (
            <div className="space-y-2">
              {Array.from({ length: Math.max(crate.soundIds.length, 3) }).map((_, i) => (
                <Skeleton key={i} className="h-14" />
              ))}
            </div>
          ) : rows.length === 0 ? (
            <EmptyState emoji="🫙" title="empty crate">
              acoustically nothing. add sounds from any pad's ⋯ menu and give this crate a
              purpose.
            </EmptyState>
          ) : (
            <div className="space-y-1">
              {rows.map(({ id: sid, sound }) =>
                sound ? (
                  <SoundRow
                    key={sid}
                    sound={sound}
                    playing={player.current?.id === sound.id && player.isPlaying}
                    onFire={() => fire(sound)}
                    menu={<SoundMenu sound={sound} />}
                    trailing={
                      own ? (
                        <IconButton
                          label={`Remove ${sound.name} from crate`}
                          onClick={() => removeFromCrate(sid)}
                          className="h-7 w-7"
                        >
                          <X size={15} />
                        </IconButton>
                      ) : undefined
                    }
                  />
                ) : (
                  <div
                    key={sid}
                    className="flex items-center gap-3 rounded-lg px-2 py-2 text-muted"
                  >
                    <span aria-hidden className="flex h-10 w-10 items-center justify-center text-xl">
                      👻
                    </span>
                    <span className="flex-1 text-sm italic">
                      a sound that got deleted or went private
                    </span>
                    {own && (
                      <IconButton
                        label="Remove unavailable sound from crate"
                        onClick={() => removeFromCrate(sid)}
                        className="h-7 w-7"
                      >
                        <X size={15} />
                      </IconButton>
                    )}
                  </div>
                ),
              )}
            </div>
          )}

          {dialog === 'rename' && (
            <RenameCrateModal
              crate={crate}
              onClose={() => setDialog(null)}
              onSaved={(fresh) => {
                setCrate(fresh);
                setDialog(null);
              }}
            />
          )}
          {dialog === 'delete' && (
            <ConfirmDialog
              title={`delete “${crate.name}”?`}
              body="The sounds survive — only the crate gets yeeted. No undo."
              confirmLabel="delete it"
              onConfirm={destroy}
              onClose={() => setDialog(null)}
            />
          )}
        </>
      )}
    </section>
  );
}

function RenameCrateModal({
  crate,
  onClose,
  onSaved,
}: {
  crate: Playlist;
  onClose: () => void;
  onSaved: (fresh: Playlist) => void;
}) {
  const { toast } = useToast();
  const [name, setName] = useState(crate.name);
  const [isPrivate, setIsPrivate] = useState(crate.isPrivate);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const fresh = await api.updatePlaylist(crate.id, {
        name: name.trim(),
        isPrivate,
      });
      toast('crate updated 📦');
      onSaved(fresh);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Save failed.');
      setBusy(false);
    }
  };

  return (
    <Modal title="edit crate" onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <Field label="name" htmlFor="crate-rename">
          <input
            id="crate-rename"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputClass}
          />
        </Field>
        <label className="mb-5 flex items-center gap-2 text-sm font-semibold">
          <input
            type="checkbox"
            checked={isPrivate}
            onChange={(e) => setIsPrivate(e.target.checked)}
            className="h-4 w-4 accent-cyan"
          />
          private crate (only you see it)
        </label>
        {error && (
          <p role="alert" className="mb-4 text-sm font-semibold text-coral">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-3">
          <Button variant="card" onClick={onClose}>
            never mind
          </Button>
          <Button type="submit" variant="volt" disabled={busy || !name.trim()}>
            {busy ? 'saving…' : 'save'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
