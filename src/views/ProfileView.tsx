import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Lock, Package, Pencil, UserMinus, UserPlus } from 'lucide-react';
import * as api from '../api';
import { ApiError } from '../api';
import EditProfileModal from '../components/modals/EditProfileModal';
import SoundMenu from '../components/sound/SoundMenu';
import SoundRow from '../components/sound/SoundRow';
import { Button, EmptyState, Skeleton } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { usePlayer } from '../context/PlayerContext';
import { useSoundListSync } from '../context/SoundStoreContext';
import { useToast } from '../context/ToastContext';
import type { Playlist, Sound, UserProfile, UserSummary } from '../types';
import { formatCount } from '../utils/format';

function PersonRow({ person }: { person: UserSummary }) {
  return (
    <Link
      to={`/u/${person.id}`}
      className="flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-overlay"
    >
      <span
        aria-hidden
        className="chunk flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-cyan text-sm font-extrabold text-accent-ink shadow-hard-sm"
      >
        {(person.displayName.trim()[0] ?? '?').toUpperCase()}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-bold">{person.displayName}</span>
        {person.bio && <span className="block truncate text-xs text-muted">{person.bio}</span>}
      </span>
    </Link>
  );
}

/** A creator's page: who they are, what they posted, what they crated. */
export default function ProfileView() {
  const { id } = useParams();
  const userId = Number(id);
  const { user: me } = useAuth();
  const player = usePlayer();
  const { toast } = useToast();
  const own = me != null && me.id === userId;

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [sounds, setSounds] = useState<Sound[]>([]);
  const [soundsLoaded, setSoundsLoaded] = useState(false);
  const [crates, setCrates] = useState<Playlist[] | null>(null);
  const [followers, setFollowers] = useState<UserSummary[] | null>(null);
  const [following, setFollowing] = useState<UserSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [followBusy, setFollowBusy] = useState(false);
  useSoundListSync(setSounds);

  const load = useCallback(() => {
    let live = true;
    setError(null);
    Promise.all([
      api.fetchUserProfile(userId),
      api.listUserSounds(userId, { limit: 100 }),
      api.listUserPlaylists(userId),
    ])
      .then(([p, s, c]) => {
        if (!live) return;
        setProfile(p);
        setSounds(s.items);
        setSoundsLoaded(true);
        setCrates(c);
      })
      .catch((err) => {
        if (live) setError(err instanceof ApiError ? err.message : 'Could not load this profile.');
      });
    return () => {
      live = false;
    };
  }, [userId]);

  useEffect(load, [load]);

  // Followers/following are only exposed for yourself.
  useEffect(() => {
    if (!own) {
      setFollowers(null);
      setFollowing(null);
      return;
    }
    let live = true;
    Promise.all([api.fetchFollowers(), api.fetchFollowing()])
      .then(([fers, fing]) => {
        if (!live) return;
        setFollowers(fers);
        setFollowing(fing);
      })
      .catch(() => {
        /* lists are garnish; the page stands without them */
      });
    return () => {
      live = false;
    };
  }, [own, userId]);

  const toggleFollow = async () => {
    if (!profile || own || followBusy) return;
    const before = profile;
    const optimistic: UserProfile = {
      ...profile,
      isFollowing: !profile.isFollowing,
      followerCount: profile.followerCount + (profile.isFollowing ? -1 : 1),
    };
    setProfile(optimistic);
    setFollowBusy(true);
    try {
      const fresh = profile.isFollowing
        ? await api.unfollowUser(profile.id)
        : await api.followUser(profile.id);
      setProfile(fresh);
      toast(fresh.isFollowing ? `you follow ${fresh.displayName} now 🤝` : 'unfollowed. brutal.');
    } catch (err) {
      setProfile(before);
      toast(err instanceof ApiError ? err.message : 'Follow failed.', 'error');
    } finally {
      setFollowBusy(false);
    }
  };

  if (!Number.isFinite(userId)) {
    return <EmptyState emoji="🕳️" title="who??">that is not a person.</EmptyState>;
  }

  if (error) {
    return (
      <EmptyState emoji="🕳️" title="who??">
        {error}
      </EmptyState>
    );
  }

  return (
    <section aria-label="Profile" data-testid="profile">
      {profile === null ? (
        <>
          <div className="mb-8 flex items-center gap-4">
            <Skeleton className="h-20 w-20" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-8 w-56" />
              <Skeleton className="h-4 w-72" />
            </div>
          </div>
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-14" />
            ))}
          </div>
        </>
      ) : (
        <>
          {/* Header */}
          <header className="mb-8 flex flex-wrap items-start gap-4">
            <span
              aria-hidden
              className="chunk flex h-20 w-20 items-center justify-center rounded-xl bg-cyan font-display text-3xl font-extrabold text-accent-ink"
            >
              {(profile.displayName.trim()[0] ?? '?').toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <h1 className="truncate font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
                {profile.displayName}
              </h1>
              {profile.bio ? (
                <p className="mt-1 max-w-xl text-sm text-muted">{profile.bio}</p>
              ) : (
                <p className="mt-1 text-sm italic text-faint">
                  {own ? 'no bio. mysterious. or lazy.' : 'no lore provided.'}
                </p>
              )}
              <p className="sticker mt-2 flex flex-wrap gap-3 text-faint">
                <span className="tnum">{formatCount(profile.soundCount)} sounds</span>
                <span className="tnum" data-testid="follower-count">
                  {formatCount(profile.followerCount)} followers
                </span>
                <span className="tnum">{formatCount(profile.followingCount)} following</span>
                <span className="tnum">{formatCount(profile.totalPlays)} plays earned</span>
              </p>
            </div>
            {own ? (
              <Button variant="card" onClick={() => setEditing(true)} className="w-full sm:w-auto">
                <Pencil size={15} /> edit profile
              </Button>
            ) : (
              <Button
                variant={profile.isFollowing ? 'card' : 'volt'}
                onClick={toggleFollow}
                disabled={followBusy}
                aria-pressed={profile.isFollowing}
                data-testid="follow-btn"
                className="w-full sm:w-auto"
              >
                {profile.isFollowing ? (
                  <>
                    <UserMinus size={15} /> following
                  </>
                ) : (
                  <>
                    <UserPlus size={15} /> follow
                  </>
                )}
              </Button>
            )}
          </header>

          {/* Sounds */}
          <h2 className="mb-3 font-display text-lg font-bold">
            {own ? 'your uploads' : 'their noise'}
          </h2>
          {!soundsLoaded ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-14" />
              ))}
            </div>
          ) : sounds.length === 0 ? (
            <p className="mb-6 text-sm text-muted">
              {own
                ? 'you have posted nothing. the silence is deafening.'
                : 'no public sounds. they lurk.'}
            </p>
          ) : (
            <div className="mb-8 space-y-1" data-testid="profile-sounds">
              {sounds.map((sound) => (
                <SoundRow
                  key={sound.id}
                  sound={sound}
                  playing={player.current?.id === sound.id && player.isPlaying}
                  onFire={() =>
                    void player.fire(sound, { context: 'profile', queue: sounds })
                  }
                  menu={<SoundMenu sound={sound} />}
                />
              ))}
            </div>
          )}

          {/* Crates */}
          {crates && crates.length > 0 && (
            <>
              <h2 className="mb-3 font-display text-lg font-bold">
                {own ? 'your crates' : 'their crates'}
              </h2>
              <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
                      {crate.isPrivate && (
                        <Lock size={13} aria-label="Private" className="text-muted" />
                      )}
                    </span>
                    <span className="sticker tnum text-faint">
                      {crate.soundIds.length} {crate.soundIds.length === 1 ? 'sound' : 'sounds'}
                    </span>
                  </Link>
                ))}
              </div>
            </>
          )}

          {/* The graph — own profile only; the API keeps it private */}
          {own && (followers !== null || following !== null) && (
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <h2 className="mb-3 font-display text-lg font-bold">your believers</h2>
                {followers && followers.length > 0 ? (
                  <div className="space-y-1">
                    {followers.map((p) => (
                      <PersonRow key={p.id} person={p} />
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted">nobody yet. post better sounds.</p>
                )}
              </div>
              <div>
                <h2 className="mb-3 font-display text-lg font-bold">you believe in</h2>
                {following && following.length > 0 ? (
                  <div className="space-y-1">
                    {following.map((p) => (
                      <PersonRow key={p.id} person={p} />
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted">
                    you follow nobody. an island. click a creator's name sometime.
                  </p>
                )}
              </div>
            </div>
          )}

          {editing && <EditProfileModal onClose={() => setEditing(false)} onSaved={load} />}
        </>
      )}
    </section>
  );
}
