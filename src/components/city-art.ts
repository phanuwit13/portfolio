/*
 * The city behind the pages and on the last page, drawn like an anime background.
 *
 * Buildings have a front in shadow and a side turned to the light, a rim of
 * light along the edges that face it, roof furniture (water tanks, air
 * conditioners, antennas, railings, the odd billboard) and windows floor by
 * floor. The far streets fade into the haze, the near ones are inked. Clouds
 * are cel-shaded in three tones. At dusk the glow is the sunset behind the
 * city and the windows are lit; in the morning the sun is low on the right,
 * Fuji stands pale behind the text and a pagoda rises among the roofs.
 *
 * At night (behind the pages) the city glows magenta into a starry sky with a
 * crescent moon and clouds lit from below by the streets.
 *
 * Everything is drawn once into the canvas, and again only when its size
 * changes, so none of it costs anything while the page is open.
 */

type G = CanvasRenderingContext2D
export type ArtVariant = 'night' | 'dusk' | 'morning'

/** A small seeded random generator, so the city looks the same on every visit. */
export function seeded(seed: number) {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

interface Look {
  /** The front of a building, turned away from the light. */
  face: string
  /** The side turned to the light. */
  side: string
  /** The edges that catch the light, and how wide. */
  rim: string
  rimWidth: number
  /** Ink around the near buildings. */
  outline?: string
  roof: string
  /** Night: the share of floors with their lights on. */
  lit: number
  /** Day: glass on the front and on the lit side, and the share of windows catching the sun. */
  glass: string
  glassSide: string
  glint: number
  /** How often a building carries a sign, and how much roof furniture it has. */
  signs: number
  detail: number
}

interface Band { minH: number; maxH: number; minW: number; maxW: number; look: Look }

const warmLights = ['#ffd58a', '#ffe7b5', '#ffc773', '#fff1cf']
const coolLights = ['#a6e3ff', '#c9b8ff', '#9df0ff']
const neon = ['#ff5fb4', '#5ff0ff', '#ffb347', '#b892ff']

type Rect = [number, number, number, number]

/** One building standing on the ground at y, its side towards lightX. */
function building(g: G, r: () => number, x: number, w: number, h: number, ground: number, look: Look, lightX: number, night: boolean) {
  const top = ground - h
  const kind = r()
  // A plain block, a tower with a setback crown, or a block stepped in near the top.
  const parts: Rect[] = []
  if (kind < 0.22 && h > 110 && w > 30) {
    const low = Math.round(h * (0.55 + r() * 0.2))
    const inset = Math.round(w * (0.14 + r() * 0.1))
    parts.push([x, ground - low, w, low], [x + inset, top, w - inset * 2, h - low])
  } else if (kind < 0.42 && h > 80) {
    const crown = Math.round(Math.min(16, h * 0.07))
    parts.push([x, top + crown, w, h - crown], [x + Math.round(w * 0.12), top, Math.round(w * 0.76), crown])
  } else parts.push([x, top, w, h])

  const toRight = x + w / 2 < lightX
  for (const [px, py, pw, ph] of parts) {
    const side = Math.max(3, Math.round(pw * 0.17))
    g.fillStyle = look.face
    g.fillRect(px, py, pw, ph)
    g.fillStyle = look.side
    g.fillRect(toRight ? px + pw - side : px, py, side, ph)
    windows(g, r, px, py, pw, ph, side, toRight, look, night)
  }
  roof(g, r, parts[parts.length - 1], look, night, toRight)
  // A sign hung on the front, now and then.
  if (night && r() < look.signs && h > 70) sign(g, r, parts[0], toRight)

  // Light along the top edges and down the side that faces it.
  g.fillStyle = look.rim
  for (const [px, py, pw, ph] of parts) {
    g.fillRect(px, py, pw, look.rimWidth)
    g.fillRect(toRight ? px + pw - look.rimWidth : px, py, look.rimWidth, ph)
  }
  if (look.outline) {
    g.strokeStyle = look.outline
    g.lineWidth = 1.25
    for (const [px, py, pw, ph] of parts) g.strokeRect(px + 0.5, py + 0.5, pw - 1, ph)
  }
}

function windows(g: G, r: () => number, px: number, py: number, pw: number, ph: number, side: number, toRight: boolean, look: Look, night: boolean) {
  const ribbon = r() < 0.38
  const floor = night ? 8 : 9
  const front: [number, number] = toRight ? [px + 3, px + pw - side - 2] : [px + side + 2, px + pw - 3]
  const lit: [number, number] = toRight ? [px + pw - side + 1, px + pw - 2] : [px + 1, px + side - 1]
  for (let y = py + 7; y < py + ph - 5; y += floor) {
    if (night) {
      // Whole floors lit (offices working late), or a window here and there.
      const on = r() < look.lit * 0.55
      const tone = r() < 0.78 ? warmLights[Math.floor(r() * warmLights.length)] : coolLights[Math.floor(r() * coolLights.length)]
      g.fillStyle = tone
      if (ribbon) {
        if (!on && r() > look.lit * 0.3) continue
        g.globalAlpha = 0.55 + r() * 0.4
        g.fillRect(front[0], y, front[1] - front[0], 3)
        g.globalAlpha *= 0.55
        if (lit[1] - lit[0] > 1) g.fillRect(lit[0], y, lit[1] - lit[0], 3)
      } else {
        for (let cx = front[0]; cx + 3 <= front[1]; cx += 6) {
          if (on ? r() > 0.85 : r() > look.lit * 0.32) continue
          g.globalAlpha = 0.5 + r() * 0.5
          g.fillRect(cx, y, 3, 4)
        }
        for (let cx = lit[0]; cx + 2 <= lit[1]; cx += 4) {
          if (on ? r() > 0.7 : r() > look.lit * 0.2) continue
          g.globalAlpha = 0.3 + r() * 0.3
          g.fillRect(cx, y, 2, 4)
        }
      }
    } else {
      // Glass that holds the sky; on the side facing the sun, a few panes flash.
      g.globalAlpha = 0.5
      g.fillStyle = look.glass
      if (ribbon) g.fillRect(front[0], y, front[1] - front[0], 3)
      else for (let cx = front[0]; cx + 3 <= front[1]; cx += 6) g.fillRect(cx, y, 3, 4)
      for (let cx = lit[0]; cx + 2 <= lit[1]; cx += 4) {
        g.fillStyle = r() < look.glint ? '#fffaf0' : look.glassSide
        g.globalAlpha = 0.85
        g.fillRect(cx, y, 2, ribbon ? 3 : 4)
      }
    }
  }
  g.globalAlpha = 1
}

/** Water tanks, air conditioners, an antenna, a railing, sometimes a billboard. */
function roof(g: G, r: () => number, [px, py, pw]: Rect, look: Look, night: boolean, toRight: boolean) {
  if (r() > look.detail) return
  g.fillStyle = look.roof
  if (pw > 22 && r() < 0.4) {
    // A railing round the roof.
    g.fillRect(px + 2, py - 4, pw - 4, 1)
    for (let rx = px + 2; rx < px + pw - 2; rx += 6) g.fillRect(rx, py - 4, 1, 4)
  }
  if (pw > 18 && r() < 0.45) {
    // A water tank on legs, with a lit side.
    const tw = 7 + Math.round(r() * 5)
    const th = 6 + Math.round(r() * 4)
    const tx = px + Math.round(3 + r() * (pw - tw - 6))
    const ty = py - th - 4
    g.fillRect(tx + 1, ty + th, 1, 4)
    g.fillRect(tx + tw - 2, ty + th, 1, 4)
    g.beginPath()
    g.roundRect(tx, ty, tw, th, [tw / 2, tw / 2, 1, 1])
    g.fill()
    g.fillStyle = look.rim
    g.fillRect(toRight ? tx + tw - 1.5 : tx, ty + 2, 1.5, th - 2)
    g.fillStyle = look.roof
  }
  if (pw > 16 && r() < 0.5) {
    // Air conditioners in a row.
    const count = 1 + Math.floor(r() * 3)
    let ax = px + Math.round(r() * (pw - count * 7))
    for (let i = 0; i < count && ax + 5 < px + pw; i++, ax += 7) g.fillRect(ax, py - 4, 5, 4)
  }
  if (r() < 0.4) {
    // An antenna, its warning light lit at night.
    const ax = px + Math.round(pw * (0.25 + r() * 0.5))
    const ah = 10 + Math.round(r() * 18)
    g.fillRect(ax, py - ah, 1.5, ah)
    g.fillRect(ax - 3, py - ah * 0.6, 7, 1)
    if (night) light(g, ax + 0.75, py - ah, '#ff4d5e', 2)
  }
  if (pw > 34 && r() < 0.14) {
    // A billboard on a frame: a lit panel by night, a pale one by day. No words, just shapes.
    const bw = Math.round(pw * 0.7)
    const bh = 11 + Math.round(r() * 7)
    const bx = px + Math.round((pw - bw) / 2)
    const by = py - bh - 7
    g.fillRect(bx + 3, by + bh, 1.5, 7)
    g.fillRect(bx + bw - 4, by + bh, 1.5, 7)
    const color = neon[Math.floor(r() * neon.length)]
    g.fillStyle = night ? '#1a1240' : '#eef1f7'
    g.fillRect(bx, by, bw, bh)
    g.save()
    if (night) { g.shadowColor = color; g.shadowBlur = 8 }
    g.strokeStyle = night ? color : look.roof
    g.lineWidth = 1.2
    g.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1)
    g.fillStyle = night ? color : '#c9a6a0'
    for (let i = 0, gx = bx + 4; gx < bx + bw - 6; i++, gx += 6 + Math.round(r() * 3)) g.fillRect(gx, by + 3 + (i % 2), 4, bh - 7)
    g.restore()
  }
}

