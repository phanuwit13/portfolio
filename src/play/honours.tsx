import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, MouseEvent } from 'react'
import { sfx } from './sfx'
import { earn, ToyRing } from './stamps'
import { prefersReduced } from './util'
import { DRINKS as drinks, VendingArt } from './vending-art'

/*
 * The fifth page's toys. At night the vending machine sells a drink for ¥130
 * and, like many in Japan, runs a little lottery: four sevens and a second
 * can drops free. By day the omikuji box is shaken for a fortune, and a bad
 * one can be tied to the rack and left behind, as is the custom.
 */

function useTimers() {
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  return (run: () => void, delay: number) => { timers.current.push(window.setTimeout(run, delay)) }
}

const PRICE = '¥130'
let canCount = 0

/** A vending machine glowing on the street corner: cold drinks on the left, warm on the right. */
export function VendingMachine({ className = '' }: { className?: string }) {
  const later = useTimers()
  const busy = useRef(false)
  const [led, setLed] = useState(PRICE)
  const [lucky, setLucky] = useState(false)
  const [pressed, setPressed] = useState<string | null>(null)
  const [tray, setTray] = useState<{ id: number; color: string }[]>([])
  const [message, setMessage] = useState('')

  const drop = (color: string) => {
    setTray(cans => [...cans.slice(-2), { id: ++canCount, color }])
    sfx.clunk()
  }

  const buy = (row: number, column: number) => {
    if (busy.current) return
    busy.current = true
    const color = drinks[row][column]
    setPressed(`${row}-${column}`)
    setLed('- - -')
    sfx.beep()
    earn(4)
    later(() => {
      setPressed(null)
      drop(color)
      setMessage('A drink dropped into the tray.')
    }, 380)
    // The lottery: the counter rolls, and four sevens wins another can.
    const win = Math.random() < 0.22
    const roll = prefersReduced() ? 1 : 13
    for (let i = 0; i < roll; i++) later(() => {
      setLed(String(Math.floor(Math.random() * 10000)).padStart(4, '0'))
      sfx.blip(i)
    }, 650 + i * 70)
    const settle = 650 + roll * 70
    if (win) {
      later(() => { setLed('7777'); setLucky(true); sfx.fanfare() }, settle)
      later(() => setLed('当たり'), settle + 500)
      later(() => { drop(drinks[Math.floor(Math.random() * 3)][Math.floor(Math.random() * 5)]); setMessage('Four sevens! A second drink, on the house.') }, settle + 900)
      later(() => { setLed(PRICE); setLucky(false); busy.current = false }, settle + 2600)
    } else {
      const sevens = Math.random() < 0.5 ? `777${(Math.floor(Math.random() * 6) + 1)}` : String(Math.floor(Math.random() * 7000)).padStart(4, '0')
      later(() => setLed(sevens), settle)
      later(() => { setLed(PRICE); busy.current = false }, settle + 1300)
    }
  }

  const pickDrink = (event: MouseEvent<HTMLElement>) => {
    const drink = (event.target as Element).closest('[data-drink]')?.getAttribute('data-drink')
    if (!drink) return
    const [row, column] = drink.split('-').map(Number)
    buy(row, column)
  }
  const buyAny = () => buy(Math.floor(Math.random() * 3), Math.floor(Math.random() * 5))
  const take = (event: MouseEvent<HTMLButtonElement>, id: number) => {
    const gone = () => setTray(cans => cans.filter(can => can.id !== id))
    sfx.knock()
    setMessage('You took the drink. Cheers!')
    if (prefersReduced()) return gone()
    event.currentTarget.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-70px) rotate(-35deg) scale(1.25)', opacity: 0 }], { duration: 460, easing: 'ease-in', fill: 'forwards' }).onfinish = gone
  }

  // The class list is left alone: the reveal adds is-in to it, and React would wipe that out.
  return <div className={`vending ${className}`} data-lucky={lucky || undefined} data-reveal>
    {/* The drawing is mouse-only: a click on a drink buys it. The LED below is the keyboard's way in. */}
    <div className="vending-window" aria-hidden="true" onClick={pickDrink}><VendingArt pressed={pressed} /></div>
    <button type="button" className="vending-led" onClick={buyAny} aria-label="Buy a drink for 130 yen"><span aria-hidden="true" lang={/[^\x00-\x7f¥]/.test(led) ? 'ja' : undefined}>{led}</span><ToyRing page={4} /></button>
    <div className="vending-tray">{tray.map(can => <button key={can.id} type="button" className="vending-can" style={{ '--c': can.color } as CSSProperties} onClick={event => take(event, can.id)} aria-label="Take the drink">
      <svg viewBox="0 0 30 13" aria-hidden="true">
        <rect className="can-body" x="2" y="1" width="26" height="11" rx="1.5" />
        <rect className="can-shade" x="2" y="8" width="26" height="4" />
        <rect className="can-shine" x="4" y="3" width="22" height="1.4" />
        <ellipse className="can-end" cx="28" cy="6.5" rx="1.7" ry="5.5" />
        <rect className="can-ink" x="2" y="1" width="26" height="11" rx="1.5" />
      </svg>
    </button>)}</div>
    <span className="sr-only" role="status">{message}</span>
  </div>
}

