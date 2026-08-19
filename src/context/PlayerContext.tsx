import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import * as api from '../api';
import type { PlayContext } from '../api';
import type { Sound } from '../types';
import { useSoundStore } from './SoundStoreContext';
import { useToast } from './ToastContext';

const VOLUME_KEY = 'memeboard_volume';

function storedVolume(): number {
  // getItem returns null when nothing is stored, and Number(null) is 0 — which
  // passes every check below, so a first-time visitor would start silent.
  // Treat "no stored preference" as full volume before coercing.
  const raw = localStorage.getItem(VOLUME_KEY);
  if (raw === null || raw.trim() === '') return 1;
  const v = Number(raw);
  return Number.isFinite(v) && v >= 0 && v <= 1 ? v : 1;
}

export interface FireOptions {
  /** Which surface the play started from — feeds recommendations + stats. */
  context?: PlayContext;
  /** The list the sound was fired from; powers the transport's "next". */
  queue?: Sound[];
}

interface PlayerValue {
  /** The sound loaded in the transport (may be paused or finished). */
  current: Sound | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  canNext: boolean;
  /** Load + play from the start. Resolves false if playback failed. */
  fire: (sound: Sound, opts?: FireOptions) => Promise<boolean>;
  /** Pause/resume without restarting. */
  toggle: () => void;
  /** Restart the loaded sound from zero (counts as a fresh listen). */
  replay: () => void;
  /** Play the next sound from the queue the current one was fired from. */
  next: () => void;
  seek: (seconds: number) => void;
  setVolume: (v: number) => void;
  toggleMute: () => void;
  /** Unload entirely (e.g. the sound was deleted). */
  stop: () => void;
}

interface Session {
  sound: Sound;
  context: PlayContext;
  done: boolean; // listen already reported
}

const PlayerContext = createContext<PlayerValue | undefined>(undefined);

/**
 * One shared audio element behind the whole app — pads, rows, and the
 * transport all drive this. Every listen is reported when it *ends*
 * (finished or interrupted) with how long it ran and where it started.
 * Private sounds stream through an authorized fetch → object URL, since
 * the audio endpoint wants the JWT.
 */
