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

export function useTheme() {
  // The build renders the night; the browser catches up after it starts.
  const theme = useSyncExternalStore(subscribe, read, (): Theme => 'night')

  /** Switches the time of day. Morning light spreads out from `origin`, the button pressed. */
  const toggle = useCallback((origin?: HTMLElement | null) => {
    const next: Theme = read() === 'night' ? 'morning' : 'night'
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      apply(next)
      return
    }
    const box = origin?.getBoundingClientRect()
    const x = box ? box.left + box.width / 2 : innerWidth - 40
    const y = box ? box.top + box.height / 2 : 40
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
    const transition = document.startViewTransition(() => apply(next))
    transition.ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 1100, easing: 'cubic-bezier(.35, .1, .2, 1)', pseudoElement: '::view-transition-new(root)' },
      )
    }).catch(() => undefined)
  }, [])

  return { theme, toggle }
}
