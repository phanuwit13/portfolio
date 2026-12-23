import { useCallback, useEffect, useRef, useState } from 'react'
import type { CSSProperties, MouseEvent, PointerEvent } from 'react'
import { sfx } from './sfx'
import { earn, ToyRing } from './stamps'
import { flicker, fromKeyboard, prefersReduced } from './util'
import { ShrineGrounds } from './shrine-art'

/*
 * The first page's toys. At night the red lantern swings when it is tapped and
 * the neon signs stutter; by day the stone lantern can be lit and the nobori
 * flap. The overhead wires twang on every page they cross (see Wires).
 */

/**
 * A pendulum: each push adds speed, and the swing dies away on its own. The
 * angle is written to the CSS rotate property, which adds to the element's own
 * CSS transform animation (the lantern's idle sway) instead of replacing it.
 */
export function useSwing<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const motion = useRef({ angle: 0, speed: 0, frame: 0, last: 0 })

  useEffect(() => () => cancelAnimationFrame(motion.current.frame), [])

  const push = useCallback((direction: number) => {
    const element = ref.current
    if (!element || prefersReduced()) return
    const state = motion.current
    state.speed = Math.max(-260, Math.min(260, state.speed + direction * 120))
    if (state.frame) return
    state.last = performance.now()
    const step = (now: number) => {
      const dt = Math.min(0.034, (now - state.last) / 1000)
      state.last = now
      state.speed += (-36 * state.angle - 1.1 * state.speed) * dt
      state.angle = Math.max(-48, Math.min(48, state.angle + state.speed * dt))
      if (Math.abs(state.angle) < 0.05 && Math.abs(state.speed) < 0.3) {
        state.angle = 0
        state.speed = 0
        state.frame = 0
        element.style.rotate = ''
        return
      }
      element.style.rotate = `${state.angle.toFixed(2)}deg`
      state.frame = requestAnimationFrame(step)
    }
    state.frame = requestAnimationFrame(step)
  }, [])

  return { ref, push }
}

/** Which way a tap pushes: away from the side it lands on, or either way from the keyboard. */
function pushFrom(event: MouseEvent<HTMLElement>) {
  if (fromKeyboard(event)) return Math.random() < 0.5 ? -1 : 1
  const box = event.currentTarget.getBoundingClientRect()
  return event.clientX < box.left + box.width / 2 ? -1 : 1
}

/** One floor of the building the signs hang from: a window, its sill, and on some floors an air conditioner. */
function Floor({ y, kind }: { y: number; kind: number }) {
  const pane = ['warm', 'dark', 'cool', 'dark'][kind]
  return <g>
    <rect className="sw-slab" x="0" y={y + 43} width="78" height="3" />
    <rect className="sw-slab-lit" x="0" y={y + 42.4} width="78" height=".8" />
    <rect className={`sw-pane sw-pane--${pane}`} x="8" y={y + 9} width="30" height="24" />
    {kind === 0 && <path className="sw-curtain" d={`M8 ${y + 9}h11c-2 8-1 16 2 24H8Z`} />}
    {kind === 0 && <path className="sw-curtain-fold" d={`M12 ${y + 10}v22M16 ${y + 10}c-1 8 0 15 2 22`} />}
    {kind === 1 && <path className="sw-glint" d={`M27 ${y + 9}h6l-12 24h-6Z`} />}
    {kind === 2 && <path className="sw-blinds" d={`M8 ${y + 13}h30M8 ${y + 17}h30M8 ${y + 21}h30M8 ${y + 25}h30M8 ${y + 29}h30`} />}
    {kind === 3 && <rect className="sw-pane sw-pane--frost" x="46" y={y + 10} width="12" height="10" />}
    {kind === 3 && <rect className="sw-frame" x="46" y={y + 10} width="12" height="10" />}
    <path className="sw-mullion" d={`M23 ${y + 9}v24`} />
    <rect className="sw-frame" x="8" y={y + 9} width="30" height="24" />
    <rect className="sw-sill" x="6" y={y + 33} width="34" height="2.6" />
    {(kind === 0 || kind === 2) && <g>
      <path className="sw-ac-legs" d={`M46 ${y + 32}l3 6M62 ${y + 32}l-3 6`} />
      <rect className="sw-ac" x="44" y={y + 18} width="21" height="14" rx="1" />
      <rect className="sw-ac-side" x="59" y={y + 18} width="6" height="14" />
      <circle className="sw-fan" cx="51.5" cy={y + 25} r="4.4" />
      <path className="sw-grille" d={`M47.4 ${y + 25}h8.2M51.5 ${y + 20.9}v8.2M60.5 ${y + 21}v8M62.5 ${y + 21}v8`} />
      <path className="sw-ac-rim" d={`M44.6 ${y + 19}v12`} />
      <rect className="sw-ac-ink" x="44" y={y + 18} width="21" height="14" rx="1" />
    </g>}
  </g>
}

