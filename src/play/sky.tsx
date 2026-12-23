import { useEffect, useRef, useState } from 'react'
import { drawBirds, stepBirds, takeOff } from './birds'
import type { Bird } from './birds'
import type { CSSProperties } from 'react'
import { sfx } from './sfx'
import { earn, STAMPS_COMPLETE, ToyRing } from './stamps'
import { isMorning, pick, prefersReduced } from './util'

/*
 * The last page's sky. At night a tap sends up a firework (hanabi) to burst
 * where it landed; by day it puts up a flock of pigeons (see birds.ts). Collecting every stamp
 * sets off a whole show. Taps on links and buttons are left alone.
 */

interface Spark { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; size: number; drag: number; fall: number; glitter: boolean }
interface Rocket { x: number; y: number; fromY: number; toX: number; toY: number; age: number; time: number; color: string }

const colors = ['#ff4fa8', '#45e3ff', '#ffbe4a', '#a98cff', '#ff7a5c', '#fff3c4', '#7cf0b0']
const kinds = ['peony', 'peony', 'ring', 'willow', 'kiku', 'heart'] as const
type Kind = typeof kinds[number]

function burst(sparks: Spark[], x: number, y: number, kind: Kind, small: boolean) {
  const main = pick(colors)
  const second = pick(colors)
  const add = (angle: number, speed: number, color: string, life: number, extra: Partial<Spark> = {}) => sparks.push({
    x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life, max: life, color, size: 2.2, drag: 0.985, fall: 70, glitter: false, ...extra,
  })
  const count = small ? 26 : 1
  if (small) {
    for (let i = 0; i < count; i++) add((i / count) * Math.PI * 2, 120, main, 0.8)
    return
  }
  switch (kind) {
    case 'ring':
      for (let i = 0; i < 48; i++) add((i / 48) * Math.PI * 2, 190, main, 1.5)
      for (let i = 0; i < 24; i++) add((i / 24) * Math.PI * 2 + 0.13, 95, second, 1.3)
      break
    case 'willow':
      for (let i = 0; i < 70; i++) add(Math.random() * Math.PI * 2, 50 + Math.random() * 110, '#ffcf7a', 2.4 + Math.random() * 0.6, { drag: 0.975, fall: 38, size: 1.6, glitter: true })
      break
    case 'kiku':
      for (let i = 0; i < 90; i++) add(Math.random() * Math.PI * 2, 140 + Math.random() * 70, i % 3 ? main : '#ffffff', 1.6 + Math.random() * 0.3, { glitter: true, size: 1.8 })
      break
    case 'heart':
      for (let i = 0; i < 64; i++) {
        const t = (i / 64) * Math.PI * 2
        const hx = 16 * Math.sin(t) ** 3
        const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))
        sparks.push({ x, y, vx: hx * 10, vy: hy * 10, life: 1.5, max: 1.5, color: '#ff4fa8', size: 2.3, drag: 0.982, fall: 30, glitter: false })
      }
      break
    default:
      for (let i = 0; i < 80; i++) add(Math.random() * Math.PI * 2, 70 + Math.random() * 150, i % 4 ? main : second, 1.3 + Math.random() * 0.5)
  }
}

