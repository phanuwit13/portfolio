import { useCallback, useEffect, useRef, useState } from 'react'
import type { CSSProperties, MouseEvent } from 'react'
import { experiences, skillGroups } from '../data/profile'
import type { SkillGroup } from '../data/profile'
import { useTheme } from '../hooks/use-theme'
import { sfx } from './sfx'
import { earn, ToyRing } from './stamps'
import { fromKeyboard, isMorning, pick, prefersReduced } from './util'

const at = (i: number) => ({ '--i': i }) as CSSProperties

/* ---------- 02 About: punch the ticket, or seal the ema ---------- */

interface Mark { id: number; x: number; y: number; kind: 'punch' | 'seal'; glyph: string; tilt: number }
const seals = ['福', '縁', '祈', '夢', '吉', '願']
let markCount = 0

/**
 * Laid over the degree. At night a tap punches a hole through the ticket, as a
 * conductor would; by day it presses a red seal onto the ema. Each time of day
 * keeps its own marks.
 */
export function TicketToy() {
  const { theme } = useTheme()
  const [marks, setMarks] = useState<Mark[]>([])

  const mark = (event: MouseEvent<HTMLButtonElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const x = fromKeyboard(event) ? box.width * (0.12 + Math.random() * 0.5) : event.clientX - box.left
    const y = fromKeyboard(event) ? box.height * (0.25 + Math.random() * 0.5) : event.clientY - box.top
    const kind = isMorning() ? 'seal' : 'punch'
    setMarks(list => [...list.filter(item => item.kind === kind).slice(-6), ...list.filter(item => item.kind !== kind), { id: ++markCount, x, y, kind, glyph: pick(seals), tilt: Math.round(Math.random() * 26 - 13) }])
    if (kind === 'punch') sfx.punch()
    else sfx.seal()
    earn(1)
  }

  return <>
    <span className="ticket-marks" aria-hidden="true">{marks.map(item => <i key={item.id} className={`ticket-mark ticket-mark--${item.kind} ${item.kind === 'punch' ? 'night-only' : 'morning-only'}`} style={{ left: item.x, top: item.y, '--tilt': `${item.tilt}deg` } as CSSProperties}>
      {item.kind === 'seal' ? <b lang="ja">{item.glyph}</b> : <s />}
    </i>)}</span>
    <button type="button" className="toy-hit ticket-hit" onClick={mark} aria-label={theme === 'morning' ? 'Press a seal onto the ema' : 'Punch the ticket'}><ToyRing page={1} /></button>
  </>
}

/* ---------- 03 Experience: send the train to a station ---------- */

const pad = (value: number) => String(value).padStart(2, '0')

/** The train, seen from the front: destination sign, windscreen, a coloured band and two headlights. */
/** The train seen head-on, inked and cel-shaded: pantograph, lit destination sign, split windscreen, headlamps. */
function TrainFront() {
  return <svg className="train-front" viewBox="0 0 30 40" aria-hidden="true">
    <path className="train-pantograph" d="M10 2.4 15-2.6l5 5M11.4-2.6h7.2" />
    <path className="train-body" d="M4 4.4Q4 2 6.6 2h16.8Q26 2 26 4.4l2 25.6V33q0 2-2 2H4q-2 0-2-2v-3Z" />
    <path className="train-shade" d="M20 2h3.4Q26 2 26 4.4l2 25.6V33q0 2-2 2h-5Z" />
    <path className="train-shine" d="M7.4 3.6h8.6" />
    <rect className="train-sign" x="8.5" y="4.4" width="13" height="4" rx=".8" />
    <path className="train-sign-text" d="M10.4 6.4h3.6M15.8 6.4h3.8" />
    <path className="train-glass" d="M5.4 11.4Q5.6 10 7 10h16q1.4 0 1.6 1.4l.8 10.2q.1 1.4-1.3 1.4H5.9q-1.4 0-1.3-1.4Z" />
    <path className="train-glare" d="M8.4 10.4h3l-3.6 12.2H5.6Z" />
    <path className="train-pillar" d="M15 10v13" />
    <path className="train-wiper" d="M9.4 22.4l3.4-4.4M18.8 22.4l3.4-4.4" />
    <path className="train-band" d="M2.4 25h25.2l.2 3.2H2.2Z" />
    <path className="train-band-shine" d="M3 25.8h24" />
    <circle className="train-lamp" cx="7.6" cy="31" r="2.1" />
    <circle className="train-lamp" cx="22.4" cy="31" r="2.1" />
    <circle className="train-lamp-core" cx="7.1" cy="30.5" r=".8" />
    <circle className="train-lamp-core" cx="21.9" cy="30.5" r=".8" />
    <rect className="train-plate" x="12.6" y="29" width="4.8" height="2.4" rx=".4" />
    <path className="train-rim" d="M4.5 4.6 3 29" />
    <path className="train-ink" d="M4 4.4Q4 2 6.6 2h16.8Q26 2 26 4.4l2 25.6V33q0 2-2 2H4q-2 0-2-2v-3Z" />
    <rect className="train-coupler" x="12.4" y="32.6" width="5.2" height="3.6" rx=".8" />
    <path className="train-skirt" d="M3 35h24l-1.6 2.4H4.6Z" />
    <path className="train-wheels" d="M5.6 37.4h6v2.4h-6zM18.4 37.4h6v2.4h-6z" />
  </svg>
}