/** A vertical sign hung from the front of a building, lit in neon. */
function sign(g: G, r: () => number, [px, py, pw, ph]: Rect, toRight: boolean) {
  const sw = 7 + Math.round(r() * 3)
  const sh = Math.min(ph - 24, 24 + Math.round(r() * 26))
  if (sh < 16) return
  const sx = toRight ? px + 2 : px + pw - sw - 2
  const sy = py + 14 + Math.round(r() * Math.max(0, ph * 0.3 - 14))
  const color = neon[Math.floor(r() * neon.length)]
  g.save()
  g.fillStyle = '#140d36'
  g.fillRect(sx, sy, sw, sh)
  g.shadowColor = color
  g.shadowBlur = 10
  g.strokeStyle = color
  g.lineWidth = 1.2
  g.strokeRect(sx + 0.5, sy + 0.5, sw - 1, sh - 1)
  g.fillStyle = color
  for (let gy = sy + 4; gy < sy + sh - 5; gy += 7) g.fillRect(sx + 2.5, gy, sw - 5, 4)
  g.restore()
}

/** A small light with a halo. */
function light(g: G, x: number, y: number, color: string, size: number) {
  g.save()
  g.shadowColor = color
  g.shadowBlur = size * 4
  g.fillStyle = color
  g.beginPath()
  g.arc(x, y, size, 0, Math.PI * 2)
  g.fill()
  g.restore()
}

