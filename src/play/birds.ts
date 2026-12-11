/*
 * A flock of pigeons taking off from the last page's morning sky.
 *
 * Each bird is a small 3D model (a body, a fanned tail and two wings, each
 * wing in two parts that hinge at the shoulder and the wrist) flown through
 * 3D space and drawn in perspective, so a bird seen from behind, from below
 * or from the side keeps the right shape. The wingbeat is a bird's: a quick
 * downstroke with the wing spread, a slower upstroke with the outer wing
 * tucked in, the wingtip lagging the arm, and short glides once the flock is
 * cruising. The flock bursts up from the tap, settles on a shared heading,
 * banks through a slow turn and climbs away into the distance.
 */

type Vec = [number, number, number]

export interface Bird {
  x: number; y: number; z: number
  vx: number; vy: number; vz: number
  /** Wingbeat phase, 0 to 1, and beats per second. */
  phase: number
  rate: number
  /** Seconds left of a glide; how far the wings are held in a glide (0 flapping, 1 gliding). */
  glide: number
  hold: number
  /** Half the wingspan, in px, close up. */
  span: number
  age: number
  bank: number
  flock: Flock
}

interface Flock { heading: number; turn: number; climb: number; cruise: number }

/** Distance at which a bird is drawn at half its size. */
const DEPTH = 520
/** Downstroke share of one wingbeat. */
const DOWN = 0.42
/** We look up at the birds from the street: a point further away sits a little lower, so a
    wing seen from behind shows its underside instead of a hairline. */
const LOOK_UP = 0.4
const LOOK_COS = Math.cos(LOOK_UP)
const LOOK_SIN = Math.sin(LOOK_UP)

const add = (a: Vec, b: Vec, k = 1): Vec => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a: Vec): Vec => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }
const rand = (from: number, to: number) => from + Math.random() * (to - from)
const ease = (t: number) => t * t * (3 - 2 * t)

/** Puts up a flock of seven to ten birds from x, y; they head for the side with more room. */
export function takeOff(birds: Bird[], x: number, y: number, width: number) {
  const right = x < width / 2
  const flock: Flock = {
    heading: right ? rand(0.45, 1) : Math.PI - rand(0.45, 1),
    turn: rand(0.12, 0.32) * (Math.random() < 0.5 ? -1 : 1),
    climb: rand(-0.42, -0.28),
    cruise: rand(230, 290),
  }
  const count = 7 + Math.floor(Math.random() * 4)
  for (let i = 0; i < count; i++) {
    const out = rand(-1, 1)
    birds.push({
      x: x + out * 34, y: y + rand(-10, 16), z: rand(0, 50),
      vx: out * rand(80, 170) + (right ? 70 : -70), vy: -rand(160, 240), vz: rand(90, 170),
      phase: Math.random(), rate: rand(6.2, 7.4), glide: 0, hold: 0,
      span: rand(19, 25), age: -i * 0.035, bank: 0, flock,
    })
  }
  // Keep the sky from filling up: the oldest birds go first.
  if (birds.length > 48) birds.splice(0, birds.length - 48)
}

