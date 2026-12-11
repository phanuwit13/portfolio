/*
 * Small sounds for the toys on each page, made in the browser rather than
 * downloaded. They play only while the visitor has Sound switched on, and
 * each one starts from the visitor's own tap.
 */

let soundOn = false
let context: AudioContext | null = null
let output: GainNode | null = null
let noise: AudioBuffer | null = null

/** Follows the Sound button in the header. */
export function setSoundOn(value: boolean) {
  soundOn = value
}

function audio() {
  if (!soundOn || typeof window === 'undefined') return null
  if (!context) {
    const Context = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Context) return null
    context = new Context()
    output = context.createGain()
    output.gain.value = 0.32
    output.connect(context.destination)
  }
  if (context.state === 'suspended') void context.resume().catch(() => undefined)
  return context
}

function noiseBuffer(c: AudioContext) {
  if (!noise) {
    noise = c.createBuffer(1, c.sampleRate, c.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }
  return noise
}

interface Tone { type?: OscillatorType; from: number; to?: number; start?: number; length: number; volume?: number; attack?: number }

function tone(c: AudioContext, { type = 'sine', from, to = from, start = 0, length, volume = 0.3, attack = 0.005 }: Tone) {
  const at = c.currentTime + start
  const oscillator = c.createOscillator()
  oscillator.type = type
  oscillator.frequency.setValueAtTime(from, at)
  if (to !== from) oscillator.frequency.exponentialRampToValueAtTime(to, at + length)
  const gain = c.createGain()
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(volume, at + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
  oscillator.connect(gain).connect(output!)
  oscillator.start(at)
  oscillator.stop(at + length + 0.05)
}

interface Hiss { start?: number; length: number; volume?: number; filter?: BiquadFilterType; frequency: number; to?: number; q?: number }

function hiss(c: AudioContext, { start = 0, length, volume = 0.3, filter = 'bandpass', frequency, to, q = 1 }: Hiss) {
  const at = c.currentTime + start
  const source = c.createBufferSource()
  source.buffer = noiseBuffer(c)
  const shape = c.createBiquadFilter()
  shape.type = filter
  shape.frequency.setValueAtTime(frequency, at)
  if (to) shape.frequency.exponentialRampToValueAtTime(to, at + length)
  shape.Q.value = q
  const gain = c.createGain()
  gain.gain.setValueAtTime(volume, at)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
  source.connect(shape).connect(gain).connect(output!)
  source.start(at, Math.random() * 0.5)
  source.stop(at + length + 0.05)
}

export const sfx = {
  /** A knock on wood. */
  knock() {
    const c = audio(); if (!c) return
    tone(c, { type: 'triangle', from: 420, to: 250, length: 0.13, volume: 0.35 })
    hiss(c, { length: 0.05, frequency: 1800, q: 2, volume: 0.15 })
  },
  /** A neon tube buzzing back on. */
  buzz() {
    const c = audio(); if (!c) return
    tone(c, { type: 'sawtooth', from: 118, length: 0.32, volume: 0.06 })
    hiss(c, { length: 0.25, frequency: 4200, q: 4, volume: 0.06 })
  },
  /** A plucked overhead wire. */
  twang(strength: number) {
    const c = audio(); if (!c) return
    const from = 70 + Math.random() * 30
    tone(c, { type: 'triangle', from, to: from * 0.96, length: 0.9, volume: Math.min(0.16, 0.04 + strength * 0.002) })
  },
  /** A conductor's punch through a ticket. */
  punch() {
    const c = audio(); if (!c) return
    hiss(c, { length: 0.05, filter: 'highpass', frequency: 3000, volume: 0.35 })
    tone(c, { type: 'square', from: 2300, length: 0.03, volume: 0.05 })
  },
  /** A seal pressed onto wood. */
  seal() {
    const c = audio(); if (!c) return
    hiss(c, { length: 0.1, filter: 'lowpass', frequency: 420, volume: 0.45 })
    tone(c, { from: 150, to: 90, length: 0.14, volume: 0.3 })
  },
  /** A two-note station chime. */
  chime() {
    const c = audio(); if (!c) return
    tone(c, { from: 784, length: 0.7, volume: 0.16, attack: 0.01 })
    tone(c, { from: 659, start: 0.32, length: 0.9, volume: 0.16, attack: 0.01 })
  },
  /** A cat purring. */
  purr() {
    const c = audio(); if (!c) return
    for (let i = 0; i < 9; i++) hiss(c, { start: i * 0.085, length: 0.07, filter: 'lowpass', frequency: 260, volume: 0.35 })
  },
  /** A button on the vending machine. */
  beep() {
    const c = audio(); if (!c) return
    tone(c, { type: 'square', from: 1760, length: 0.06, volume: 0.05 })
  },
  /** One tick of the lottery counter. */
  blip(step: number) {
    const c = audio(); if (!c) return
    tone(c, { type: 'square', from: 900 + (step % 4) * 120, length: 0.04, volume: 0.035 })
  },
  /** A can landing in the tray. */
  clunk() {
    const c = audio(); if (!c) return
    tone(c, { from: 120, to: 55, length: 0.28, volume: 0.45 })
    hiss(c, { length: 0.16, filter: 'lowpass', frequency: 600, volume: 0.4 })
    tone(c, { from: 90, to: 50, start: 0.14, length: 0.16, volume: 0.18 })
  },
  /** A small fanfare for a win. */
  fanfare() {
    const c = audio(); if (!c) return
    ;[784, 988, 1175, 1568].forEach((from, i) => tone(c, { type: 'square', from, start: i * 0.1, length: i === 3 ? 0.45 : 0.12, volume: 0.05 }))
  },
  /** Sticks rattling in a fortune box. */
  rattle() {
    const c = audio(); if (!c) return
    for (let i = 0; i < 8; i++) {
      hiss(c, { start: i * 0.07, length: 0.04, frequency: 2400, q: 3, volume: 0.22 })
      tone(c, { type: 'triangle', from: 700 + Math.random() * 500, start: i * 0.07, length: 0.05, volume: 0.06 })
    }
  },
  /** A firework going up. */
  launch() {
    const c = audio(); if (!c) return
    tone(c, { from: 520, to: 1500, length: 0.75, volume: 0.04, attack: 0.1 })
    hiss(c, { length: 0.7, frequency: 3000, q: 1, volume: 0.05 })
  },
  /** A firework bursting, then crackling. */
  boom() {
    const c = audio(); if (!c) return
    hiss(c, { length: 1.3, filter: 'lowpass', frequency: 900, to: 90, volume: 0.6 })
    tone(c, { from: 72, to: 38, length: 0.7, volume: 0.4 })
    for (let i = 0; i < 10; i++) hiss(c, { start: 0.3 + Math.random() * 0.8, length: 0.03, filter: 'highpass', frequency: 4000, volume: 0.12 })
  },
  /** Wings beating as birds take off. */
  flutter() {
    const c = audio(); if (!c) return
    for (let i = 0; i < 7; i++) hiss(c, { start: i * 0.055, length: 0.05, frequency: 900, q: 1.5, volume: 0.16 })
  },
  /** A stamp landing on the card. */
  collect() {
    const c = audio(); if (!c) return
    tone(c, { from: 1319, length: 0.16, volume: 0.1 })
    tone(c, { from: 1760, start: 0.08, length: 0.35, volume: 0.1 })
  },
}