function street(g: G, r: () => number, width: number, ground: number, unit: number, band: Band, lightX: number, night: boolean) {
  let x = -Math.round(r() * band.maxW)
  while (x < width) {
    const w = Math.round(band.minW + r() * (band.maxW - band.minW))
    const h = Math.round((band.minH + r() ** 1.6 * (band.maxH - band.minH)) * unit)
    building(g, r, x, w, h, ground, band.look, lightX, night)
    x += w + (r() < 0.22 ? 4 + Math.round(r() * 14) : 0)
  }
}

type Puff = [number, number, number, number]

/**
 * A cel-shaded cloud in three tones: its body, a band on the side away from
 * the sky (lit from below at dusk, in shade in the morning) and a thin rim on
 * the edge facing the light. flat cuts the underside straight, like cumulus.
 */
function cloud(g: G, x: number, y: number, size: number, puffs: Puff[], body: string, band: string, rim: string, depth: number, rimShift: [number, number], flat = Infinity) {
  const shape = new Path2D()
  for (const [dx, dy, rx, ry] of puffs) {
    const cx = x + dx * size
    const cy = y + dy * size
    shape.moveTo(cx + rx * size, cy)
    shape.ellipse(cx, cy, rx * size, ry * size, 0, 0, Math.PI * 2)
  }
  g.save()
  if (flat !== Infinity) {
    g.beginPath()
    g.rect(x - 30 * size, y - 30 * size, 60 * size, 30 * size + flat * size)
    g.clip()
  }
  g.clip(shape)
  g.fillStyle = rim
  g.fillRect(x - 30 * size, y - 30 * size, 60 * size, 60 * size)
  g.translate(-rimShift[0], -rimShift[1])
  g.fillStyle = band
  g.fill(shape)
  g.translate(rimShift[0], rimShift[1] - depth)
  g.fillStyle = body
  g.fill(shape)
  g.restore()
}

/** Puffs for a heaped cumulus: a row along the base, smaller heads above. */
function cumulus(r: () => number): Puff[] {
  const puffs: Puff[] = []
  const base = 4 + Math.floor(r() * 3)
  for (let i = 0; i < base; i++) {
    const rad = 0.5 + r() * 0.3
    puffs.push([(i - (base - 1) / 2) * 0.7, 0, rad, rad * 0.85])
  }
  const heads = 2 + Math.floor(r() * 3)
  for (let i = 0; i < heads; i++) {
    const rad = 0.45 + r() * 0.35
    puffs.push([(r() - 0.5) * base * 0.5, -0.35 - r() * 0.5, rad, rad])
  }
  return puffs
}

/** Puffs for a long band of cloud at dusk: a row of flattened puffs with a few bumps on top. */
function stratus(r: () => number): Puff[] {
  const count = 6 + Math.floor(r() * 4)
  const puffs = Array.from({ length: count }, (_, i) => [(i - count / 2) * 0.66 + r() * 0.3, (r() - 0.5) * 0.16, 0.6 + r() * 0.5, 0.3 + r() * 0.16] as Puff)
  const bumps = 3 + Math.floor(r() * 3)
  for (let i = 0; i < bumps; i++) puffs.push([(r() - 0.5) * count * 0.5, -0.28 - r() * 0.2, 0.42 + r() * 0.3, 0.34 + r() * 0.12])
  return puffs
}