/** Moves every bird on by dt seconds, and drops the ones that are out of sight. */
export function stepBirds(birds: Bird[], dt: number, width: number, height: number) {
  const flocks = new Map<Flock, { c: Vec; v: Vec; n: number }>()
  for (const b of birds) {
    const f = flocks.get(b.flock) ?? { c: [0, 0, 0], v: [0, 0, 0], n: 0 }
    f.c = add(f.c, [b.x, b.y, b.z]); f.v = add(f.v, [b.vx, b.vy, b.vz]); f.n++
    flocks.set(b.flock, f)
  }
  for (const [flock] of flocks) flock.heading += flock.turn * dt

  for (const b of birds) {
    b.age += dt
    if (b.age < 0) continue
    const f = flocks.get(b.flock)!
    const h = b.flock.heading
    const want = unit([Math.cos(h), b.flock.climb, Math.sin(h)])
    // The first half second is all takeoff: climbing hard, not yet in formation.
    const settle = Math.min(1, b.age / 0.7)
    const speed = b.flock.cruise * (0.7 + 0.3 * settle)
    let a: Vec = [(want[0] * speed - b.vx) * 1.5 * settle, (want[1] * speed - b.vy) * 1.5 * settle, (want[2] * speed - b.vz) * 1.5 * settle]
    // Keep together, keep the same pace, and keep apart.
    const centre: Vec = [f.c[0] / f.n, f.c[1] / f.n, f.c[2] / f.n]
    a = add(a, [centre[0] - b.x, centre[1] - b.y, centre[2] - b.z], 0.35 * settle)
    a = add(a, [f.v[0] / f.n - b.vx, f.v[1] / f.n - b.vy, f.v[2] / f.n - b.vz], 0.5 * settle)
    for (const o of birds) {
      if (o === b || o.flock !== b.flock) continue
      const d: Vec = [b.x - o.x, b.y - o.y, b.z - o.z]
      const l = Math.hypot(...d)
      if (l < 42 && l > 0) a = add(a, d, (42 - l) * 9 / l)
    }
    // A takeoff fights gravity until the bird has its speed.
    a[1] += 140 * (1 - settle)
    const before: Vec = [b.vx, b.vy, b.vz]
    b.vx += a[0] * dt; b.vy += a[1] * dt; b.vz += a[2] * dt
    const v = Math.hypot(b.vx, b.vy, b.vz)
    const clamped = Math.min(Math.max(v, 120), 360) / (v || 1)
    b.vx *= clamped; b.vy *= clamped; b.vz *= clamped
    b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt

    // Bank into the turn: how fast the heading swings, seen from above.
    const swing = (before[0] * b.vz - before[2] * b.vx) / Math.max(1, b.vx * b.vx + b.vz * b.vz)
    b.bank += (Math.max(-0.7, Math.min(0.7, swing * 18)) - b.bank) * Math.min(1, dt * 4)

    // Beat fast to get up, then slower; once cruising, now and then glide on held wings.
    b.rate += ((b.age < 0.9 ? 7 : 4.3) - b.rate) * Math.min(1, dt * 1.5)
    if (b.glide > 0) b.glide -= dt
    else if (b.age > 1.3 && Math.random() < dt * 0.45) b.glide = rand(0.35, 0.8)
    // A glide starts at the top of a stroke, and the wings hold there until it ends.
    const gliding = b.glide > 0 && b.phase < 0.08
    b.hold += ((gliding ? 1 : 0) - b.hold) * Math.min(1, dt * 10)
    if (!gliding) b.phase = (b.phase + b.rate * dt * (1 - b.hold)) % 1
  }

  for (let i = birds.length - 1; i >= 0; i--) {
    const b = birds[i]
    const s = DEPTH / (DEPTH + b.z)
    const [sx, sy] = place(b, width, height)
    if (s < 0.26 || sy < -80 || sx < -100 || sx > width + 100) birds.splice(i, 1)
  }
}

/** Where a bird's centre lands on the page: perspective towards a point high in the sky. */
function place(b: Bird, width: number, height: number): [number, number, number] {
  const s = DEPTH / (DEPTH + b.z)
  const vx = width / 2
  const vy = height * 0.22
  return [vx + (b.x - vx) * s, vy + (b.y - vy) * s, s]
}

/** Shoulder and wrist angles (up is positive) and how far each half of the wing is spread. */
function stroke(phase: number): [number, number] {
  const up = 0.95
  const down = -0.55
  return phase < DOWN
    ? [up + (down - up) * ease(phase / DOWN), 0]
    : [down + (up - down) * ease((phase - DOWN) / (1 - DOWN)), Math.sin(Math.PI * (phase - DOWN) / (1 - DOWN))]
}

