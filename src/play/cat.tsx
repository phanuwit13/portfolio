import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { flushSync } from 'react-dom'
import { sfx } from './sfx'
import { earn, ToyRing } from './stamps'
import { prefersReduced } from './util'

/*
 * A street cat on the shop signs of the fourth page: a black cat at night, a
 * calico by day. Petting it makes it purr; pet it enough and it hops over to
 * another shop's sign. Its place is measured from the layout, so it sits on
 * the signs on a narrow screen, where the shops stack, as well as on a wide one.
 * Only one hop is ever on its way: pets that land while the cat is about to
 * hop, or is in the air, make it purr but don't count towards another hop.
 */

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect
let heartCount = 0

export function StreetCat() {
  const cat = useRef<HTMLButtonElement>(null)
  const [shop, setShop] = useState(0)
  const [place, setPlace] = useState<{ left: number; top: number } | null>(null)
  const [facing, setFacing] = useState<'left' | 'right'>('left')
  const [happy, setHappy] = useState(false)
  const [hearts, setHearts] = useState<number[]>([])
  const [message, setMessage] = useState('')
  const pets = useRef(0)
  /** The shop the cat is on now, for a hop that runs after a render has passed. */
  const shopNow = useRef(0)
  /** A hop is waiting to start or is in the air. */
  const hopping = useRef(false)
  const timers = useRef<number[]>([])
  const later = (run: () => void, delay: number) => { timers.current.push(window.setTimeout(run, delay)) }
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  /** Where the cat sits on a shop's sign: on its right-hand end, paws on the top edge. */
  const seat = useCallback((index: number) => {
    const element = cat.current
    const street = element?.parentElement
    const sign = street?.querySelectorAll<HTMLElement>('.shop-sign')[index]
    const shopElement = sign?.offsetParent as HTMLElement | null
    if (!element || !sign || !shopElement) return null
    return {
      left: shopElement.offsetLeft + sign.offsetLeft + sign.offsetWidth - element.offsetWidth + 6,
      top: shopElement.offsetTop + sign.offsetTop - element.offsetHeight + 4,
    }
  }, [])

  useBrowserLayoutEffect(() => {
    const settle = () => setPlace(seat(shop))
    settle()
    const street = cat.current?.parentElement
    if (!street) return
    const observer = new ResizeObserver(settle)
    observer.observe(street)
    return () => observer.disconnect()
  }, [seat, shop])

  const hop = () => {
    const land = () => { hopping.current = false }
    const element = cat.current
    const current = shopNow.current
    const from = seat(current)
    const next = (current + 1 + Math.floor(Math.random() * 3)) % 4
    const to = seat(next)
    if (!element || !from || !to) return land()
    shopNow.current = next
    // Move the cat to its new seat before the arc starts, so the arc's first
    // frame, offset back to the old seat, lines up with where the cat was.
    flushSync(() => {
      setFacing(to.left < from.left ? 'left' : 'right')
      setShop(next)
      setPlace(to)
    })
    setMessage('The cat hops over to another shop.')
    if (prefersReduced()) return land()
    const dx = from.left - to.left
    const dy = from.top - to.top
    const lift = Math.min(from.top, to.top) - to.top - 70
    element.animate([
      { translate: `${dx}px ${dy}px` },
      { translate: `${dx / 2}px ${lift}px`, offset: 0.5 },
      { translate: '0 0' },
    ], { duration: 680, easing: 'cubic-bezier(.3, .1, .3, 1)' }).finished.then(land, land)
  }

  const pet = () => {
    earn(3)
    sfx.purr()
    setHappy(true)
    setMessage('The cat purrs.')
    const id = ++heartCount
    setHearts(list => [...list.slice(-4), id])
    later(() => setHearts(list => list.filter(heart => heart !== id)), 1200)
    later(() => setHappy(false), 1300)
    if (hopping.current) return
    pets.current++
    if (pets.current >= 3 || (pets.current > 1 && Math.random() < 0.4)) {
      pets.current = 0
      hopping.current = true
      later(hop, 1000)
    }
  }

  return <><button type="button" ref={cat} className="cat" onClick={pet} aria-label="Pet the cat" data-happy={happy || undefined} data-facing={facing}
    style={place ? { left: place.left, top: place.top } : undefined}>
    <svg viewBox="0 0 52 46" aria-hidden="true">
      <path className="cat-tail" d="M34 41 C46 42 50 30 44 22" />
      <path className="cat-fur" d="M13 44 C9 33 12 22 22 21 L30 21 C40 22 42 33 38 44 Z" />
      <path className="cat-patch cat-patch--orange" d="M28 22 C35 22 39 28 39 35 C34 33 30 28 28 22 Z" />
      <ellipse className="cat-fur" cx="21" cy="43.6" rx="3.6" ry="2.2" />
      <ellipse className="cat-fur" cx="31" cy="43.6" rx="3.6" ry="2.2" />
      <path className="cat-fur" d="M14 12 L13 1 L21.5 7 Z M38 12 L39 1 L30.5 7 Z" />
      <ellipse className="cat-fur" cx="26" cy="14" rx="12.5" ry="10" />
      <path className="cat-patch cat-patch--black" d="M15.5 7 C19 4 23 4.5 24.5 8 C21 9 18 9.5 15 12 Z" />
      <path className="cat-ear" d="M15 9 L14.8 4 L19 7 Z M37 9 L37.2 4 L33 7 Z" />
      <g className="cat-eyes"><ellipse cx="21" cy="14" rx="1.8" ry="2.6" /><ellipse cx="31" cy="14" rx="1.8" ry="2.6" /></g>
      <path className="cat-smile" d="M18.5 14.6 Q21 11.6 23.5 14.6 M28.5 14.6 Q31 11.6 33.5 14.6" />
      <path className="cat-nose" d="M24.6 18 L27.4 18 L26 19.6 Z" />
      <path className="cat-whiskers" d="M11 16.5 L19.5 17.8 M11 20 L19.5 19.4 M41 16.5 L32.5 17.8 M41 20 L32.5 19.4" />
    </svg>
    {happy && <span className="cat-says" lang="ja" aria-hidden="true">にゃ</span>}
    {hearts.map((heart, i) => <span key={heart} className="cat-heart" aria-hidden="true" style={{ '--x': `${(i % 3) * 12 - 12}px` } as CSSProperties} />)}
    <ToyRing page={3} />
  </button>
  <span className="sr-only" role="status">{message}</span></>
}