function sky(g: G, width: number, height: number, stops: [number, string][]) {
  const fill = g.createLinearGradient(0, 0, 0, height)
  for (const [stop, color] of stops) fill.addColorStop(stop, color)
  g.fillStyle = fill
  g.fillRect(0, 0, width, height)
}

function glow(g: G, x: number, y: number, reach: number, stops: [number, string][]) {
  const fill = g.createRadialGradient(x, y, 0, x, y, reach)
  for (const [stop, color] of stops) fill.addColorStop(stop, color)
  g.fillStyle = fill
  g.fillRect(0, 0, g.canvas.width, g.canvas.height)
}

/** A haze that rises from y + depth to y, so the streets behind it fall back. */
function haze(g: G, width: number, y: number, depth: number, color: string, alpha: number) {
  const fill = g.createLinearGradient(0, y, 0, y + depth)
  fill.addColorStop(0, `rgba(${color}, 0)`)
  fill.addColorStop(1, `rgba(${color}, ${alpha})`)
  g.fillStyle = fill
  g.fillRect(0, y, width, depth)
}

/* ---------------- Dusk ---------------- */

const duskSky: [number, string][] = [[0, '#0e0b2e'], [0.36, '#1f1756'], [0.56, '#4c2a80'], [0.7, '#a8407f'], [0.8, '#f26a78'], [0.9, '#ffa274'], [1, '#ffc285']]

/** The broadcast tower: two legs braced in a lattice, two lit decks and a mast of warning lights. */
function tower(g: G, width: number, height: number) {
  const x = width * 0.72
  const tip = height * 0.12
  const top = height * 0.2
  const base = height
  const half = (y: number) => 3 + ((y - top) / (base - top)) ** 1.25 * 24
  const outline = new Path2D()
  outline.moveTo(x - 3, top)
  outline.lineTo(x + 3, top)
  for (let y = top; y <= base; y += 8) outline.lineTo(x + half(y), y)
  for (let y = base; y >= top; y -= 8) outline.lineTo(x - half(y), y)
  outline.closePath()
  g.fillStyle = '#150f36'
  g.fill(outline)
  // The lattice, picked out by the sunset behind it.
  g.save()
  g.clip(outline)
  g.strokeStyle = 'rgba(255, 143, 176, .32)'
  g.lineWidth = 1
  g.beginPath()
  for (let y = top + 6; y < base; y += 14) {
    g.moveTo(x - half(y), y)
    g.lineTo(x + half(y + 14), y + 14)
    g.moveTo(x + half(y), y)
    g.lineTo(x - half(y + 14), y + 14)
    g.moveTo(x - half(y), y)
    g.lineTo(x + half(y), y)
  }
  g.stroke()
  g.restore()
  // Rim light down both legs.
  g.strokeStyle = 'rgba(255, 150, 170, .8)'
  g.lineWidth = 1.2
  g.beginPath()
  g.moveTo(x - 3, top)
  for (let y = top; y <= base; y += 8) g.lineTo(x - half(y), y)
  g.moveTo(x + 3, top)
  for (let y = top; y <= base; y += 8) g.lineTo(x + half(y), y)
  g.stroke()
  // The mast, with warning lights on the way up (the top one blinks, drawn in CSS).
  g.fillStyle = '#150f36'
  g.fillRect(x - 1.25, tip, 2.5, top - tip)
  g.fillRect(x - 2.5, top - (top - tip) * 0.45, 5, 3)
  for (const at of [0.35, 0.7]) light(g, x, top - (top - tip) * at, '#ff4d5e', 1.6)
  // Observation decks: drums with a band of lit windows and light along the rim.
  for (const [at, size] of [[0.36, 16], [0.5, 23]] as const) {
    const y = height * at
    g.fillStyle = '#1b1342'
    g.beginPath()
    g.roundRect(x - size, y, size * 2, 11, 3)
    g.fill()
    g.save()
    g.shadowColor = '#7fe9ff'
    g.shadowBlur = 8
    g.fillStyle = 'rgba(127, 233, 255, .9)'
    g.fillRect(x - size + 3, y + 4, size * 2 - 6, 2.5)
    g.restore()
    g.fillStyle = '#ffd58a'
    for (let wx = x - size + 5; wx < x + size - 5; wx += 5) if ((wx | 0) % 3) g.fillRect(wx, y + 4, 1.5, 2.5)
    g.fillStyle = 'rgba(255, 160, 180, .9)'
    g.fillRect(x - size + 2, y, size * 2 - 4, 1.2)
  }
}

