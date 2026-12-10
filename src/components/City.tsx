import { useEffect, useRef } from 'react'
import type { CSSProperties } from 'react'

/** A small seeded random generator, so the city looks the same on every visit. */
function seeded(seed: number) {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

type Variant = 'night' | 'dusk'

const skies: Record<Variant, [number, string][]> = {
  night: [[0, '#06051a'], [0.5, '#110e36'], [0.8, '#241a58'], [1, '#3e2470']],
  dusk: [[0, '#0e0b2e'], [0.36, '#1f1756'], [0.56, '#4c2a80'], [0.7, '#a8407f'], [0.8, '#f26a78'], [0.9, '#ffa274'], [1, '#ffc285']],
}
const windowLights = ['#ffd27a', '#ffe9b8', '#7fe9ff', '#ff7ac8', '#b9a8ff']

interface Layer { minHeight: number; maxHeight: number; minWidth: number; maxWidth: number; color: string; lit: number; glow: number }

function drawLayer(g: CanvasRenderingContext2D, random: () => number, width: number, height: number, layer: Layer) {
  let x = -random() * layer.maxWidth
  while (x < width) {
    const w = layer.minWidth + random() * (layer.maxWidth - layer.minWidth)
    const h = (layer.minHeight + random() ** 1.5 * (layer.maxHeight - layer.minHeight)) * height
    const top = Math.round(height - h)
    g.fillStyle = layer.color
    g.fillRect(Math.round(x), top, Math.ceil(w), Math.ceil(h))
    // Roof furniture: an antenna, a water tank, now and then a red light.
    if (random() < 0.3) g.fillRect(Math.round(x + w * 0.3), top - 14, 2, 14)
    if (random() < 0.2) g.fillRect(Math.round(x + w * 0.55), top - 6, 10, 6)
    if (random() < 0.16) {
      g.fillStyle = '#ff4d5e'
      g.fillRect(Math.round(x + w * 0.5), top - 3, 3, 3)
    }
    // Lit windows.
    const columns = Math.floor((w - 6) / 6)
    const rows = Math.floor((h - 10) / 8)
    const left = x + (w - columns * 6) / 2 + 1
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        if (random() > layer.lit) continue
        g.globalAlpha = layer.glow * (0.45 + random() * 0.55)
        g.fillStyle = windowLights[Math.floor(random() ** 1.8 * windowLights.length)]
        g.fillRect(Math.round(left + column * 6), Math.round(top + 7 + row * 8), 3, 4)
      }
    }
    g.globalAlpha = 1
    x += w + (random() < 0.25 ? random() * 12 : 0)
  }
}

/** A broadcast tower: a tapering lattice with two observation decks. */
function drawTower(g: CanvasRenderingContext2D, width: number, height: number) {
  const x = width * 0.72
  const tip = height * 0.12
  const base = height
  const top = height * 0.2
  const half = (y: number) => 3 + ((y - top) / (base - top)) * 20
  g.fillStyle = '#120d2e'
  g.beginPath()
  g.moveTo(x - 3, top)
  g.lineTo(x + 3, top)
  g.lineTo(x + half(base), base)
  g.lineTo(x - half(base), base)
  g.closePath()
  g.fill()
  // Lattice.
  g.strokeStyle = 'rgba(126, 104, 220, .45)'
  g.lineWidth = 1
  g.beginPath()
  for (let y = top + 10; y < base; y += 16) {
    g.moveTo(x - half(y), y)
    g.lineTo(x + half(y + 16), y + 16)
    g.moveTo(x + half(y), y)
    g.lineTo(x - half(y + 16), y + 16)
  }
  g.stroke()
  // Decks, lit along their windows.
  for (const [at, size] of [[0.36, 15], [0.5, 22]] as const) {
    const y = height * at
    g.fillStyle = '#18113a'
    g.fillRect(x - size, y, size * 2, 9)
    g.fillStyle = 'rgba(127, 233, 255, .85)'
    g.fillRect(x - size + 2, y + 3, size * 2 - 4, 2)
  }
  // Antenna.
  g.fillStyle = '#120d2e'
  g.fillRect(x - 1, tip, 2, top - tip)
}

function drawCity(g: CanvasRenderingContext2D, width: number, height: number, variant: Variant) {
  const random = seeded(variant === 'night' ? 7 : 23)
  const sky = g.createLinearGradient(0, 0, 0, height)
  for (const [stop, color] of skies[variant]) sky.addColorStop(stop, color)
  g.fillStyle = sky
  g.fillRect(0, 0, width, height)

  const stars = Math.round((width * height) / 4200)
  g.fillStyle = '#ffffff'
  for (let i = 0; i < stars; i++) {
    const y = random() ** 1.5 * height * 0.62
    g.globalAlpha = (0.2 + random() * 0.65) * (1 - y / (height * 0.7))
    const size = random() < 0.92 ? 1 : 2
    g.fillRect(Math.round(random() * width), Math.round(y), size, size)
  }
  g.globalAlpha = 1

  // The glow of the streets on the haze.
  const haze = g.createRadialGradient(width / 2, height * 1.05, 0, width / 2, height * 1.05, width * 0.75)
  haze.addColorStop(0, variant === 'dusk' ? 'rgba(255, 150, 120, .38)' : 'rgba(255, 79, 168, .26)')
  haze.addColorStop(1, 'rgba(255, 79, 168, 0)')
  g.fillStyle = haze
  g.fillRect(0, 0, width, height)

  drawLayer(g, random, width, height, { minHeight: 0.1, maxHeight: variant === 'dusk' ? 0.36 : 0.42, minWidth: 18, maxWidth: 54, color: variant === 'dusk' ? '#2a1b55' : '#191447', lit: 0.12, glow: 0.55 })
  if (variant === 'dusk') drawTower(g, width, height)
  drawLayer(g, random, width, height, { minHeight: 0.06, maxHeight: variant === 'dusk' ? 0.28 : 0.3, minWidth: 26, maxWidth: 70, color: '#120e33', lit: 0.3, glow: 0.85 })
  drawLayer(g, random, width, height, { minHeight: 0.03, maxHeight: 0.14, minWidth: 34, maxWidth: 90, color: '#0a0822', lit: 0.4, glow: 1 })
}

