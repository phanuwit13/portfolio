import { useEffect, useRef } from 'react'
import { cruiseSprite } from '../play/birds'
import { drawCityArt, seeded } from './city-art'
import type { ArtVariant } from './city-art'
import { sfx } from '../play/sfx'
import { earn } from '../play/stamps'
import type { CSSProperties } from 'react'

type Variant = ArtVariant

/** Colours for the windows that switch on and off. */
const windowLights = ['#ffd27a', '#ffe9b8', '#7fe9ff', '#ff7ac8', '#b9a8ff']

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

/**
 * The city (drawn in city-art.ts), drawn once into a canvas and redrawn when
 * its size changes. backdrop marks the city behind the pages.
 */
export function City({ variant, className = '', backdrop = false }: { variant: Variant; className?: string; backdrop?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const root = useRef<HTMLDivElement>(null)

  // The birds over the morning city are frames of the same pigeon as the flock
  // on the last page, drawn once when the browser is idle.
  useEffect(() => {
    if (variant !== 'morning') return
    let live = true
    const start = () => cruiseSprite().then(url => { if (live && url) root.current?.style.setProperty('--pigeon', `url("${url}")`) })
    // Safari has no requestIdleCallback.
    const hasIdle = 'requestIdleCallback' in window
    const idle = hasIdle ? window.requestIdleCallback(start, { timeout: 2000 }) : window.setTimeout(start, 300)
    return () => {
      live = false
      if (hasIdle) window.cancelIdleCallback(idle)
      else window.clearTimeout(idle)
    }
  }, [variant])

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
      drawCityArt(g, width, height, variant, backdrop)
    }
    draw()
    const observer = new ResizeObserver(draw)
    observer.observe(element)
    return () => observer.disconnect()
  }, [variant, backdrop])

  return <div ref={root} className={`city city--${variant} ${className}`} aria-hidden="true">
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

/** A utility pole with its crossarms, a transformer and (by day, on the first page) its concrete footing. */
export function Pole({ className = '' }: { className?: string }) {
  return <span className={`pole ${className}`} aria-hidden="true"><i /><b /></span>
}
