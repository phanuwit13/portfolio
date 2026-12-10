import { useCallback, useEffect, useRef, useState } from 'react';

interface AudioSession {
  context: AudioContext;
  nodes: Set<AudioNode>;
  sources: Set<AudioScheduledSourceNode>;
  timer: ReturnType<typeof setInterval> | null;
}

async function dispose(session: AudioSession) {
  if (session.timer !== null) clearInterval(session.timer);
  session.sources.forEach((source) => {
    source.onended = null;
    try { source.stop(); } catch { /* A finished note is already stopped. */ }
  });
  session.nodes.forEach((node) => node.disconnect());
  session.sources.clear();
  session.nodes.clear();
  if (session.context.state !== 'closed') await session.context.close().catch(() => undefined);
}

/** A quiet synthesized soundscape, created only by a visitor's button press. */
export function useAmbientAudio() {
  const [enabled, setEnabled] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sessionRef = useRef<AudioSession | null>(null);
  const changingRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (sessionRef.current) {
        void dispose(sessionRef.current);
        sessionRef.current = null;
      }
    };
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
        await dispose(previous);
        return;
      }

      const AudioContextConstructor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextConstructor) throw new Error('Ambient sound is not supported in this browser.');

      const context = new AudioContextConstructor();
      const session: AudioSession = { context, nodes: new Set(), sources: new Set(), timer: null };
      sessionRef.current = session;
      await context.resume();
      if (!mountedRef.current || sessionRef.current !== session) {
        if (context.state !== 'closed') await dispose(session);
        return;
      }

      const master = context.createGain();
      master.gain.setValueAtTime(0, context.currentTime);
      master.gain.linearRampToValueAtTime(0.16, context.currentTime + 2);
      master.connect(context.destination);
      session.nodes.add(master);

      const wind = context.createBufferSource();
      const buffer = context.createBuffer(1, context.sampleRate * 6, context.sampleRate);
      const samples = buffer.getChannelData(0);
      let previousSample = 0;
      for (let index = 0; index < samples.length; index++) {
        previousSample = (previousSample + (Math.random() * 2 - 1) * 0.025) / 1.025;
        samples[index] = previousSample * 2.5;
      }
      wind.buffer = buffer;
      wind.loop = true;
      const windFilter = context.createBiquadFilter();
      windFilter.type = 'lowpass';
      windFilter.frequency.value = 450;
      windFilter.Q.value = 0.3;
      const windGain = context.createGain();
      windGain.gain.value = 0.32;
      wind.connect(windFilter).connect(windGain).connect(master);
      [wind, windFilter, windGain].forEach((node) => session.nodes.add(node));
      session.sources.add(wind);
      wind.start();

      // A slow city-pop progression on a soft electric piano: Fmaj7, Em7, Dm7, Cmaj7.
      const chords = [
        [174.61, 220, 261.63, 329.63],
        [164.81, 196, 246.94, 293.66],
        [146.83, 174.61, 220, 261.63],
        [130.81, 164.81, 196, 246.94],
      ];
      const sparkle = [523.25, 587.33, 659.25, 783.99, 880];
      let chordIndex = 0;
      const strike = (frequency: number, at: number, level: number, length: number, type: OscillatorType) => {
        const oscillator = context.createOscillator();
        const envelope = context.createGain();
        oscillator.type = type;
        oscillator.frequency.value = frequency;
        envelope.gain.setValueAtTime(0, at);
        envelope.gain.linearRampToValueAtTime(level, at + 0.06);
        envelope.gain.exponentialRampToValueAtTime(0.0001, at + length);
        oscillator.connect(envelope).connect(master);
        session.nodes.add(oscillator);
        session.nodes.add(envelope);
        session.sources.add(oscillator);
        oscillator.onended = () => {
          oscillator.disconnect();
          envelope.disconnect();
          session.sources.delete(oscillator);
          session.nodes.delete(oscillator);
          session.nodes.delete(envelope);
        };
        oscillator.start(at);
        oscillator.stop(at + length + 0.1);
      };
      const playNote = () => {
        if (context.state !== 'running') return;
        const now = context.currentTime;
        const chord = chords[chordIndex % chords.length];
        // Rolled a little, as a player would.
        chord.forEach((frequency, index) => strike(frequency, now + index * 0.045, 0.028, 4.2, 'sine'));
        if (chordIndex % 2 === 1) strike(sparkle[(chordIndex * 3) % sparkle.length], now + 1.6, 0.018, 2.4, 'triangle');
        chordIndex++;
      };
      playNote();
      session.timer = setInterval(playNote, 3400);
      setEnabled(true);
    } catch (cause) {
      if (sessionRef.current) {
        const failed = sessionRef.current;
        sessionRef.current = null;
        await dispose(failed);
      }
      if (mountedRef.current) {
        setEnabled(false);
        setError(cause instanceof Error ? cause.message : 'Ambient sound could not start. Please try again.');
      }
    } finally {
      changingRef.current = false;
    }
  }, []);

  return { enabled, toggle, error };
}