/** The side of the building the signs hang from, its floors repeating up out of sight. */
function BuildingWall() {
  return <span className="signs-wall" aria-hidden="true">
    <svg width="100%" height="100%">
      <defs>
        <pattern id="sw-floors" width="78" height="184" patternUnits="userSpaceOnUse">{[0, 1, 2, 3].map(kind => <Floor key={kind} y={kind * 46} kind={kind} />)}</pattern>
        <pattern id="sw-joints" width="78" height="92" patternUnits="userSpaceOnUse"><rect className="sw-joint" x="66.5" y="60" width="8" height="3.4" rx=".8" /></pattern>
        <radialGradient id="sw-spill" cx="0" cy=".28" r=".55"><stop offset="0" stopColor="#ff6fb5" stopOpacity=".4" /><stop offset="1" stopColor="#ff6fb5" stopOpacity="0" /></radialGradient>
      </defs>
      <rect className="sw-base" width="100%" height="100%" />
      <rect width="100%" height="100%" fill="url(#sw-floors)" />
      <rect className="sw-pipe" x="67.5" y="0" width="6" height="100%" />
      <rect className="sw-pipe-lit" x="68.6" y="0" width="1.2" height="100%" />
      <rect width="100%" height="100%" fill="url(#sw-joints)" />
      <rect width="100%" height="100%" fill="url(#sw-spill)" />
      <rect className="sw-rim" x="0" y="0" width="1.8" height="100%" />
    </svg>
  </span>
}

/** A red paper lantern: ribbed, lacquered rims, lit from inside, inked like the rest of the street. */
function LanternArt() {
  const ribs = Array.from({ length: 11 }, (_, i) => {
    const y = 13 + i * 6.2
    const half = 30 * Math.sqrt(Math.max(0, 1 - ((y - 44) / 40.5) ** 2))
    return `M${(31 - half).toFixed(1)} ${y.toFixed(1)}Q31 ${(y + 2.4).toFixed(1)} ${(31 + half).toFixed(1)} ${y.toFixed(1)}`
  }).join('')
  return <svg viewBox="0 0 62 88" aria-hidden="true">
    <defs>
      <radialGradient id="ln-core" cx=".46" cy=".46" r=".55"><stop offset="0" stopColor="#ffe0a6" /><stop offset=".38" stopColor="#ff8a5c" stopOpacity=".85" /><stop offset="1" stopColor="#ff8a5c" stopOpacity="0" /></radialGradient>
    </defs>
    <path className="ln-hook" d="M31 0v-6" />
    <path className="ln-body" d="M18 6C4 13 1 28 1 44s3 31 17 38h26c14-7 17-22 17-38S58 13 44 6Z" />
    <path className="ln-core" d="M18 6C4 13 1 28 1 44s3 31 17 38h26c14-7 17-22 17-38S58 13 44 6Z" />
    <path className="ln-shade" d="M44 6c14 7 17 22 17 38s-3 31-17 38c7-9 10-22 10-38S51 15 44 6Z" />
    <path className="ln-shine" d="M15 11C7 20 5 32 5.6 44 6.4 33 9 21 17.4 12Z" />
    <path className="ln-ribs" d={ribs} />
    <text className="ln-word" x="31" y="51.5">PM</text>
    <path className="ln-ink" d="M18 6C4 13 1 28 1 44s3 31 17 38h26c14-7 17-22 17-38S58 13 44 6Z" />
    <rect className="ln-rim" x="15" y="0" width="32" height="7" rx="1.6" />
    <rect className="ln-rim" x="15" y="81" width="32" height="7" rx="1.6" />
    <path className="ln-rim-shine" d="M18 2.2h10M18 83.2h8" />
  </svg>
}

