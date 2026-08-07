import { useCallback, useEffect, useRef, useState } from 'react';
import type { PlayContext } from '../api';
import type { Sound } from '../types';

const VOLUME_KEY = 'memeboard_volume';

function initialVolume(): number {
  const raw = localStorage.getItem(VOLUME_KEY);
  const v = raw === null ? NaN : Number(raw);
  return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 1;
}

/** Fired when a listen ends (track finished, was replaced, or was stopped). */
export interface PlayEndInfo {
  listenedMs: number;
  completed: boolean;
  context: PlayContext;
}

export interface Player {
  /** The sound loaded in the transport (may be paused). */
  current: Sound | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  /** Load + play from the start. `src` overrides sound.url (blob URLs for
   *  private sounds). Resolves false if playback failed. */
  play: (sound: Sound, opts?: { src?: string; context?: PlayContext }) => Promise<boolean>;
  /** Pause/resume the current sound without restarting it. */
  toggle: () => void;
  seek: (seconds: number) => void;
  setVolume: (v: number) => void;
  /** Unload the current sound entirely (e.g. it was deleted). */
  stop: () => void;
}

interface Session {
  sound: Sound;
  context: PlayContext;
  done: boolean; // end already reported
}

/**
 * One shared <audio> element behind the whole app — pads and the transport
 * bar all drive this. Reports real listen data (how long, completed, from
 * where) through `onPlayEnd` so the backend's engagement tracking gets fed.
 */
export function usePlayer(
  onPlayEnd?: (sound: Sound, info: PlayEndInfo) => void,
): Player {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const sessionRef = useRef<Session | null>(null);
  const onPlayEndRef = useRef(onPlayEnd);
  useEffect(() => {
    onPlayEndRef.current = onPlayEnd;
  });

  const [current, setCurrent] = useState<Sound | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(initialVolume);

  /** Report the active session as finished (once). */
  const endSession = useCallback((completed: boolean, listenedMs: number) => {
    const session = sessionRef.current;
    if (!session || session.done) return;
    session.done = true;
    onPlayEndRef.current?.(session.sound, {
      listenedMs: Math.max(0, Math.round(listenedMs)),
      completed,
      context: session.context,
    });
  }, []);

  useEffect(() => {
    const el = new Audio();
    el.preload = 'auto';
    el.volume = initialVolume();
    const onEnded = () => {
      setIsPlaying(false);
      endSession(true, (el.duration || el.currentTime || 0) * 1000);
    };
    const onMeta = () => setDuration(el.duration || 0);
    el.addEventListener('ended', onEnded);
    el.addEventListener('loadedmetadata', onMeta);
    audioRef.current = el;
    return () => {
      el.pause();
      el.removeEventListener('ended', onEnded);
      el.removeEventListener('loadedmetadata', onMeta);
      audioRef.current = null;
    };
  }, [endSession]);

  // Smooth progress while playing (timeupdate alone is too choppy for a bar).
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

  const play = useCallback(
    async (sound: Sound, opts?: { src?: string; context?: PlayContext }): Promise<boolean> => {
      const el = audioRef.current;
      const src = opts?.src ?? sound.url;
      if (!el || !src) return false;

      // Whatever was listening before this counts as an interrupted listen.
      endSession(false, el.currentTime * 1000);

      if (el.src !== src) {
        el.src = src;
        setDuration(0);
      }
      el.currentTime = 0;
      setCurrent(sound);
      setCurrentTime(0);
      try {
        await el.play();
        sessionRef.current = { sound, context: opts?.context ?? 'board', done: false };
        setIsPlaying(true);
        return true;
      } catch {
        setIsPlaying(false);
        return false;
      }
    },
    [endSession],
  );

  const toggle = useCallback(() => {
    const el = audioRef.current;
    if (!el || !current) return;
    if (isPlaying) {
      el.pause();
      setIsPlaying(false);
    } else {
      // Resuming a finished track = a fresh listen of the same sound.
      if (el.ended) {
        el.currentTime = 0;
        const prev = sessionRef.current;
        if (prev) sessionRef.current = { ...prev, done: false };
      }
      el.play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  }, [current, isPlaying]);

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
    localStorage.setItem(VOLUME_KEY, String(clamped));
  }, []);

  const stop = useCallback(() => {
    const el = audioRef.current;
    if (el) {
      endSession(false, el.currentTime * 1000);
      el.pause();
      el.removeAttribute('src');
    }
    sessionRef.current = null;
    setCurrent(null);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
  }, [endSession]);

  return { current, isPlaying, currentTime, duration, volume, play, toggle, seek, setVolume, stop };
}