function drawDusk(g: G, width: number, height: number) {
  const r = seeded(23)
  const unit = Math.min(height, width * 1.1)
  sky(g, width, height, duskSky)

  const stars = Math.round((width * height) / 3600)
  g.fillStyle = '#ffffff'
  for (let i = 0; i < stars; i++) {
    const y = r() ** 1.5 * height * 0.6
    g.globalAlpha = (0.2 + r() * 0.7) * (1 - y / (height * 0.68))
    g.fillRect(Math.round(r() * width), Math.round(y), r() < 0.93 ? 1 : 2, r() < 0.93 ? 1 : 2)
  }
  g.globalAlpha = 1

  // Long clouds over the sunset, dark above and lit from below. Most of them sit to the
  // right, away from the text.
  const clouds: Array<[number, number, number]> = [[0.92, 0.38, 46], [0.58, 0.48, 54], [0.82, 0.58, 40], [0.42, 0.66, 30]]
  const scale = Math.min(1, 0.5 + width / 1800)
  for (const [cx, cy, size] of clouds) cloud(g, width * cx, height * cy, size * scale, stratus(r), '#2b2064', '#b9558f', '#ffb487', size * scale * 0.34, [0, 3])

  glow(g, width / 2, height * 1.08, width * 0.8, [[0, 'rgba(255, 160, 130, .42)'], [0.5, 'rgba(255, 110, 150, .16)'], [1, 'rgba(255, 79, 168, 0)']])

  const ground = height
  const lightX = width / 2
  street(g, r, width, ground, unit, { minH: 0.12, maxH: 0.4, minW: 16, maxW: 48, look: { face: '#3a2a70', side: '#4b3685', rim: 'rgba(255, 160, 190, .55)', rimWidth: 1, roof: '#3a2a70', lit: 0.1, glass: '', glassSide: '', glint: 0, signs: 0, detail: 0.45 } }, lightX, true)
  haze(g, width, height * 0.62, height * 0.38, '255, 140, 150', 0.28)
  tower(g, width, height)
  street(g, r, width, ground, unit, { minH: 0.08, maxH: 0.3, minW: 24, maxW: 66, look: { face: '#24185a', side: '#33246f', rim: 'rgba(255, 150, 180, .8)', rimWidth: 1.5, roof: '#1d1450', lit: 0.3, glass: '', glassSide: '', glint: 0, signs: 0.12, detail: 0.7 } }, lightX, true)
  haze(g, width, height * 0.8, height * 0.2, '255, 120, 150', 0.22)
  street(g, r, width, ground, unit, { minH: 0.03, maxH: 0.15, minW: 34, maxW: 92, look: { face: '#120c33', side: '#1c1446', rim: 'rgba(255, 154, 168, .95)', rimWidth: 2, outline: '#07051a', roof: '#120c33', lit: 0.4, glass: '', glassSide: '', glint: 0, signs: 0.22, detail: 0.8 } }, lightX, true)
  haze(g, width, height * 0.9, height * 0.1, '255, 110, 150', 0.2)
}

/* ---------------- Night ---------------- */

const nightSky: [number, string][] = [[0, '#06051a'], [0.5, '#110e36'], [0.8, '#241a58'], [1, '#3e2470']]

/** A crescent moon with a soft halo: the full disc, less a disc set off to one side. */
function moon(g: G, x: number, y: number, radius: number) {
  glow(g, x, y, radius * 5, [[0, 'rgba(255, 240, 214, .22)'], [1, 'rgba(255, 240, 214, 0)']])
  const disc = new Path2D()
  disc.arc(x, y, radius, 0, Math.PI * 2)
  const crescent = new Path2D()
  crescent.arc(x, y, radius, 0, Math.PI * 2)
  crescent.moveTo(x - radius * 0.42 + radius * 0.92, y - radius * 0.22)
  crescent.arc(x - radius * 0.42, y - radius * 0.22, radius * 0.92, 0, Math.PI * 2)
  g.save()
  g.clip(disc)
  g.fillStyle = '#fff1d6'
  g.fill(crescent, 'evenodd')
  g.restore()
}

