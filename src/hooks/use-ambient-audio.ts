import { useCallback, useEffect, useRef, useState } from 'react';
import trackUrl from '../assets/audio/lofi-night.mp3';

/*
 * lofi-night.mp3 holds 32 bars (96 s at 80 BPM) with the reverb tail of the
 * last bar folded back over the first, followed by the first half second
 * again. Every moment in that last half second matches the moment 96 s
 * earlier, so a loop from LOOP_START to LOOP_START + LOOP_LENGTH is seamless
 * whether or not the browser trims the MP3 encoder's padding from the start.
 */
const LOOP_START = 0.25;
const LOOP_LENGTH = 96;
const VOLUME = 0.3;
const FADE_IN = 2.5;
const FADE_OUT = 0.8;

interface AudioSession {
  context: AudioContext;
  gain: GainNode;
  source: AudioBufferSourceNode | null;
}

let download: Promise<ArrayBuffer> | null = null;
let decoded: AudioBuffer | null = null;

/** Starts downloading the track, once. A failed download can be tried again. */
function fetchTrack() {
  download ??= fetch(trackUrl)
    .then((response) => {
      if (!response.ok) throw new Error('The music could not be loaded. Please try again.');
      return response.arrayBuffer();
    })
    .catch((cause) => {
      download = null;
      throw cause;
    });
  return download;
}

async function loadTrack(context: AudioContext) {
  if (decoded) return decoded;
  // decodeAudioData takes over the buffer it is given, so decode a copy.
  decoded = await context.decodeAudioData((await fetchTrack()).slice(0));
  return decoded;
}

async function dispose(session: AudioSession, fade: boolean) {
  const { context, gain, source } = session;
  if (fade && context.state === 'running') {
    const now = context.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(0, now + FADE_OUT);
    await new Promise((resolve) => setTimeout(resolve, FADE_OUT * 1000));
  }
  try { source?.stop(); } catch { /* Already stopped. */ }
  source?.disconnect();
  gain.disconnect();
  if (context.state !== 'closed') await context.close().catch(() => undefined);
}

/** A looping lo-fi track, downloaded and played only after a visitor's button press. */
export function useAmbientAudio() {
  const [enabled, setEnabled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sessionRef = useRef<AudioSession | null>(null);
  const changingRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    // Keep quiet while the tab is hidden, and carry on when it comes back.
    const onVisibility = () => {
      const context = sessionRef.current?.context;
      if (!context || context.state === 'closed') return;
      void (document.hidden ? context.suspend() : context.resume()).catch(() => undefined);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      mountedRef.current = false;
      document.removeEventListener('visibilitychange', onVisibility);
      if (sessionRef.current) {
        void dispose(sessionRef.current, false);
        sessionRef.current = null;
      }
    };
  }, []);

  /** Called when the pointer or focus reaches the button, so a click starts sooner. */
  const prepare = useCallback(() => {
    void fetchTrack().catch(() => undefined);
  }, []);

  const toggle = useCallback(async () => {
    if (changingRef.current) return;
    changingRef.current = true;
    setError(null);

    try {
      if (sessionRef.current) {
        const previous = sessionRef.current;
        sessionRef.current = null;
        setEnabled(false);
        await dispose(previous, true);
        return;
      }

      const AudioContextConstructor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextConstructor) throw new Error('Sound is not supported in this browser.');

      const context = new AudioContextConstructor();
      const gain = context.createGain();
      gain.gain.value = 0;
      gain.connect(context.destination);
      const session: AudioSession = { context, gain, source: null };
      sessionRef.current = session;
      // Resume within the click itself: Safari only allows sound that starts from a gesture.
      const resumed = context.resume();
      setLoading(true);
      const buffer = await loadTrack(context);
      await resumed;
      if (!mountedRef.current || sessionRef.current !== session) {
        await dispose(session, false);
        return;
      }

      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.loopStart = LOOP_START;
      source.loopEnd = LOOP_START + LOOP_LENGTH;
      source.connect(gain);
      source.start();
      session.source = source;
      const now = context.currentTime;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(VOLUME, now + FADE_IN);
      setEnabled(true);
    } catch (cause) {
      if (sessionRef.current) {
        const failed = sessionRef.current;
        sessionRef.current = null;
        await dispose(failed, false);
      }
      if (mountedRef.current) {
        setEnabled(false);
        setError(cause instanceof Error ? cause.message : 'Sound could not start. Please try again.');
      }
    } finally {
      changingRef.current = false;
      if (mountedRef.current) setLoading(false);
    }
  }, []);

  return { enabled, loading, toggle, prepare, error };
}