const fortunes = [
  { ja: '大吉', en: 'Great blessing', text: 'Every build turns green on the first try.', weight: 16 },
  { ja: '中吉', en: 'Middle blessing', text: 'A teammate’s review saves your week.', weight: 18 },
  { ja: '小吉', en: 'Small blessing', text: 'Today’s bug is a one-line fix.', weight: 20 },
  { ja: '吉', en: 'Blessing', text: 'A good idea arrives over coffee.', weight: 20 },
  { ja: '末吉', en: 'Future blessing', text: 'Patience. The merge will come.', weight: 14 },
  { ja: '凶', en: 'Bad luck', text: 'Not a day to deploy. Tie it to the rack and leave the bad luck here.', weight: 12 },
]
const BAD = fortunes.length - 1

function drawFortune() {
  let roll = Math.random() * fortunes.reduce((sum, fortune) => sum + fortune.weight, 0)
  return Math.max(0, fortunes.findIndex(fortune => (roll -= fortune.weight) < 0))
}

/** Where a tied fortune hangs: along the two ropes, between the ones already there. */
const knots = [[18, 25], [58, 75], [78, 25], [38, 75], [48, 25], [88, 75]]

/** The rack's posts and ropes. Drawn to stretch with the rack; its strokes keep their width. */
function RackFrame() {
  return <svg className="om-frame" viewBox="0 0 190 126" preserveAspectRatio="none" aria-hidden="true">
    <path className="om-rope" d="M6 31.5h178M6 94.5h178" />
    <path className="om-rope-twist" d="M6 31.5h178M6 94.5h178" />
    <rect className="om-post" x="0" y="0" width="7" height="126" />
    <rect className="om-post" x="183" y="0" width="7" height="126" />
    <path className="om-post-shade" d="M4.6 0v126M187.6 0v126" />
  </svg>
}

/** The little roof over the rack. */
function RackRoof() {
  return <svg className="om-roof" viewBox="0 0 214 24" aria-hidden="true">
    <path className="om-roof-board" d="M1 17 18 4h178l17 13Z" />
    <path className="om-roof-shade" d="M18 4h178l17 13h-22L180 9H32L21 17H1Z" />
    <path className="om-roof-tiles" d="M40 4.6v12M64 4.6v12M88 4.6v12M112 4.6v12M136 4.6v12M160 4.6v12" />
    <rect className="om-roof-edge" x="0" y="16" width="214" height="5" rx="1" />
    <path className="om-ink" d="M1 17 18 4h178l17 13Z" />
  </svg>
}