export function drawBirds(g: CanvasRenderingContext2D, birds: Bird[], width: number, height: number) {
  g.clearRect(0, 0, width, height)
  const order = birds.filter(b => b.age >= 0).sort((a, b) => b.z - a.z)
  for (const b of order) {
    const [cx, cy, s] = place(b, width, height)
    const span = b.span * s
    // Frame: forward along the flight, but a bird climbs with its body pitched up a little,
    // never standing on its tail; up as near the sky's up as it can be; then banked.
    const flat = Math.hypot(b.vx, b.vz)
    const pitch = Math.max(-0.4, Math.min(0.5, Math.atan2(-b.vy, flat)))
    const ahead: Vec = flat > 1 ? [b.vx / flat, 0, b.vz / flat] : [b.vx < 0 ? -1 : 1, 0, 0]
    const f: Vec = [ahead[0] * Math.cos(pitch), -Math.sin(pitch), ahead[2] * Math.cos(pitch)]
    const level = unit(add([0, -1, 0], f, -dot([0, -1, 0], f)))
    const side = cross(f, level)
    const cb = Math.cos(b.bank)
    const sb = Math.sin(b.bank)
    const u = add(level.map(n => n * cb) as Vec, side, sb)
    const r = add(side.map(n => n * cb) as Vec, level, -sb)
    // The body rises a little on each downstroke.
    const lift = b.phase < DOWN ? Math.sin(Math.PI * b.phase / DOWN) * 0.05 : 0
    const at = (p: Vec): [number, number] => {
      const q = add(p, u, -lift)
      return [cx + q[0] * span, cy + (q[1] * LOOK_COS + q[2] * LOOK_SIN) * span]
    }
    const point = (fw: number, side: number, upw: number): Vec => add(add(f.map(n => n * fw) as Vec, r, side), u, upw)

    // Far from the viewer a bird fades into the morning haze; it fades out as it goes.
    const alpha = Math.min(1, Math.max(0, (s - 0.26) / 0.22)) * 0.94
    g.globalAlpha = alpha
    g.fillStyle = '#272b3c'
    g.strokeStyle = '#272b3c'
    g.lineJoin = 'round'
    g.lineCap = 'round'

    const [shoulder, tuck] = stroke(b.phase)
    const [shoulderLag, tuckLag] = stroke((b.phase + 0.93) % 1)
    const held = b.hold
    const a1 = shoulder * (1 - held) + 0.14 * held
    const a2 = shoulderLag * 1.18 * (1 - held) + 0.06 * held
    const fold1 = 1 - 0.18 * tuck * (1 - held)
    const fold2 = 1 - 0.5 * tuckLag * (1 - held)

    for (const side of [-1, 1]) {
      const d1: Vec = add(r.map(n => n * side * Math.cos(a1)) as Vec, u, Math.sin(a1))
      const d2: Vec = add(r.map(n => n * side * Math.cos(a2)) as Vec, u, Math.sin(a2))
      const root = point(0.1, 0, 0)
      const wrist = add(add(root, d1, 0.4 * fold1), f, 0.05)
      const tip = add(add(wrist, d2, 0.66 * fold2), f, -0.22 * fold2)
      const tipBack = add(tip, f, -0.05)
      const wristBack = add(wrist, f, -0.28)
      const rootBack = add(root, f, -0.27)
      const lead = add(root, f, 0.08)
      // The primaries fan out between the tip and the wrist; a notch in the trailing edge marks them.
      const notch = add(add(tip.map(n => n * 0.55) as Vec, wristBack, 0.45), f, 0.05)
      const shape = [lead, wrist, tip, tipBack, notch, wristBack, rootBack].map(at)
      g.beginPath()
      g.moveTo(...shape[0])
      g.quadraticCurveTo(...at(add(add(root, d1, 0.22 * fold1), f, 0.11)), ...shape[1])
      for (const p of shape.slice(2)) g.lineTo(...p)
      g.closePath()
      g.fill()
      g.lineWidth = Math.max(0.6, span * 0.035)
      g.stroke()
    }

    // The body: a pigeon's teardrop, plump at the chest, from a round head to the tail, and a
    // fanned tail behind. The body is round in section, so it is drawn flat on the page; the
    // tail is a fan, so it turns with the bird.
    const head = at(point(0.34, 0, 0.03))
    const base = at(point(-0.28, 0, 0))
    const axis = [base[0] - head[0], base[1] - head[1]]
    const length = Math.hypot(axis[0], axis[1])
    g.beginPath()
    if (length < span * 0.16) g.arc(head[0], head[1], span * 0.14, 0, Math.PI * 2)
    else {
      const n = [-axis[1] / length, axis[0] / length]
      const profile: Array<[number, number]> = [[0.1, 0.08], [0.3, 0.15], [0.55, 0.14], [0.8, 0.09], [1, 0.045]]
      const along = (t: number, w: number): [number, number] => [head[0] + axis[0] * t + n[0] * w * span, head[1] + axis[1] * t + n[1] * w * span]
      g.moveTo(...along(0, 0))
      for (const [t, w] of profile) g.lineTo(...along(t, w))
      for (const [t, w] of profile.slice().reverse()) g.lineTo(...along(t, -w))
      g.closePath()
    }
    g.fill()
    g.beginPath()
    g.arc(head[0], head[1], Math.max(1, span * 0.095), 0, Math.PI * 2)
    g.fill()
    g.beginPath()
    g.moveTo(...at(point(-0.24, 0.05, 0)))
    g.lineTo(...at(point(-0.46, 0.13, -0.01)))
    g.lineTo(...at(point(-0.49, 0, -0.01)))
    g.lineTo(...at(point(-0.46, -0.13, -0.01)))
    g.lineTo(...at(point(-0.24, -0.05, 0)))
    g.closePath()
    g.fill()
    g.lineWidth = Math.max(0.8, span * 0.04)
    g.stroke()
  }
  g.globalAlpha = 1
}