function drawNight(g: G, width: number, height: number) {
  const r = seeded(7)
  const unit = Math.min(height, width * 1.1)
  sky(g, width, height, nightSky)

  const stars = Math.round((width * height) / 3600)
  g.fillStyle = '#ffffff'
  for (let i = 0; i < stars; i++) {
    const y = r() ** 1.5 * height * 0.62
    g.globalAlpha = (0.2 + r() * 0.7) * (1 - y / (height * 0.7))
    g.fillRect(Math.round(r() * width), Math.round(y), r() < 0.93 ? 1 : 2, r() < 0.93 ? 1 : 2)
  }
  g.globalAlpha = 1
  moon(g, width * 0.86, height * 0.15, Math.min(width, height) * 0.032)

  // Clouds lit from below by the streets. They keep off the edges of the screen, where only a
  // sliver of them would show beside the pages.
  const scale = Math.min(1, 0.5 + width / 1800)
  const clouds: Array<[number, number, number]> = [[0.3, 0.42, 44], [0.64, 0.3, 40], [0.52, 0.55, 42]]
  for (const [cx, cy, size] of clouds) cloud(g, width * cx, height * cy, size * scale, stratus(r), '#16123c', '#5b2d82', '#ff7ac8', size * scale * 0.3, [0, 2.5])

  glow(g, width / 2, height * 1.06, width * 0.78, [[0, 'rgba(255, 79, 168, .3)'], [0.55, 'rgba(160, 70, 200, .12)'], [1, 'rgba(255, 79, 168, 0)']])

  const ground = height
  const lightX = width / 2
  street(g, r, width, ground, unit, { minH: 0.12, maxH: 0.44, minW: 16, maxW: 48, look: { face: '#231c58', side: '#2d2468', rim: 'rgba(255, 120, 200, .45)', rimWidth: 1, roof: '#231c58', lit: 0.12, glass: '', glassSide: '', glint: 0, signs: 0, detail: 0.45 } }, lightX, true)
  haze(g, width, height * 0.6, height * 0.4, '255, 79, 168', 0.16)
  street(g, r, width, ground, unit, { minH: 0.07, maxH: 0.3, minW: 24, maxW: 66, look: { face: '#17123f', side: '#211a52', rim: 'rgba(255, 110, 200, .7)', rimWidth: 1.5, roof: '#120e36', lit: 0.32, glass: '', glassSide: '', glint: 0, signs: 0.16, detail: 0.7 } }, lightX, true)
  haze(g, width, height * 0.8, height * 0.2, '255, 79, 168', 0.14)
  street(g, r, width, ground, unit, { minH: 0.03, maxH: 0.15, minW: 34, maxW: 92, look: { face: '#0b0824', side: '#130f34', rim: 'rgba(127, 233, 255, .75)', rimWidth: 2, outline: '#04030f', roof: '#0b0824', lit: 0.42, glass: '', glassSide: '', glint: 0, signs: 0.24, detail: 0.8 } }, lightX, true)
  haze(g, width, height * 0.9, height * 0.1, '255, 79, 168', 0.16)
}

/* ---------------- Morning ---------------- */

const morningSky: [number, string][] = [[0, '#9fc3e2'], [0.42, '#d6e4ee'], [0.68, '#f9e5d2'], [0.86, '#ffd9b4'], [1, '#ffcf9f']]

/** Fuji in the haze: a lit flank to the sun, a shaded one, ridges and snow running down the gullies. */
function fuji(g: G, r: () => number, width: number, height: number) {
  const x = width * 0.3
  const foot = height * 0.78
  const spread = width * 0.34
  // Fuji's own proportions, so it does not turn into a spike on a narrow screen.
  const peak = foot - Math.min(height * 0.34, spread * 0.64)
  const crater = spread * 0.09
  const mountain = new Path2D()
  mountain.moveTo(x - spread, foot)
  mountain.quadraticCurveTo(x - spread * 0.32, foot - (foot - peak) * 0.62, x - crater, peak)
  mountain.lineTo(x - crater * 0.3, peak + 2)
  mountain.lineTo(x + crater * 0.4, peak + 1)
  mountain.lineTo(x + crater, peak)
  mountain.quadraticCurveTo(x + spread * 0.32, foot - (foot - peak) * 0.62, x + spread, foot)
  mountain.closePath()
  g.fillStyle = '#b3bfd6'
  g.fill(mountain)
  g.save()
  g.clip(mountain)
  // The flank facing the sun, its edge following a ridge.
  g.fillStyle = '#c8cfe0'
  g.beginPath()
  g.moveTo(x + crater * 0.4, peak)
  for (let t = 0; t <= 1; t += 0.1) g.lineTo(x + crater * 0.4 + spread * 0.12 * t + Math.sin(t * 9) * 4, peak + (foot - peak) * t)
  g.lineTo(x + spread, foot)
  g.lineTo(x + spread, peak)
  g.closePath()
  g.fill()
  // Ridges running down the slopes.
  g.strokeStyle = 'rgba(140, 152, 184, .35)'
  g.lineWidth = 1.2
  for (let i = 0; i < 9; i++) {
    const t = (i + 0.5) / 9
    const startX = x + (t - 0.5) * crater * 2
    const endX = x + (t - 0.5) * spread * 1.7
    g.beginPath()
    g.moveTo(startX, peak + 8)
    g.quadraticCurveTo(startX + (endX - startX) * 0.3, peak + (foot - peak) * 0.4, endX, foot - (foot - peak) * (0.05 + r() * 0.12))
    g.stroke()
  }
  // Snow on the summit, reaching down the gullies; bluish on the shaded side.
  const snowLine = peak + (foot - peak) * 0.22
  const snow = new Path2D()
  snow.moveTo(x - crater * 1.1, peak - 1)
  snow.lineTo(x + crater * 1.1, peak - 1)
  const fingers = 9
  for (let i = 0; i <= fingers; i++) {
    const t = i / fingers
    const fx = x + crater * 1.1 + spread * 0.16 - t * (crater * 2.2 + spread * 0.32)
    const reach = i % 2 ? snowLine + 6 + r() * 16 : snowLine - 6 + r() * 4
    snow.lineTo(fx, reach)
  }
  snow.closePath()
  g.fillStyle = '#dfe5f1'
  g.fill(snow)
  g.clip(snow)
  g.fillStyle = '#f7f8fc'
  g.fillRect(x + crater * 0.2, peak - 4, spread, foot - peak)
  g.restore()
}