/** A six-sided omikuji box, in three-quarter view, with a stick showing at its hole. */
function OmikujiBoxArt() {
  return <svg className="om-box" viewBox="0 0 96 171" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
    <ellipse className="om-contact" cx="48" cy="166" rx="46" ry="4.4" />
    <g className="om-stick"><path className="om-stick-wood" d="M47 31 56.6 0" /><path className="om-stick-tip" d="M55.4 4 56.6 0" /></g>
    <path className="om-face om-face--left" d="M6 30 22 36V166L6 160Z" />
    <path className="om-face om-face--front" d="M22 36H74V166H22Z" />
    <path className="om-face om-face--right" d="M74 36 90 30V160L74 166Z" />
    <path className="om-top" d="M6 30 22 24H74L90 30 74 36H22Z" />
    <ellipse className="om-hole" cx="48" cy="30" rx="5.4" ry="2.4" />
    <path className="om-grain" d="M28 50c2 18-1 36 1 56s-2 34 0 52M66 46c-2 20 2 40 0 60s2 30 0 54M12 48c1 20-1 50 1 104M82 46c-1 24 1 54-1 106" />
    <path className="om-band" d="M6 37 22 43H74L90 37V45L74 51H22L6 45ZM6 149 22 155H74L90 149V157L74 163H22L6 157Z" />
    <path className="om-brass" d="M20 41h4v12h-4zM72 41h4v12h-4zM20 153h4v12h-4zM72 153h4v12h-4z" />
    <rect className="om-label" x="35" y="62" width="26" height="80" rx="1" />
    <rect className="om-label-line" x="37.6" y="64.6" width="20.8" height="74.8" />
    {['お', 'み', 'く', 'じ'].map((char, i) => <text key={char} className="om-label-text" x="48" y={82 + i * 17} lang="ja">{char}</text>)}
    <path className="om-shine" d="M7.6 34 7.6 156" />
    <path className="om-ink-thin" d="M22 36V166M74 36V166M22 36H74" />
    <path className="om-ink" d="M6 30 22 24H74L90 30V160L74 166H22L6 160Z" />
  </svg>
}

/** The morning's answer to the vending machine: fortunes tied to a rack, and the box they come from. */
export function Omikuji({ className = '' }: { className?: string }) {
  const later = useTimers()
  const box = useRef<HTMLButtonElement>(null)
  const [drawn, setDrawn] = useState<{ count: number; fortune: number } | null>(null)
  const [open, setOpen] = useState(false)
  const [shaking, setShaking] = useState(false)
  const [tied, setTied] = useState(0)
  const [message, setMessage] = useState('')
  const fortune = fortunes[drawn?.fortune ?? 0]

  const draw = () => {
    if (shaking) return
    setShaking(true)
    setOpen(false)
    sfx.rattle()
    earn(4)
    if (!prefersReduced()) {
      box.current?.animate(
        [0, -13, 11, -9, 8, -5, 3, 0].map((angle, i) => ({ transform: `translateY(${i % 2 ? -4 : 0}px) rotate(${angle}deg)` })),
        { duration: 720, easing: 'ease-in-out' },
      )
    }
    later(() => {
      const next = drawFortune()
      setDrawn(previous => ({ count: (previous?.count ?? 0) + 1, fortune: next }))
      setOpen(true)
      setShaking(false)
      setMessage(`You drew ${fortunes[next].en}: ${fortunes[next].text}`)
    }, prefersReduced() ? 100 : 760)
  }
  // Closing the card hands focus back to the box, so a keyboard can draw again.
  const close = () => {
    setOpen(false)
    box.current?.focus({ preventScroll: true })
  }
  const tie = () => {
    setTied(count => Math.min(count + 1, knots.length))
    close()
    setMessage('The fortune is tied to the rack.')
    sfx.knock()
  }

  return <div className={`omikuji ${className}`}>
    <RackRoof />
    <div className="omikuji-rack" aria-hidden="true">
      <RackFrame />
      {Array.from({ length: 10 }, (_, i) => <i key={i} />)}
      {knots.slice(0, tied).map(([left, top], i) => <i key={`tied-${i}`} className="is-tied" style={{ left: `${left}%`, top: `${top}%` }} />)}
    </div>
    <button type="button" ref={box} className={`omikuji-box${shaking ? ' is-shaking' : ''}`} onClick={draw} aria-label="Shake the box and draw a fortune">
      <OmikujiBoxArt />
      <ToyRing page={4} />
    </button>
    <p className="omikuji-slip" key={drawn?.count ?? 0} aria-hidden="true"><span lang="ja">{fortune.ja}</span></p>
    {open && drawn && <div className={`fortune-card${drawn.fortune === BAD ? ' is-bad' : ''}`}>
      <p className="fortune-head"><span lang="ja">{fortune.ja}</span> {fortune.en}</p>
      <p className="fortune-text">{fortune.text}</p>
      <div className="fortune-actions">
        {drawn.fortune === BAD && <button type="button" onClick={tie}>Tie it to the rack</button>}
        <button type="button" onClick={close}>{drawn.fortune === BAD ? 'Keep it' : 'Close'}</button>
      </div>
    </div>}
    <span className="sr-only" role="status">{message}</span>
  </div>
}