/** Frames in the strip of a far-off pigeon cruising past, one every 1/30 s: four wingbeats, then a glide. */
export const CRUISE_FRAMES = 54
const CRUISE_FPS = 30

/** Wingbeat phase and how far the wings are held, at time t into one cruise cycle. */
function cruisePose(t: number): [number, number] {
  const flapping = 1
  const end = CRUISE_FRAMES / CRUISE_FPS
  if (t < flapping) return [(t * 4) % 1, ease(Math.max(0, (t - 0.85) / 0.15))]
  // Out of the glide the wings rise into the top of the next downstroke.
  if (t > end - 0.15) { const k = (t - (end - 0.15)) / 0.15; return [0.8 + 0.2 * k, 1 - ease(k)] }
  return [0.6, 1]
}

let cruise: Promise<string> | undefined

/**
 * A strip of frames of one pigeon flying to the right and away across the
 * morning sky, seen from the street (a bird seen square from the side is only
 * a body and two strokes), drawn with the same model as the flock. Drawn once and
 * shared; the birds over the morning city step through it in CSS.
 */
export function cruiseSprite(size = 64): Promise<string> {
  cruise ??= new Promise(resolve => {
    const frame = document.createElement('canvas')
    frame.width = frame.height = size
    const strip = document.createElement('canvas')
    strip.width = size * CRUISE_FRAMES
    strip.height = size
    const g = frame.getContext('2d')
    const out = strip.getContext('2d')
    if (!g || !out) return resolve('')
    const flock: Flock = { heading: 0, turn: 0, climb: 0, cruise: 0 }
    for (let i = 0; i < CRUISE_FRAMES; i++) {
      const [phase, hold] = cruisePose(i / CRUISE_FPS)
      drawBirds(g, [{ x: size / 2, y: size * 0.55, z: 0, vx: 1, vy: 0, vz: 0.9, phase, rate: 4, glide: 0, hold, span: size * 0.3, age: 1, bank: 0, flock }], size, size)
      out.drawImage(frame, i * size, 0)
    }
    strip.toBlob(blob => resolve(blob ? URL.createObjectURL(blob) : strip.toDataURL()))
  })
  return cruise
}