/**
 * One railway line, a station per role, newest at the top. Tapping a station
 * (or its card) sends the train there; the card it stops at lights up.
 * Distances come from the layout, not the screen, so a page still folding
 * measures true.
 */
export function TrainLine({ order }: { order: (i: number) => CSSProperties }) {
  const line = useRef<HTMLDivElement>(null)
  const [here, setHere] = useState(0)
  const stop = useRef(0)
  const arrival = useRef(0)

  // Parks the train just above the roundel of station `index`.
  const place = useCallback((index: number, animate: boolean) => {
    const root = line.current
    const train = root?.querySelector<HTMLElement>('.line-train')
    const track = root?.querySelector<HTMLElement>('.line-track')
    const station = root?.querySelectorAll<HTMLElement>('.station')[index]
    const code = station?.querySelector<HTMLElement>('.station-code')
    if (!train || !track || !station || !code) return 0
    const top = station.offsetTop + code.offsetTop - track.offsetTop - train.offsetHeight - 4
    const seconds = animate && !prefersReduced() ? Math.min(1.7, 0.45 + Math.abs(top - train.offsetTop) / 420) : 0
    train.style.transition = seconds ? `top ${seconds}s cubic-bezier(.45, 0, .2, 1)` : 'none'
    train.style.top = `${top}px`
    if (seconds) {
      train.dataset.running = ''
      window.setTimeout(() => delete train.dataset.running, seconds * 1000)
    }
    return seconds
  }, [])

  useEffect(() => {
    const root = line.current
    if (!root) return
    // Card heights settle as fonts load and the window changes, so park again whenever the line resizes.
    const observer = new ResizeObserver(() => place(stop.current, false))
    observer.observe(root)
    // The first time the line comes into view, the train runs up it from the oldest station.
    const intro = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      intro.disconnect()
      const train = root.querySelector<HTMLElement>('.line-train')
      const track = root.querySelector<HTMLElement>('.line-track')
      if (!train || !track || prefersReduced()) return
      const from = track.offsetHeight - train.offsetHeight - train.offsetTop
      train.dataset.running = ''
      train.animate([{ translate: `0 ${from}px` }, { translate: '0 0' }], { duration: 2600, delay: 600, easing: 'cubic-bezier(.45, 0, .2, 1)', fill: 'backwards' })
        .finished.then(() => delete train.dataset.running, () => {})
    }, { threshold: 0.35 })
    intro.observe(root)
    return () => {
      observer.disconnect()
      intro.disconnect()
      clearTimeout(arrival.current)
    }
  }, [place])

  const send = (index: number) => {
    stop.current = index
    setHere(index)
    const seconds = place(index, true)
    earn(2)
    clearTimeout(arrival.current)
    arrival.current = window.setTimeout(() => {
      sfx.chime()
      const code = line.current?.querySelectorAll<HTMLElement>('.station-code')[index]
      if (code && !prefersReduced()) code.animate([{ scale: '1' }, { scale: '1.28' }, { scale: '1' }], { duration: 520, easing: 'cubic-bezier(.3, 1.6, .5, 1)' })
    }, seconds * 1000)
  }

  return <div className="line" ref={line}>
    <span className="line-track" aria-hidden="true"><span className="line-train"><TrainFront /></span></span>
    {experiences.map((experience, i) => <article className="station" key={experience.company} data-reveal data-here={here === i ? '' : undefined} style={order(i)} onClick={event => {
      if ((event.target as HTMLElement).closest('a, button') || getSelection()?.toString()) return
      send(i)
    }}>
      <button type="button" className="station-code" onClick={() => send(i)} aria-pressed={here === i} aria-label={`Station ${pad(experiences.length - i)}: send the train to ${experience.shortName}`}>
        <small aria-hidden="true">P</small>{pad(experiences.length - i)}{i === experiences.length - 1 && <ToyRing page={2} />}
      </button>
      <div className="station-meta">
        <p className="station-period">{experience.period}</p>
        <h3>{experience.role}</h3>
        <p className="station-company">{experience.shortName}{experience.current && <span className="station-current"><span lang="ja" aria-hidden="true">在籍中</span> Current role</span>}</p>
        {experience.earlierRole && <p className="station-earlier">Before: {experience.earlierRole.role} <span>{experience.earlierRole.period}</span></p>}
      </div>
      <ul>{experience.highlights.map(point => <li key={point}>{point}</li>)}</ul>
    </article>)}
  </div>
}