export function PlayerProvider({ children }: { children: ReactNode }) {
  const { toast } = useToast();
  const { subscribe } = useSoundStore();

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const sessionRef = useRef<Session | null>(null);
  const blobCache = useRef(new Map<number, string>());

  const [current, setCurrent] = useState<Sound | null>(null);
  const [queue, setQueue] = useState<Sound[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(storedVolume);
  const [muted, setMuted] = useState(false);

  /** Report the active listen as over (once). */
  const endSession = useCallback((completed: boolean, listenedMs: number) => {
    const session = sessionRef.current;
    if (!session || session.done) return;
    session.done = true;
    api
      .recordPlay(session.sound.id, {
        durationMs: Math.min(3_600_000, Math.max(0, Math.round(listenedMs))),
        completed,
        context: session.context,
      })
      .catch(() => {
        /* Telemetry only — never interrupt the user over it. */
      });
  }, []);

  // The one audio element.
  useEffect(() => {
    const el = new Audio();
    el.preload = 'auto';
    el.volume = storedVolume();
    const onEnded = () => {
      setIsPlaying(false);
      endSession(true, (el.duration || el.currentTime || 0) * 1000);
    };
    const onMeta = () => setDuration(el.duration || 0);
    el.addEventListener('ended', onEnded);
    el.addEventListener('loadedmetadata', onMeta);
    audioRef.current = el;
    const cache = blobCache.current;
    return () => {
      el.pause();
      el.removeEventListener('ended', onEnded);
      el.removeEventListener('loadedmetadata', onMeta);
      audioRef.current = null;
      cache.forEach((url) => URL.revokeObjectURL(url));
      cache.clear();
    };
  }, [endSession]);

  // Smooth progress while playing (timeupdate alone is too choppy).
  useEffect(() => {
    if (!isPlaying) return;
    let raf = 0;
    const tick = () => {
      const el = audioRef.current;
      if (el) setCurrentTime(el.currentTime);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying]);

  const unload = useCallback(() => {
    const el = audioRef.current;
    if (el) {
      el.pause();
      el.removeAttribute('src');
    }
    sessionRef.current = null;
    setQueue([]);
    setCurrent(null);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
  }, []);

  // Keep the transport honest when a sound is edited or deleted elsewhere.
  useEffect(
    () =>
      subscribe((event) => {
        setCurrent((sound) => {
          if (!sound || sound.id !== event.id) return sound;
          if (event.type === 'remove') {
            // Deleted server-side: drop the session silently — reporting a
            // play against a dead id would just 404.
            sessionRef.current = null;
            unload();
            return null;
          }
          const patched = { ...sound, ...event.patch };
          const session = sessionRef.current;
          if (session && session.sound.id === sound.id) session.sound = patched;
          return patched;
        });
      }),
    [subscribe, unload],
  );

  /** Resolve a playable src: public URLs play bare; private ones need auth. */
  const resolveSrc = useCallback(async (sound: Sound): Promise<string | null> => {
    if (!sound.url) return null;
    if (sound.isPublic) return sound.url;
    const cached = blobCache.current.get(sound.id);
    if (cached) return cached;
    const url = await api.fetchAudioObjectUrl(sound.url);
    blobCache.current.set(sound.id, url);
    return url;
  }, []);

  const fire = useCallback(
    async (sound: Sound, opts?: FireOptions): Promise<boolean> => {
      const el = audioRef.current;
      if (!el) return false;

      let src: string | null = null;
      try {
        src = await resolveSrc(sound);
      } catch {
        src = null;
      }
      if (!src) {
        toast("That one wouldn't load. The audio may be gone.", 'error');
        return false;
      }

      // Whatever was playing before counts as an interrupted listen.
      endSession(false, el.currentTime * 1000);

      if (el.src !== src) {
        el.src = src;
        setDuration(0);
      }
      el.currentTime = 0;
      setCurrent(sound);
      setCurrentTime(0);
      const nextQueue = opts?.queue;
      if (nextQueue) setQueue(nextQueue);
      else setQueue((prev) => (prev.some((s) => s.id === sound.id) ? prev : [sound]));

      try {
        await el.play();
        sessionRef.current = { sound, context: opts?.context ?? 'board', done: false };
        setIsPlaying(true);
        return true;
      } catch {
        setIsPlaying(false);
        toast("That one wouldn't play.", 'error');
        return false;
      }
    },
    [endSession, resolveSrc, toast],
  );

  const toggle = useCallback(() => {
    const el = audioRef.current;
    if (!el || !current) return;
    if (isPlaying) {
      el.pause();
      setIsPlaying(false);
      return;
    }
    // Resuming a finished track = a fresh listen of the same sound.
    if (el.ended) {
      el.currentTime = 0;
      const prev = sessionRef.current;
      if (prev) sessionRef.current = { ...prev, done: false };
    }
    el.play()
      .then(() => setIsPlaying(true))
      .catch(() => setIsPlaying(false));
  }, [current, isPlaying]);

  const replay = useCallback(() => {
    const el = audioRef.current;
    const sound = current;
    if (!el || !sound) return;
    const session = sessionRef.current;
    endSession(false, el.currentTime * 1000);
    el.currentTime = 0;
    setCurrentTime(0);
    el.play()
      .then(() => {
        sessionRef.current = {
          sound,
          context: session?.context ?? 'board',
          done: false,
        };
        setIsPlaying(true);
      })
      .catch(() => setIsPlaying(false));
  }, [current, endSession]);

  const next = useCallback(() => {
    if (!current) return;
    const at = queue.findIndex((s) => s.id === current.id);
    const nextSound = at >= 0 ? queue[at + 1] : undefined;
    if (!nextSound) return;
    const context = sessionRef.current?.context ?? 'board';
    void fire(nextSound, { context, queue });
  }, [current, queue, fire]);

  const canNext = (() => {
    if (!current) return false;
    const at = queue.findIndex((s) => s.id === current.id);
    return at >= 0 && at < queue.length - 1;
  })();

  const seek = useCallback((seconds: number) => {
    const el = audioRef.current;
    if (!el || !Number.isFinite(el.duration)) return;
    el.currentTime = Math.min(el.duration, Math.max(0, seconds));
    setCurrentTime(el.currentTime);
  }, []);

  const setVolume = useCallback((v: number) => {
    const clamped = Math.min(1, Math.max(0, v));
    if (audioRef.current) audioRef.current.volume = clamped;
    setVolumeState(clamped);
    if (clamped > 0) setMuted(false);
    if (audioRef.current && clamped > 0) audioRef.current.muted = false;
    localStorage.setItem(VOLUME_KEY, String(clamped));
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((m) => {
      const nextMuted = !m;
      if (audioRef.current) audioRef.current.muted = nextMuted;
      return nextMuted;
    });
  }, []);

  const stop = useCallback(() => {
    const el = audioRef.current;
    if (el) endSession(false, el.currentTime * 1000);
    unload();
  }, [endSession, unload]);

  return (
    <PlayerContext.Provider
      value={{
        current,
        isPlaying,
        currentTime,
        duration,
        volume,
        muted,
        canNext,
        fire,
        toggle,
        replay,
        next,
        seek,
        setVolume,
        toggleMute,
        stop,
      }}
    >
      {children}
    </PlayerContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function usePlayer(): PlayerValue {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error('usePlayer must be used within a PlayerProvider');
  return ctx;
}
