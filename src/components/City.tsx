import { useEffect, useRef } from 'react'
import { sfx } from '../play/sfx'
import { earn } from '../play/stamps'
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

type Variant = 'night' | 'dusk' | 'morning'

const skies: Record<Variant, [number, string][]> = {
  morning: [[0, '#9fc3e2'], [0.42, '#d6e4ee'], [0.68, '#f9e5d2'], [0.86, '#ffd9b4'], [1, '#ffcf9f']],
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

/** A five-storey pagoda: a spire over five roofs that narrow as they rise. */
function drawPagoda(g: CanvasRenderingContext2D, x: number, base: number, size: number, color: string) {
  g.fillStyle = color
  const storey = size / 6.2
  for (let level = 0; level < 5; level++) {
    const y = base - storey * (level + 1)
    const half = size * (0.36 - level * 0.045)
    // The body of the storey, then its roof with the eaves turned up at the ends.
    g.fillRect(x - half * 0.55, y, half * 1.1, storey)
    g.beginPath()
    g.moveTo(x - half - storey * 0.3, y - storey * 0.1)
    g.quadraticCurveTo(x, y + storey * 0.35, x + half + storey * 0.3, y - storey * 0.1)
    g.lineTo(x + half * 0.6, y + storey * 0.32)
    g.lineTo(x - half * 0.6, y + storey * 0.32)
    g.closePath()
    g.fill()
  }
  const top = base - storey * 5
  g.fillRect(x - 1.5, top - storey * 1.3, 3, storey * 1.3)
  for (let ring = 0; ring < 4; ring++) g.fillRect(x - 3, top - storey * (0.3 + ring * 0.24), 6, 1.5)
}

/** The city at sunrise: Fuji in the haze, a pagoda among the roofs and mist between them. */
function drawMorning(g: CanvasRenderingContext2D, width: number, height: number) {
  const random = seeded(11)
  const sky = g.createLinearGradient(0, 0, 0, height)
  for (const [stop, color] of skies.morning) sky.addColorStop(stop, color)
  g.fillStyle = sky
  g.fillRect(0, 0, width, height)

  const sunX = width * 0.8
  const sunY = height * 0.64
  const reach = Math.max(width, height) * 0.55
  const glow = g.createRadialGradient(sunX, sunY, 0, sunX, sunY, reach)
  glow.addColorStop(0, 'rgba(255, 226, 176, .85)')
  glow.addColorStop(0.25, 'rgba(255, 206, 150, .35)')
  glow.addColorStop(1, 'rgba(255, 206, 150, 0)')
  g.fillStyle = glow
  g.fillRect(0, 0, width, height)
  g.fillStyle = '#fff4e2'
  g.beginPath()
  g.arc(sunX, sunY, Math.min(width, height) * 0.045, 0, Math.PI * 2)
  g.fill()

  // Mount Fuji, pale with distance, its snow catching the light.
  const fujiX = width * 0.3
  const peak = height * 0.44
  const foot = height * 0.78
  const spread = width * 0.34
  g.fillStyle = '#b9c6db'
  g.beginPath()
  g.moveTo(fujiX - spread, foot)
  g.quadraticCurveTo(fujiX - spread * 0.32, foot - (foot - peak) * 0.62, fujiX - spread * 0.09, peak)
  g.lineTo(fujiX + spread * 0.09, peak)
  g.quadraticCurveTo(fujiX + spread * 0.32, foot - (foot - peak) * 0.62, fujiX + spread, foot)
  g.closePath()
  g.fill()
  g.fillStyle = '#f5f7fb'
  g.beginPath()
  const snow = peak + (foot - peak) * 0.24
  g.moveTo(fujiX - spread * 0.09, peak)
  g.lineTo(fujiX + spread * 0.09, peak)
  g.lineTo(fujiX + spread * 0.2, snow)
  for (let i = 0; i <= 6; i++) {
    const t = i / 6
    g.lineTo(fujiX + spread * (0.2 - t * 0.4), snow + (i % 2 ? 10 : -2) + random() * 6)
  }
  g.closePath()
  g.fill()

  const mist = (y: number, depth: number, alpha: number) => {
    const band = g.createLinearGradient(0, y - depth, 0, y + depth)
    band.addColorStop(0, 'rgba(255, 250, 244, 0)')
    band.addColorStop(0.5, `rgba(255, 250, 244, ${alpha})`)
    band.addColorStop(1, 'rgba(255, 250, 244, 0)')
    g.fillStyle = band
    g.fillRect(0, y - depth, width, depth * 2)
  }
  mist(foot - height * 0.04, height * 0.08, 0.75)

  drawLayer(g, random, width, height, { minHeight: 0.08, maxHeight: 0.34, minWidth: 18, maxWidth: 54, color: '#c6cbdc', lit: 0, glow: 0 })
  drawPagoda(g, width * 0.13, height, height * 0.42, '#a9afc6')
  mist(height * 0.86, height * 0.07, 0.6)
  drawLayer(g, random, width, height, { minHeight: 0.05, maxHeight: 0.24, minWidth: 26, maxWidth: 70, color: '#a2a9c1', lit: 0, glow: 0 })
  mist(height * 0.95, height * 0.06, 0.55)
  drawLayer(g, random, width, height, { minHeight: 0.02, maxHeight: 0.11, minWidth: 34, maxWidth: 90, color: '#878fab', lit: 0, glow: 0 })
}

function drawCity(g: CanvasRenderingContext2D, width: number, height: number, variant: Variant) {
  if (variant === 'morning') return drawMorning(g, width, height)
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

/** Birds crossing the morning sky. */
const birds = [
  { top: '18%', size: 1, duration: '58s', delay: '-12s' },
  { top: '23%', size: 0.8, duration: '64s', delay: '-14s' },
  { top: '14%', size: 0.7, duration: '71s', delay: '-40s' },
]

/** The city, drawn once into a canvas and redrawn when its size changes. */
export function City({ variant, className = '' }: { variant: Variant; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const element = canvas.current
    if (!element) return
    let drawn = ''
    const draw = () => {
      // The layout size, not the size on screen: a canvas on a page that is
      // folded away (the contact city) would otherwise be drawn squashed, and
      // folding never resizes it, so it would stay stretched once the page opens.
      const width = element.clientWidth
      const height = element.clientHeight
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
    {variant === 'morning'
      ? birds.map((bird, i) => <i key={i} className="city-bird" style={{ top: bird.top, '--s': bird.size, '--d': bird.duration, animationDelay: bird.delay } as CSSProperties} />)
      : twinkles.map((light, i) => <i key={i} className="city-window" style={{ left: light.left, bottom: light.bottom, '--c': light.color, '--d': light.duration, animationDelay: light.delay } as CSSProperties} />)}
    {variant === 'dusk' && <i className="city-beacon" />}
  </div>
}

/** The three lines, as quadratic curves across a 1000 by 60 box. */
const wireLines = [{ from: 6, at: 500, bend: 46, to: 4 }, { from: 16, at: 520, bend: 60, to: 14 }, { from: 1, at: 470, bend: 30, to: 24 }]
type WireLine = typeof wireLines[number]
const wirePath = (line: WireLine, offset = 0) => `M0 ${line.from} Q ${line.at} ${+(line.bend + offset).toFixed(2)} 1000 ${line.to}`

/**
 * Overhead power lines, sagging between poles. They draw themselves in, and a
 * pointer crossing one plucks it: the line springs and wobbles back to rest.
 */
export function Wires({ className = '', page }: { className?: string; page?: number }) {
  const svg = useRef<SVGSVGElement>(null)

  useEffect(() => {
    const element = svg.current
    const area = element?.closest('.sheet')
    if (!element || !area || page === undefined || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const paths = [...element.querySelectorAll('path')]
    const lines = wireLines.map(() => ({ offset: 0, speed: 0, twanged: 0 }))
    let last: { x: number; y: number; time: number } | null = null
    let frame = 0
    let previous = 0
    const heightAt = (i: number, x: number) => {
      const t = x / 1000
      return (1 - t) ** 2 * wireLines[i].from + 2 * (1 - t) * t * (wireLines[i].bend + lines[i].offset) + t * t * wireLines[i].to
    }
    const step = (now: number) => {
      const dt = Math.min(0.034, (now - previous) / 1000)
      previous = now
      let moving = false
      lines.forEach((line, i) => {
        line.speed += (-150 * line.offset - 3 * line.speed) * dt
        line.offset += line.speed * dt
        if (Math.abs(line.offset) < 0.05 && Math.abs(line.speed) < 0.5) {
          line.offset = 0
          line.speed = 0
        } else moving = true
        paths[i].setAttribute('d', wirePath(wireLines[i], line.offset))
      })
      frame = moving ? requestAnimationFrame(step) : 0
    }
    const move = (event: globalThis.PointerEvent) => {
      const box = element.getBoundingClientRect()
      if (!box.width || !box.height) return
      const x = ((event.clientX - box.left) / box.width) * 1000
      const y = ((event.clientY - box.top) / box.height) * 60
      const time = event.timeStamp
      if (last && x > 0 && x < 1000) {
        const velocity = (y - last.y) / (Math.max(8, time - last.time) / 1000)
        lines.forEach((line, i) => {
          const height = heightAt(i, x)
          if ((last!.y - height) * (y - height) >= 0) return
          const middle = 4 * (x / 1000) * (1 - x / 1000)
          line.speed += Math.max(-260, Math.min(260, velocity * 0.5)) * (0.4 + middle)
          if (time - line.twanged > 140) {
            line.twanged = time
            sfx.twang(Math.abs(velocity) / 10)
          }
          earn(page)
          if (!frame) {
            previous = performance.now()
            frame = requestAnimationFrame(step)
          }
        })
      }
      last = { x, y, time }
    }
    const leave = () => { last = null }
    area.addEventListener('pointermove', move as EventListener)
    area.addEventListener('pointerleave', leave)
    return () => {
      area.removeEventListener('pointermove', move as EventListener)
      area.removeEventListener('pointerleave', leave)
      cancelAnimationFrame(frame)
    }
  }, [page])

  return <svg ref={svg} className={`wires ${className}`} viewBox="0 0 1000 60" preserveAspectRatio="none" aria-hidden="true">
    {wireLines.map((line, i) => <path key={i} pathLength={1} d={wirePath(line)} />)}
  </svg>
}

/** A utility pole with its crossarms and a transformer. */
export function Pole({ className = '' }: { className?: string }) {
  return <span className={`pole ${className}`} aria-hidden="true"><i /></span>
}