/** A five-storey pagoda: storeys with railed balconies, tiled roofs with up-turned eaves and a ringed spire. */
function pagoda(g: G, x: number, base: number, size: number) {
  const storey = size / 6.2
  const body = '#a4abc4'
  const roofTop = '#8e97b4'
  const roofUnder = '#78819f'
  const rim = '#f6dcc4'
  for (let level = 0; level < 5; level++) {
    const y = base - storey * (level + 1)
    const half = size * (0.34 - level * 0.042)
    const wall = half * 0.52
    g.fillStyle = body
    g.fillRect(x - wall, y + storey * 0.25, wall * 2, storey * 0.75)
    // Posts and a balcony rail.
    g.fillStyle = roofUnder
    for (const px of [-0.8, -0.27, 0.27, 0.8]) g.fillRect(x + wall * px - 0.6, y + storey * 0.3, 1.2, storey * 0.7)
    g.fillRect(x - wall - 2, y + storey * 0.62, wall * 2 + 4, 1.2)
    g.fillStyle = rim
    g.fillRect(x + wall - 1.5, y + storey * 0.25, 1.5, storey * 0.75)
    // The roof: a dark underside of rafters, then the tiled top with its eaves turned up.
    const eave = half + storey * 0.35
    g.fillStyle = roofUnder
    g.beginPath()
    g.moveTo(x - eave, y + storey * 0.02)
    g.quadraticCurveTo(x, y + storey * 0.42, x + eave, y + storey * 0.02)
    g.lineTo(x + wall, y + storey * 0.3)
    g.lineTo(x - wall, y + storey * 0.3)
    g.closePath()
    g.fill()
    g.fillStyle = roofTop
    g.beginPath()
    g.moveTo(x - eave - storey * 0.08, y - storey * 0.08)
    g.quadraticCurveTo(x - half * 0.5, y + storey * 0.16, x - half * 0.35, y - storey * 0.04)
    g.lineTo(x + half * 0.35, y - storey * 0.04)
    g.quadraticCurveTo(x + half * 0.5, y + storey * 0.16, x + eave + storey * 0.08, y - storey * 0.08)
    g.quadraticCurveTo(x, y + storey * 0.26, x - eave - storey * 0.08, y - storey * 0.08)
    g.closePath()
    g.fill()
    g.strokeStyle = rim
    g.lineWidth = 1.2
    g.beginPath()
    g.moveTo(x + half * 0.35, y - storey * 0.04)
    g.quadraticCurveTo(x + half * 0.5, y + storey * 0.16, x + eave + storey * 0.08, y - storey * 0.08)
    g.stroke()
  }
  // The spire: a post with nine rings and a finial.
  const top = base - storey * 5
  g.fillStyle = roofUnder
  g.fillRect(x - 1.5, top - storey * 1.6, 3, storey * 1.6)
  for (let ring = 0; ring < 9; ring++) g.fillRect(x - 3.2 + ring * 0.12, top - storey * (0.22 + ring * 0.14), 6.4 - ring * 0.24, 1.3)
  g.beginPath()
  g.arc(x, top - storey * 1.7, 2.4, 0, Math.PI * 2)
  g.fill()
}

