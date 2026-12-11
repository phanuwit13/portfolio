import { useCallback, useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'

/*
 * Two times of day: the neon city at night and a shrine in the morning. The
 * theme lives on <html data-theme>, which a script in index.html sets before
 * the first paint (a saved choice, else the system's light or dark setting),
 * so the page never flashes the wrong one. The stylesheet does the rest.
 */
export type Theme = 'night' | 'morning'

const storageKey = 'theme'
const themeColors: Record<Theme, string> = { night: '#0a0920', morning: '#f6eee2' }
const listeners = new Set<() => void>()

const read = (): Theme => (document.documentElement.dataset.theme === 'morning' ? 'morning' : 'night')
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

function apply(theme: Theme) {
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColors[theme])
  try { localStorage.setItem(storageKey, theme) } catch { /* Private browsing: the choice lasts for this visit. */ }
  flushSync(() => listeners.forEach(listener => listener()))
}

/*
 * The pages fold with scroll-driven animations (.sheet in tokyo.css), which
 * the browser runs beside the scroll. When the theme switches it can leave
 * them holding the fold they had at that moment: scroll up from the last page
 * and the page above stays closed while the sky shows in the gap. Taking the
 * folds off for one style pass and putting them back starts them again from
 * the scroll as it is now, which looks the same at rest.
 */
function refold() {
  const root = document.documentElement
  root.dataset.refold = ''
  void root.offsetHeight
  delete root.dataset.refold
}

/** Puts the theme on the page and starts the folds again. */
function switchTo(theme: Theme) {
  apply(theme)
  refold()
}

/** The switch under way, if any, so a second press can end it at once. */
let switching: (() => void) | null = null

/*
 * The switch is a wash of light (or of dusk) that spreads from the button
 * until it covers the screen, then fades to show the other time of day. The
 * theme changes while the wash covers everything. It is an element over the
 * page, not a view transition: a view transition shows a still picture of
 * the old page while it runs, so a page scrolled meanwhile stands frozen
 * outside the circle and its folds can stop following the scroll.
 */
function sweep(next: Theme, origin?: HTMLElement | null) {
  const box = origin?.getBoundingClientRect()
  const x = box ? box.left + box.width / 2 : innerWidth - 40
  const y = box ? box.top + box.height / 2 : 40
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  const wash = document.createElement('div')
  wash.className = 'theme-wash'
  wash.dataset.to = next
  wash.style.setProperty('--x', `${x}px`)
  wash.style.setProperty('--y', `${y}px`)
  document.body.append(wash)

  const spread = wash.animate(
    { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
    { duration: 520, easing: 'cubic-bezier(.45, 0, .25, 1)', fill: 'forwards' },
  )
  let fade: Animation | undefined
  let over = false
  const end = () => {
    if (over) return
    over = true
    switching = null
    spread.cancel()
    fade?.cancel()
    wash.remove()
    if (read() !== next) switchTo(next)
  }
  switching = end
  spread.finished
    .then(() => {
      switchTo(next)
      fade = wash.animate({ opacity: [1, 0] }, { duration: 600, easing: 'ease-out', fill: 'forwards' })
      return fade.finished
    })
    .then(end, () => undefined)
}

export function useTheme() {
  // The build renders the night; the browser catches up after it starts.
  const theme = useSyncExternalStore(subscribe, read, (): Theme => 'night')

  /** Switches the time of day, the light spreading from `origin`, the button pressed. */
  const toggle = useCallback((origin?: HTMLElement | null) => {
    switching?.()
    const next: Theme = read() === 'night' ? 'morning' : 'night'
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) switchTo(next)
    else sweep(next, origin)
  }, [])

  return { theme, toggle }
}