/** Windows that switch on and off across the city. */
const twinkles = (() => {
  const random = seeded(41)
  return Array.from({ length: 14 }, () => ({
    left: `${(random() * 100).toFixed(2)}%`,
    bottom: `${(2 + random() * 22).toFixed(2)}%`,
    color: windowLights[Math.floor(random() * windowLights.length)],
    duration: `${(4 + random() * 7).toFixed(2)}s`,
    delay: `${(-random() * 8).toFixed(2)}s`,
  }))
})()

/** The city at night, drawn once into a canvas and redrawn when its size changes. */
export function City({ variant, className = '' }: { variant: Variant; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const element = canvas.current
    if (!element) return
    let drawn = ''
    const draw = () => {
      const { width, height } = element.getBoundingClientRect()
      if (!width || !height) return
      const ratio = Math.min(devicePixelRatio || 1, 2)
      const key = `${Math.round(width)}x${Math.round(height)}@${ratio}`
      if (key === drawn) return
      drawn = key
      element.width = Math.round(width * ratio)
      element.height = Math.round(height * ratio)
      const g = element.getContext('2d')
      if (!g) return
      g.setTransform(ratio, 0, 0, ratio, 0, 0)
      drawCity(g, width, height, variant)
    }
    draw()
    const observer = new ResizeObserver(draw)
    observer.observe(element)
    return () => observer.disconnect()
  }, [variant])

  return <div className={`city city--${variant} ${className}`} aria-hidden="true">
    <canvas ref={canvas} />
    {twinkles.map((light, i) => <i key={i} className="city-window" style={{ left: light.left, bottom: light.bottom, '--c': light.color, '--d': light.duration, animationDelay: light.delay } as CSSProperties} />)}
    {variant === 'dusk' && <i className="city-beacon" />}
  </div>
}

/** Overhead power lines, sagging between poles. They draw themselves in. */
export function Wires({ className = '' }: { className?: string }) {
  return <svg className={`wires ${className}`} viewBox="0 0 1000 60" preserveAspectRatio="none" aria-hidden="true">
    <path pathLength={1} d="M0 6 Q 500 46 1000 4" />
    <path pathLength={1} d="M0 16 Q 520 60 1000 14" />
    <path pathLength={1} d="M0 1 Q 470 30 1000 24" />
  </svg>
}

/** A utility pole with its crossarms and a transformer. */
export function Pole({ className = '' }: { className?: string }) {
  return <span className={`pole ${className}`} aria-hidden="true"><i /></span>
}

/** Signs hanging from the corner of a building: a neon tube, two lightboxes and a lantern. */
export function SignCluster({ className = '' }: { className?: string }) {
  return <div className={`signs ${className}`} aria-hidden="true">
    <span className="signs-wall" />
    <span className="sign sign--tube" data-reveal style={{ '--i': 2 } as CSSProperties}><span lang="ja">パヌウィット</span></span>
    <span className="sign sign--box" data-reveal style={{ '--i': 3 } as CSSProperties}><span lang="ja">エンジニアリング</span><small>Engineering</small></span>
    <span className="sign sign--amber" data-reveal style={{ '--i': 4 } as CSSProperties}><span lang="ja">マネージャー</span></span>
    <span className="lantern" data-reveal style={{ '--i': 5 } as CSSProperties}><span lang="ja">夜</span></span>
  </div>
}

const drinks = [
  ['#3aa8ff', '#ff5d8f', '#ffd15c', '#7cf0b0', '#ffffff'],
  ['#ff8a4c', '#3a5bff', '#e8f3ff', '#ff4d5e', '#5fe0d0'],
  ['#c8955a', '#7a4a2a', '#ff7a3c', '#e2463a', '#f3d9a8'],
]

/** A vending machine glowing on the street corner: cold drinks on the left, warm on the right. */
export function VendingMachine({ className = '' }: { className?: string }) {
  return <div className={`vending ${className}`} aria-hidden="true" data-reveal>
    <div className="vending-window">
      {drinks.map((row, r) => <div className="vending-shelf" key={r}>
        <div className="vending-row">{row.map((color, i) => <i key={i} style={{ '--c': color } as CSSProperties} />)}</div>
        <div className="vending-buttons">{row.map((_, i) => <b key={i} className={r === 2 || i > 2 ? 'hot' : 'cold'} />)}</div>
      </div>)}
      <p className="vending-tags"><span className="cold" lang="ja">つめた〜い</span><span className="hot" lang="ja">あったか〜い</span></p>
    </div>
    <div className="vending-panel"><span className="vending-coin" /><span className="vending-led">¥130</span></div>
    <div className="vending-tray" />
  </div>
}
