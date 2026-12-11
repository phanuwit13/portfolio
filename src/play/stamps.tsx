import { useSyncExternalStore } from 'react'
import type { CSSProperties } from 'react'
import { folios } from '../hooks/use-folios'
import { sfx } from './sfx'

/*
 * A stamp rally, like the ones at Japanese stations: every page has something
 * to play with, and playing with it earns that page's stamp. The stamps are
 * kept in the browser, so they are still there on the next visit.
 */

export const stampPages = [
  { mark: '灯', hint: 'Tap the lantern, or light the stone lantern' },
  { mark: '印', hint: 'Punch the ticket, or stamp the ema' },
  { mark: '駅', hint: 'Send the train to a station' },
  { mark: '猫', hint: 'Pet the cat on the street' },
  { mark: '福', hint: 'Buy a drink, or draw a fortune' },
  { mark: '技', hint: 'Call a train in on the departure board' },
  { mark: '花', hint: 'Tap the sky, or flip the shop sign' },
] as const

/** Fired once, when the last stamp is collected. */
export const STAMPS_COMPLETE = 'stamp-rally-complete'

const KEY = 'phanuwit-stamps'
const none: readonly number[] = []
let stamps: readonly number[] = none
let loaded = false
const listeners = new Set<() => void>()
const emit = () => listeners.forEach(listener => listener())
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

function load() {
  if (loaded || typeof window === 'undefined') return
  loaded = true
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    if (Array.isArray(saved)) stamps = saved.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < stampPages.length).sort((a, b) => a - b)
  } catch { /* Nothing saved, or storage is blocked. */ }
}

/** The pages whose stamps have been collected, in page order. */
export function useStamps() {
  return useSyncExternalStore(subscribe, () => { load(); return stamps }, () => none)
}

/** Collects the stamp for a page, once. */
export function earn(page: number) {
  load()
  if (stamps.includes(page)) return
  stamps = [...stamps, page].sort((a, b) => a - b)
  try { localStorage.setItem(KEY, JSON.stringify(stamps)) } catch { /* Kept for this visit only. */ }
  emit()
  sfx.collect()
  const complete = stamps.length === stampPages.length
  showToast(page, stamps.length, complete)
  if (complete) window.dispatchEvent(new Event(STAMPS_COMPLETE))
}

function reset() {
  stamps = none
  try { localStorage.removeItem(KEY) } catch { /* Nothing to forget. */ }
  emit()
}

/* The card that slides in when a stamp lands. */
interface Toast { key: number; page: number; count: number; complete: boolean }
let toast: Toast | null = null
let toastTimer = 0
const toastListeners = new Set<() => void>()
const subscribeToast = (listener: () => void) => {
  toastListeners.add(listener)
  return () => { toastListeners.delete(listener) }
}

function showToast(page: number, count: number, complete: boolean) {
  toast = { key: (toast?.key ?? 0) + 1, page, count, complete }
  toastListeners.forEach(listener => listener())
  clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => {
    toast = null
    toastListeners.forEach(listener => listener())
  }, complete ? 5200 : 2800)
}

const tilt = (page: number) => ({ '--tilt': `${((page * 37) % 22) - 11}deg` }) as CSSProperties

/** Pulses round a toy until its page's stamp is collected, so the toys can be found. */
export function ToyRing({ page }: { page: number }) {
  const collected = useStamps()
  return collected.includes(page) ? null : <i className="toy-ring" aria-hidden="true" />
}

export function StampToast() {
  const current = useSyncExternalStore(subscribeToast, () => toast, () => null)
  return <div className="stamp-toast" role="status">
    {current && <div className={`stamp-toast-card${current.complete ? ' is-complete' : ''}`} key={current.key}>
      <span className="stamp-mark" lang="ja" aria-hidden="true" style={tilt(current.page)}>{stampPages[current.page].mark}</span>
      <span className="stamp-toast-text">
        <b><span lang="ja" aria-hidden="true">スタンプ</span> {current.complete ? 'All stamps collected' : 'Stamp collected'}</b>
        <small>{current.complete ? 'Thank you for playing. 全駅制覇!' : `${current.count} of ${stampPages.length} · ${folios[current.page].title}`}</small>
      </span>
    </div>}
  </div>
}

/** The stamp card in the contents. */
export function StampCard() {
  const collected = useStamps()
  const complete = collected.length === stampPages.length
  return <section className="stamp-card" aria-labelledby="stamp-card-title">
    <h3 id="stamp-card-title"><span lang="ja" aria-hidden="true">スタンプラリー</span> Stamp rally <span className="stamp-count">{collected.length} / {stampPages.length}</span></h3>
    <ol>{stampPages.map((page, i) => {
      const stamped = collected.includes(i)
      return <li key={i} className={stamped ? 'is-stamped' : undefined} title={stamped ? folios[i].title : page.hint}>
        <span className="stamp-slot" aria-hidden="true">{stamped ? <b lang="ja" style={tilt(i)}>{page.mark}</b> : folios[i].number}</span>
        <span className="sr-only">{folios[i].title}: {stamped ? 'stamp collected' : page.hint}</span>
      </li>
    })}</ol>
    <p className="stamp-help">{complete
      ? <>All seven collected. Thank you for playing! <button type="button" onClick={reset}>Start again</button></>
      : 'Every page has something to tap, poke or pet. Each one earns a stamp.'}</p>
  </section>
}