/** Signs hanging from the corner of a building: a neon tube, two lightboxes and a lantern. */
export function SignCluster({ className = '' }: { className?: string }) {
  const root = useRef<HTMLDivElement>(null)
  const lantern = useSwing<HTMLButtonElement>()

  const tapSign = (event: PointerEvent<HTMLElement>) => {
    flicker(event.currentTarget)
    sfx.buzz()
    earn(0)
  }
  const tapLantern = (event: MouseEvent<HTMLButtonElement>) => {
    lantern.push(pushFrom(event))
    root.current?.querySelectorAll('.sign').forEach((sign, i) => flicker(sign, 160 + i * 110))
    sfx.knock()
    earn(0)
  }

  return <div ref={root} className={`signs ${className}`}>
    <BuildingWall />
    {/* Farthest from the wall first, so each sign's arms pass behind the signs nearer the wall. */}
    <span className="sign sign--amber" aria-hidden="true" data-reveal style={{ '--i': 4 } as CSSProperties} onPointerDown={tapSign}><span className="sign-depth" /><span lang="ja">マネージャー</span><small>Manager</small></span>
    <span className="sign sign--box" aria-hidden="true" data-reveal style={{ '--i': 3 } as CSSProperties} onPointerDown={tapSign}><span className="sign-depth" /><span lang="ja">エンジニアリング</span><small>Engineering</small></span>
    <span className="sign sign--tube" aria-hidden="true" data-reveal style={{ '--i': 2 } as CSSProperties} onPointerDown={tapSign}><span className="sign-board"><i /></span><span lang="ja">パヌウィット</span></span>
    <button type="button" ref={lantern.ref} className="lantern" data-reveal style={{ '--i': 5 } as CSSProperties} onClick={tapLantern} aria-label="Swing the red lantern">
      <LanternArt />
      <ToyRing page={0} />
    </button>
  </div>
}

/**
 * The morning counterpart of the signs: a torii at the street end of a shrine's
 * approach (its grounds are in shrine-art.tsx), three nobori banners stirring
 * in the breeze and a stone lantern to light.
 */