/* ---------- 06 Skills: call a train in to a track ---------- */

const skillJapanese = ['フロントエンド', '状態とデータ', 'バックエンド', 'データベース', '設計と道具', 'リーダーシップ']
const idleTicker = '次は、連絡先です。 The next stop is Contact. ・ '
const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
/** Shuffles the letters not yet settled, like a board flipping to a new train. */
const shuffle = (text: string, settled: number) => [...text].map((letter, i) => letter === ' ' || i < text.length * settled ? letter : glyphs[Math.floor(Math.random() * glyphs.length)]).join('')

function BoardRow({ group, index, call, onCall }: { group: SkillGroup; index: number; call: number; onCall: (index: number) => void }) {
  const row = useRef<HTMLTableRowElement>(null)
  const [shown, setShown] = useState<string[] | null>(null)

  useEffect(() => {
    if (!call || prefersReduced()) return
    row.current?.animate([{ backgroundColor: 'transparent' }, { backgroundColor: 'var(--board-flash)' }, { backgroundColor: 'transparent' }], { duration: 520, iterations: 3 })
    let tick = 0
    const steps = 16
    const timer = setInterval(() => {
      tick++
      if (tick >= steps) {
        clearInterval(timer)
        setShown(null)
        return
      }
      setShown(group.skills.map(skill => shuffle(skill, tick / steps)))
    }, 45)
    return () => {
      clearInterval(timer)
      setShown(null)
    }
  }, [call, group])

  const tapRow = (event: MouseEvent<HTMLTableRowElement>) => {
    if ((event.target as HTMLElement).closest('button') || getSelection()?.toString()) return
    onCall(index)
  }

  return <tr ref={row} data-reveal style={at(index)} onClick={tapRow}>
    <td className="board-track"><button type="button" onClick={() => onCall(index)} aria-label={`Call the train in to track ${index + 1}, ${group.category}`}><span aria-hidden="true">{index + 1}</span>{index === 0 && <ToyRing page={5} />}</button></td>
    <th scope="row"><span className="board-jp" lang="ja" aria-hidden="true">{skillJapanese[index]}</span><span className="board-area">{group.category}</span></th>
    <td><ul className="board-skills">{group.skills.map((skill, k) => <li key={skill}>{shown?.[k] ?? skill}</li>)}</ul></td>
  </tr>
}

/** The departure board. A track called in flips its row and is announced along the ticker. */
export function DepartureBoard() {
  const [call, setCall] = useState<{ track: number; count: number } | null>(null)

  const announce = useCallback((track: number) => {
    setCall(previous => ({ track, count: (previous?.count ?? 0) + 1 }))
    sfx.chime()
    earn(5)
  }, [])

  const ticker = call
    ? `まもなく、${call.track + 1}番線に ${skillJapanese[call.track]}が参ります。 Now arriving at track ${call.track + 1}: ${skillGroups[call.track].category}. ・ `
    : idleTicker

  return <div className="board" data-reveal>
    <table className="board-table">
      <caption className="sr-only">Technical skills by area</caption>
      <thead><tr><th scope="col"><span lang="ja" aria-hidden="true">番線</span> Track</th><th scope="col"><span lang="ja" aria-hidden="true">分野</span> Area</th><th scope="col"><span lang="ja" aria-hidden="true">技術</span> Skills</th></tr></thead>
      <tbody>{skillGroups.map((group, i) => <BoardRow key={group.category} group={group} index={i} call={call?.track === i ? call.count : 0} onCall={announce} />)}</tbody>
    </table>
    <p className="board-ticker" aria-hidden="true"><span key={call?.count ?? 0}>{ticker.repeat(3)}</span></p>
    <span className="sr-only" role="status">{call ? `Now arriving at track ${call.track + 1}: ${skillGroups[call.track].category}.` : ''}</span>
  </div>
}
