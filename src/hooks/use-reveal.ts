import { useEffect, useLayoutEffect } from 'react'

/**
 * Writes each block onto the page as it comes into view. Elements opt in with
 * data-reveal and get the class is-in once. The CSS hides them only while the
 * html element has the class reveal-ready, so nothing stays hidden if this
 * never runs or the visitor prefers reduced motion. The first page does not
 * use this: it lights up by CSS alone (data-lit), so it shows before any script.
 */
export function useReveal(live: boolean) {
  useLayoutEffect(() => {
    const root = document.documentElement
    // A script in the page's head adds reveal-ready before the first paint and
    // takes it away again if this never starts; is-live tells it this started.
    root.classList.add('is-live')
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!reduce && 'IntersectionObserver' in window) root.classList.add('reveal-ready')
  }, [])

  useEffect(() => {
    if (!live) return
    const all = [...document.querySelectorAll<HTMLElement>('[data-reveal]')]
    if (!document.documentElement.classList.contains('reveal-ready')) {
      all.forEach(element => element.classList.add('is-in'))
      return
    }
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        entry.target.classList.add('is-in')
        observer.unobserve(entry.target)
      }
    }, { rootMargin: '0px 0px -4% 0px', threshold: 0 })
    all.forEach(element => { if (!element.classList.contains('is-in')) observer.observe(element) })
    return () => observer.disconnect()
  }, [live])
}