function drawMorningArt(g: G, width: number, height: number, backdrop: boolean) {
  const r = seeded(11)
  const unit = Math.min(height, width * 1.1)
  sky(g, width, height, morningSky)

  const sunX = width * 0.8
  const sunY = height * 0.64
  glow(g, sunX, sunY, Math.max(width, height) * 0.6, [[0, 'rgba(255, 228, 180, .9)'], [0.22, 'rgba(255, 208, 152, .38)'], [1, 'rgba(255, 206, 150, 0)']])
  // Rays fanning out from the sun, very faint.
  g.save()
  g.translate(sunX, sunY)
  for (let i = 0; i < 6; i++) {
    const angle = -Math.PI * (0.34 + i * 0.055) + (r() - 0.5) * 0.04
    const spread = 0.016 + r() * 0.018
    const length = Math.max(width, height) * 0.62
    const ray = g.createLinearGradient(0, 0, Math.cos(angle) * length, Math.sin(angle) * length)
    ray.addColorStop(0, 'rgba(255, 244, 224, .16)')
    ray.addColorStop(1, 'rgba(255, 244, 224, 0)')
    g.fillStyle = ray
    g.beginPath()
    g.moveTo(0, 0)
    g.lineTo(Math.cos(angle - spread) * length, Math.sin(angle - spread) * length)
    g.lineTo(Math.cos(angle + spread) * length, Math.sin(angle + spread) * length)
    g.closePath()
    g.fill()
  }
  g.restore()

  // Heaped clouds, white above, shaded below, the sun catching their lower edge. On the last
  // page they sit to the right and above the text. Behind the pages they stay in the middle:
  // the city there only shows at the edges of the screen and in the gap above a page as it
  // folds, where a cloud would seem to sit on the page or be cut in half beside it.
  const heaps: Array<[number, number, number, number]> = backdrop
    ? [[0.42, 0.44, 40, 0.9], [0.6, 0.38, 46, 1]]
    : [[0.68, 0.36, 48, 1], [0.97, 0.47, 38, 1], [0.6, 0.15, 24, 0.8], [0.46, 0.12, 18, 0.6]]
  const scale = Math.min(1, 0.5 + width / 1800)
  for (const [cx, cy, size, alpha] of heaps) {
    g.globalAlpha = alpha
    cloud(g, width * cx, height * cy, size * scale, cumulus(r), '#fdfbf8', '#ccd3ea', '#ffd7ae', size * scale * 0.42, [2, 2.5], 0.3)
  }
  g.globalAlpha = 1

  g.fillStyle = '#fff6e6'
  g.beginPath()
  g.arc(sunX, sunY, Math.min(width, height) * 0.045, 0, Math.PI * 2)
  g.fill()
  glow(g, sunX, sunY, Math.min(width, height) * 0.09, [[0.45, 'rgba(255, 250, 236, .9)'], [1, 'rgba(255, 250, 236, 0)']])

  fuji(g, r, width, height)

  const mist = (y: number, depth: number, alpha: number) => {
    const band = g.createLinearGradient(0, y - depth, 0, y + depth)
    band.addColorStop(0, 'rgba(255, 250, 244, 0)')
    band.addColorStop(0.5, `rgba(255, 250, 244, ${alpha})`)
    band.addColorStop(1, 'rgba(255, 250, 244, 0)')
    g.fillStyle = band
    g.fillRect(0, y - depth, width, depth * 2)
  }
  mist(height * 0.74, height * 0.08, 0.75)

  const ground = height
  street(g, r, width, ground, unit, { minH: 0.08, maxH: 0.34, minW: 16, maxW: 50, look: { face: '#c3c9dc', side: '#ebe0d8', rim: '#fff2e2', rimWidth: 1, roof: '#bcc2d6', lit: 0, glass: '#dbe3ef', glassSide: '#f6ece2', glint: 0.03, signs: 0, detail: 0.35 } }, sunX, false)
  pagoda(g, width * 0.13, height, unit * 0.42)
  mist(height * 0.86, height * 0.07, 0.6)
  street(g, r, width, ground, unit, { minH: 0.05, maxH: 0.24, minW: 24, maxW: 66, look: { face: '#a6adc5', side: '#e3d0c4', rim: '#fde6cf', rimWidth: 1.5, roof: '#9aa1bb', lit: 0, glass: '#c3cde0', glassSide: '#f4e6da', glint: 0.07, signs: 0, detail: 0.6 } }, sunX, false)
  mist(height * 0.95, height * 0.06, 0.55)
  street(g, r, width, ground, unit, { minH: 0.02, maxH: 0.11, minW: 34, maxW: 90, look: { face: '#878ea9', side: '#cfb9ae', rim: '#f7d8be', rimWidth: 2, outline: '#5c6282', roof: '#7d84a0', lit: 0, glass: '#a6b1c8', glassSide: '#e8d4c6', glint: 0.09, signs: 0, detail: 0.7 } }, sunX, false)
}

/**
 * The city in the anime style: at night behind the pages, at dusk on the last
 * page, and in the morning in both places. backdrop is the city behind the pages.
 */
export function drawCityArt(g: G, width: number, height: number, variant: ArtVariant, backdrop = false) {
  if (variant === 'night') drawNight(g, width, height)
  else if (variant === 'dusk') drawDusk(g, width, height)
  else drawMorningArt(g, width, height, backdrop)
}