export function Shrine({ className = '' }: { className?: string }) {
  const [lit, setLit] = useState(false)

  const flap = (event: PointerEvent<HTMLElement>) => {
    if (!prefersReduced()) {
      event.currentTarget.animate(
        [{ transform: 'skewY(0deg)' }, { transform: 'skewY(-7deg)' }, { transform: 'skewY(4.5deg)' }, { transform: 'skewY(-2deg)' }, { transform: 'skewY(.8deg)' }, { transform: 'skewY(0deg)' }],
        { duration: 1300, easing: 'ease-out' },
      )
    }
    sfx.flutter()
    earn(0)
  }
  const light = () => {
    setLit(on => !on)
    sfx.knock()
    earn(0)
  }

  return <div className={`shrine ${className}`}>
    <ShrineGrounds />
    <svg className="torii" viewBox="0 0 320 300" aria-hidden="true" data-reveal style={{ '--i': 1 } as CSSProperties}>
      {/* Lit from the left by the low sun: a hard shadow down each post's right side, a warm edge on its left. */}
      <path className="torii-red" d="M66 56 L84 56 L80 300 L58 300 Z M236 56 L254 56 L262 300 L240 300 Z" />
      <path className="torii-shade" d="M77 56 L84 56 L80 300 L71.6 300 Z M247.4 56 L254 56 L262 300 L254.6 300 Z" />
      <path className="torii-sun" d="M65.6 60 58.8 296M235.8 60 240.4 296" />
      <path className="torii-ink" d="M66 56 L84 56 L80 300 L58 300 Z M236 56 L254 56 L262 300 L240 300 Z" />
      <path className="torii-rope" d="M84 122 Q160 146 236 122" />
      <path className="torii-rope-twist" d="M84 122 Q160 146 236 122" />
      <path className="torii-shide" d="M114 131l-4 6 6 1-5 7 6 1-4 7M160 134l-4 6 6 1-5 7 6 1-4 7M206 131l-4 6 6 1-5 7 6 1-4 7" />
      <rect className="torii-red" x="24" y="100" width="272" height="16" rx="2" />
      <rect className="torii-shade" x="24" y="110" width="272" height="6" />
      <path className="torii-sun" d="M27 101.4h266" />
      <rect className="torii-ink" x="24" y="100" width="272" height="16" rx="2" />
      <rect className="torii-red" x="152" y="62" width="16" height="38" />
      <rect className="torii-shade" x="162" y="62" width="6" height="38" />
      <rect className="torii-ink" x="152" y="62" width="16" height="38" />
      <path className="torii-red" d="M16 36 Q160 58 304 36 L300 50 Q160 70 20 50 Z" />
      <path className="torii-shade" d="M18 44 Q160 65 302 44 L300 50 Q160 70 20 50 Z" />
      <path className="torii-ink" d="M16 36 Q160 58 304 36 L300 50 Q160 70 20 50 Z" />
      <path className="torii-black" d="M0 14 Q160 42 320 14 L313 33 Q160 56 7 33 Z" />
      <path className="torii-black-lit" d="M2 16.6 Q160 44.4 318 16.6" />
      <path className="torii-ink" d="M0 14 Q160 42 320 14 L313 33 Q160 56 7 33 Z" />
      <rect className="torii-black" x="141" y="60" width="38" height="34" rx="2" />
      <rect className="torii-gold" x="145" y="64" width="30" height="26" rx="1" />
      <text className="torii-plaque" x="160" y="84" textAnchor="middle">AM</text>
      <path className="torii-black" d="M54 286 L84 286 L86 300 L52 300 Z M236 286 L266 286 L268 300 L234 300 Z" />
      <path className="torii-ink" d="M54 286 L84 286 L86 300 L52 300 Z M236 286 L266 286 L268 300 L234 300 Z" />
    </svg>
    <span className="nobori nobori--white" aria-hidden="true" data-reveal style={{ '--i': 2 } as CSSProperties} onPointerDown={flap}><span lang="ja">パヌウィット</span></span>
    <span className="nobori nobori--indigo" aria-hidden="true" data-reveal style={{ '--i': 3 } as CSSProperties} onPointerDown={flap}><span lang="ja">エンジニアリング</span><small>Engineering</small></span>
    <span className="nobori nobori--red" aria-hidden="true" data-reveal style={{ '--i': 4 } as CSSProperties} onPointerDown={flap}><span lang="ja">マネージャー</span><small>Manager</small></span>
    {/* Each banner's bamboo pole, planted in a stone on the ground; the cloth flaps, the pole stands. */}
    <i className="nobori-pole nobori-pole--white" aria-hidden="true" />
    <i className="nobori-pole nobori-pole--indigo" aria-hidden="true" />
    <i className="nobori-pole nobori-pole--red" aria-hidden="true" />
    <button type="button" className="toro" data-reveal style={{ '--i': 5 } as CSSProperties} onClick={light} aria-pressed={lit} aria-label="Light the stone lantern">
      <svg viewBox="0 0 90 190" aria-hidden="true">
        {/* Grey granite in sunlight: one shadow tone on the right, ink round every block, moss at the foot. */}
        <g className="toro-stone">
          <circle cx="45" cy="13" r="7" />
          <path d="M45 2 L48 8 L42 8 Z" />
          <path d="M6 42 Q45 16 84 42 L78 48 L12 48 Z" />
          <rect x="22" y="48" width="46" height="36" rx="2" />
          <path d="M14 84 L76 84 L70 96 L20 96 Z" />
          <rect x="37" y="96" width="16" height="58" />
          <path d="M20 154 L70 154 L76 170 L14 170 Z" />
          <rect x="10" y="170" width="70" height="16" rx="2" />
        </g>
        <path className="toro-shade" d="M49 7.4a7 7 0 0 1-4 12.6c3-2 4-8 4-12.6ZM58 30.6Q72 33.4 84 42l-6 6H62ZM58 48h10v34q0 2-2 2h-8ZM58 84h18l-6 12H58ZM47 96h6v58h-6ZM58 154h12l6 16H62ZM64 170h14q2 0 2 2v12q0 2-2 2H64Z" />
        <rect className="toro-window" x="33" y="55" width="24" height="22" rx="1" />
        <ellipse className="toro-flame" cx="45" cy="70" rx="4" ry="6.5" />
        <path className="toro-speckle" d="M26 60h.1M62 66h.1M40 110h.1M44 128h.1M28 160h.1M54 162h.1M20 178h.1M70 180h.1M30 90h.1M60 90h.1" />
        <path className="toro-chip" d="M72 174l3 3M24 50l3 3" />
        <g className="toro-ink">
          <circle cx="45" cy="13" r="7" />
          <path d="M45 2 L48 8 L42 8 Z" />
          <path d="M6 42 Q45 16 84 42 L78 48 L12 48 Z" />
          <rect x="22" y="48" width="46" height="36" rx="2" />
          <rect x="33" y="55" width="24" height="22" rx="1" />
          <path d="M14 84 L76 84 L70 96 L20 96 Z" />
          <rect x="37" y="96" width="16" height="58" />
          <path d="M20 154 L70 154 L76 170 L14 170 Z" />
          <rect x="10" y="170" width="70" height="16" rx="2" />
        </g>
        <path className="toro-moss" d="M12 176 q8 -6 16 0 q6 -5 12 0 M60 158 q6 -4 12 0" />
      </svg>
      <ToyRing page={0} />
    </button>
  </div>
}