export function Sky() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const birdCanvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const element = canvas.current
    const sheet = element?.closest<HTMLElement>('.sheet')
    const g = element?.getContext('2d')
    if (!element || !sheet || !g) return
    const sparks: Spark[] = []
    const rockets: Rocket[] = []
    let frame = 0
    let previous = 0
    let width = 0
    let height = 0

    const size = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      width = element.clientWidth
      height = element.clientHeight
      element.width = Math.round(width * ratio)
      element.height = Math.round(height * ratio)
      g.setTransform(ratio, 0, 0, ratio, 0, 0)
    }
    size()
    const observer = new ResizeObserver(size)
    observer.observe(element)

    const step = (now: number) => {
      const dt = Math.min(0.034, (now - previous) / 1000)
      previous = now
      // Fade what was drawn before, so sparks leave short trails.
      g.globalCompositeOperation = 'destination-out'
      g.fillStyle = 'rgba(0, 0, 0, .24)'
      g.fillRect(0, 0, width, height)
      g.globalCompositeOperation = 'lighter'

      for (let i = rockets.length - 1; i >= 0; i--) {
        const rocket = rockets[i]
        rocket.age += dt
        const t = Math.min(1, rocket.age / rocket.time)
        const eased = 1 - (1 - t) ** 2.4
        rocket.y = rocket.fromY + (rocket.toY - rocket.fromY) * eased
        rocket.x += (rocket.toX - rocket.x) * 0.08
        g.fillStyle = '#ffe9c4'
        g.beginPath()
        g.arc(rocket.x, rocket.y, 1.8, 0, Math.PI * 2)
        g.fill()
        if (Math.random() < 0.8) sparks.push({ x: rocket.x, y: rocket.y + 3, vx: (Math.random() - 0.5) * 20, vy: 30 + Math.random() * 30, life: 0.35, max: 0.35, color: '#ffc27a', size: 1.2, drag: 0.95, fall: 40, glitter: false })
        if (t >= 1) {
          rockets.splice(i, 1)
          burst(sparks, rocket.toX, rocket.toY, pick(kinds), false)
          sfx.boom()
        }
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const spark = sparks[i]
        spark.life -= dt
        if (spark.life <= 0) {
          sparks.splice(i, 1)
          continue
        }
        const drag = spark.drag ** (dt * 60)
        spark.vx *= drag
        spark.vy = spark.vy * drag + spark.fall * dt
        spark.x += spark.vx * dt
        spark.y += spark.vy * dt
        const left = spark.life / spark.max
        const alpha = spark.glitter && Math.random() < 0.3 ? 0.2 : Math.min(1, left * 1.6)
        g.globalAlpha = alpha
        g.fillStyle = spark.color
        g.beginPath()
        g.arc(spark.x, spark.y, spark.size * (0.5 + left * 0.5), 0, Math.PI * 2)
        g.fill()
      }
      g.globalAlpha = 1

      if (sparks.length || rockets.length) frame = requestAnimationFrame(step)
      else {
        frame = 0
        g.clearRect(0, 0, width, height)
      }
    }
    const run = () => {
      if (frame) return
      previous = performance.now()
      frame = requestAnimationFrame(step)
    }

    const launch = (x: number, y: number) => {
      const toY = Math.max(60, Math.min(y, height - 160))
      if (prefersReduced()) {
        burst(sparks, x, toY, 'peony', true)
      } else {
        rockets.push({ x: x + (Math.random() - 0.5) * 80, y: height, fromY: height, toX: x, toY, age: 0, time: 0.55 + (height - toY) / 1400, color: '#fff' })
        sfx.launch()
      }
      run()
    }
    // By day the birds have a canvas of their own, sized when a flock goes up.
    const sky = birdCanvas.current
    const b = sky?.getContext('2d')
    const flock: Bird[] = []
    let birdFrame = 0
    let birdTime = 0
    let skyWidth = 0
    let skyHeight = 0
    const fly = (now: number) => {
      const dt = Math.min(0.05, (now - birdTime) / 1000 || 0)
      birdTime = now
      stepBirds(flock, dt, skyWidth, skyHeight)
      if (b) drawBirds(b, flock, skyWidth, skyHeight)
      birdFrame = flock.length ? requestAnimationFrame(fly) : 0
    }
    const birds = (x: number, y: number) => {
      sfx.flutter()
      if (prefersReduced() || !sky || !b) return
      if (sky.clientWidth !== skyWidth || sky.clientHeight !== skyHeight) {
        const ratio = Math.min(window.devicePixelRatio || 1, 2)
        skyWidth = sky.clientWidth
        skyHeight = sky.clientHeight
        sky.width = Math.round(skyWidth * ratio)
        sky.height = Math.round(skyHeight * ratio)
        b.setTransform(ratio, 0, 0, ratio, 0, 0)
      }
      takeOff(flock, x, y, skyWidth)
      if (!birdFrame) { birdTime = performance.now(); birdFrame = requestAnimationFrame(fly) }
    }

    const tap = (event: PointerEvent) => {
      if (event.button !== 0 || (event.target as Element).closest('a, button, input, textarea, .email-row, .credits')) return
      // Measured on the page, not the canvas: by day the canvas is hidden and has no size.
      const box = sheet.getBoundingClientRect()
      if (!box.width) return
      const x = ((event.clientX - box.left) / box.width) * sheet.clientWidth
      const y = ((event.clientY - box.top) / box.height) * sheet.clientHeight
      if (isMorning()) birds(x, y)
      else launch(x, y)
      earn(6)
    }
    const show = () => {
      const box = sheet.getBoundingClientRect()
      if (box.top > innerHeight / 2 || box.bottom < innerHeight / 2) return
      for (let i = 0; i < 7; i++) window.setTimeout(() => {
        const x = sheet.clientWidth * (0.15 + Math.random() * 0.7)
        const y = sheet.clientHeight * (0.12 + Math.random() * 0.35)
        if (isMorning()) birds(x, y)
        else launch(x, y)
      }, i * 380)
    }

    sheet.addEventListener('pointerdown', tap)
    window.addEventListener(STAMPS_COMPLETE, show)
    return () => {
      sheet.removeEventListener('pointerdown', tap)
      window.removeEventListener(STAMPS_COMPLETE, show)
      observer.disconnect()
      cancelAnimationFrame(frame)
      cancelAnimationFrame(birdFrame)
    }
  }, [])

  return <>
    <canvas ref={canvas} className="sky-toy night-only" aria-hidden="true" />
    <canvas ref={birdCanvas} className="sky-birds morning-only" aria-hidden="true" />
  </>
}

/** The shop sign in the window: OPEN on one side and CLOSED on the other, each with its katakana spelling. */
export function OpenSign({ style }: { style?: CSSProperties }) {
  const [closed, setClosed] = useState(false)
  const flip = () => {
    setClosed(value => !value)
    if (isMorning()) sfx.knock()
    else sfx.buzz()
    earn(6)
  }
  return <button type="button" className="open-sign" data-reveal style={style} onClick={flip} aria-pressed={closed} aria-label="Flip the shop sign between open and closed">
    <span className="sign-face sign-face--open" aria-hidden="true"><span className="lettering">OPEN</span><b lang="ja">オープン</b></span>
    <span className="sign-face sign-face--closed" aria-hidden="true"><span className="lettering">CLOSED</span><b lang="ja">クローズド</b></span>
    <ToyRing page={6} />
  </button>
}
