import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, MouseEvent } from 'react'
import { sfx } from './sfx'
import { earn, ToyRing } from './stamps'
import { prefersReduced } from './util'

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

const drinks = [
  ['#3aa8ff', '#ff5d8f', '#ffd15c', '#7cf0b0', '#ffffff'],
  ['#ff8a4c', '#3a5bff', '#e8f3ff', '#ff4d5e', '#5fe0d0'],
  ['#c8955a', '#7a4a2a', '#ff7a3c', '#e2463a', '#f3d9a8'],
]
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
    const drink = (event.target as HTMLElement).closest<HTMLElement>('[data-drink]')?.dataset.drink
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
    <div className="vending-window" aria-hidden="true" onClick={pickDrink}>
      {drinks.map((row, r) => <div className="vending-shelf" key={r}>
        <div className="vending-row">{row.map((color, i) => <i key={i} data-drink={`${r}-${i}`} style={{ '--c': color } as CSSProperties} />)}</div>
        <div className="vending-buttons">{row.map((_, i) => <b key={i} data-drink={`${r}-${i}`} className={`${r === 2 || i > 2 ? 'hot' : 'cold'}${pressed === `${r}-${i}` ? ' is-pressed' : ''}`} />)}</div>
      </div>)}
      <p className="vending-tags"><span className="cold" lang="ja">つめた〜い</span><span className="hot" lang="ja">あったか〜い</span></p>
    </div>
    <div className="vending-panel">
      <span className="vending-coin" aria-hidden="true" />
      <button type="button" className="vending-led" onClick={buyAny} aria-label="Buy a drink for 130 yen"><span aria-hidden="true" lang={/[^\x00-\x7f¥]/.test(led) ? 'ja' : undefined}>{led}</span><ToyRing page={4} /></button>
    </div>
    <div className="vending-tray">{tray.map(can => <button key={can.id} type="button" className="vending-can" style={{ '--c': can.color } as CSSProperties} onClick={event => take(event, can.id)} aria-label="Take the drink" />)}</div>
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
    <div className="omikuji-rack" aria-hidden="true">
      {Array.from({ length: 10 }, (_, i) => <i key={i} />)}
      {knots.slice(0, tied).map(([left, top], i) => <i key={`tied-${i}`} className="is-tied" style={{ left: `${left}%`, top: `${top}%` }} />)}
    </div>
    <button type="button" ref={box} className={`omikuji-box${shaking ? ' is-shaking' : ''}`} onClick={draw} aria-label="Shake the box and draw a fortune">
      <span lang="ja" aria-hidden="true">おみくじ</span>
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
