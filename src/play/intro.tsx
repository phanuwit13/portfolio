import { useCallback, useEffect, useRef, useState } from 'react'
import type { CSSProperties, MouseEvent, PointerEvent } from 'react'
import { sfx } from './sfx'
import { earn, ToyRing } from './stamps'
import { flicker, fromKeyboard, prefersReduced } from './util'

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
    <span className="signs-wall" aria-hidden="true" />
    <span className="sign sign--tube" aria-hidden="true" data-reveal style={{ '--i': 2 } as CSSProperties} onPointerDown={tapSign}><span lang="ja">パヌウィット</span></span>
    <span className="sign sign--box" aria-hidden="true" data-reveal style={{ '--i': 3 } as CSSProperties} onPointerDown={tapSign}><span lang="ja">エンジニアリング</span><small>Engineering</small></span>
    <span className="sign sign--amber" aria-hidden="true" data-reveal style={{ '--i': 4 } as CSSProperties} onPointerDown={tapSign}><span lang="ja">マネージャー</span></span>
    <button type="button" ref={lantern.ref} className="lantern" data-reveal style={{ '--i': 5 } as CSSProperties} onClick={tapLantern} aria-label="Swing the red lantern">
      <span lang="ja" aria-hidden="true">夜</span>
      <ToyRing page={0} />
    </button>
  </div>
}

/**
 * The morning counterpart of the signs: a torii at the top of the approach,
 * three nobori banners stirring in the breeze and a stone lantern to light.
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
    <svg className="torii" viewBox="0 0 320 300" aria-hidden="true" data-reveal style={{ '--i': 1 } as CSSProperties}>
      <path className="torii-black" d="M0 14 Q160 42 320 14 L313 33 Q160 56 7 33 Z" />
      <path className="torii-red" d="M16 36 Q160 58 304 36 L300 50 Q160 70 20 50 Z" />
      <path className="torii-red" d="M66 56 L84 56 L80 300 L58 300 Z M236 56 L254 56 L262 300 L240 300 Z" />
      <rect className="torii-red" x="24" y="100" width="272" height="16" rx="2" />
      <rect className="torii-red" x="152" y="62" width="16" height="38" />
      <rect className="torii-black" x="141" y="60" width="38" height="34" rx="2" />
      <rect className="torii-gold" x="145" y="64" width="30" height="26" rx="1" />
      <text className="torii-plaque" x="160" y="84" textAnchor="middle">朝</text>
      <path className="torii-black" d="M54 286 L84 286 L86 300 L52 300 Z M236 286 L266 286 L268 300 L234 300 Z" />
    </svg>
    <span className="nobori nobori--white" aria-hidden="true" data-reveal style={{ '--i': 2 } as CSSProperties} onPointerDown={flap}><span lang="ja">パヌウィット</span></span>
    <span className="nobori nobori--indigo" aria-hidden="true" data-reveal style={{ '--i': 3 } as CSSProperties} onPointerDown={flap}><span lang="ja">エンジニアリング</span><small>Engineering</small></span>
    <span className="nobori nobori--red" aria-hidden="true" data-reveal style={{ '--i': 4 } as CSSProperties} onPointerDown={flap}><span lang="ja">マネージャー</span></span>
    <button type="button" className="toro" data-reveal style={{ '--i': 5 } as CSSProperties} onClick={light} aria-pressed={lit} aria-label="Light the stone lantern">
      <svg viewBox="0 0 90 190" aria-hidden="true">
        <circle cx="45" cy="13" r="7" />
        <path d="M45 2 L48 8 L42 8 Z" />
        <path d="M6 42 Q45 16 84 42 L78 48 L12 48 Z" />
        <rect x="22" y="48" width="46" height="36" rx="2" />
        <rect className="toro-window" x="33" y="55" width="24" height="22" rx="1" />
        <ellipse className="toro-flame" cx="45" cy="70" rx="4" ry="6.5" />
        <path d="M14 84 L76 84 L70 96 L20 96 Z" />
        <rect x="37" y="96" width="16" height="58" />
        <path d="M20 154 L70 154 L76 170 L14 170 Z" />
        <rect x="10" y="170" width="70" height="16" rx="2" />
        <path className="toro-moss" d="M12 176 q8 -6 16 0 q6 -5 12 0 M60 158 q6 -4 12 0" />
      </svg>
      <ToyRing page={0} />
    </button>
  </div>
}
