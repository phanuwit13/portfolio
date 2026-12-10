import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * The site is a stack of lit panels in a city at night, read from top to
 * bottom one page at a time. Each page is a snap point, and the pages fold
 * along their edges as they pass.
 */
export const folios = [
  { id: 'intro', title: 'Introduction', jp: 'はじめに', number: '01' },
  { id: 'about', title: 'About', jp: '自己紹介', number: '02' },
  { id: 'experience', title: 'Experience', jp: '経歴', number: '03' },
  { id: 'work', title: 'Selected work', jp: '作品', number: '04' },
  { id: 'honours', title: 'Honours', jp: '受賞', number: '05' },
  { id: 'skills', title: 'Skills', jp: '技術', number: '06' },
  { id: 'contact', title: 'Contact', jp: '連絡先', number: '07' },
] as const

/** Small screens, short screens and reduced motion get flat, unfolded pages. */
export const flatQuery = '(max-width: 899px), (max-height: 620px), (prefers-reduced-motion: reduce)'

/** How far a folio is folded when it is a whole page away. */
const FOLD_DEGREES = 72

/**
 * Tracks the page in view and folds the pages along their edges as they
 * pass: the page arriving from below opens on its top edge, the page
 * leaving at the top closes on its bottom edge. At rest nothing is folded.
 */
export function useFolios() {
  const book = useRef<HTMLElement>(null)
  const [active, setActive] = useState(0)

  useEffect(() => {
    const root = book.current
    if (!root) return
    const flat = matchMedia(flatQuery)
    const pages = [...root.querySelectorAll<HTMLElement>('[data-folio]')]
    let frame = 0

    const paint = () => {
      frame = 0
      const height = innerHeight
      let nearest = 0
      let distance = Infinity
      pages.forEach((page, index) => {
        const top = page.getBoundingClientRect().top
        if (Math.abs(top) < distance) { distance = Math.abs(top); nearest = index }
        const sheet = page.firstElementChild as HTMLElement | null
        if (!sheet) return
        const t = Math.max(-1, Math.min(1, top / height))
        if (flat.matches || Math.abs(t) < 0.001 || Math.abs(t) >= 1) {
          sheet.style.removeProperty('transform')
          sheet.style.removeProperty('transform-origin')
          sheet.style.setProperty('--shade', '0')
          return
        }
        sheet.style.transformOrigin = t > 0 ? '50% 0' : '50% 100%'
        sheet.style.transform = `perspective(1900px) rotateX(${(-t * FOLD_DEGREES).toFixed(2)}deg)`
        sheet.style.setProperty('--shade', Math.abs(t).toFixed(3))
        sheet.style.setProperty('--shade-from', t > 0 ? '180deg' : '0deg')
      })
      setActive(nearest)
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(paint) }

    paint()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    flat.addEventListener('change', schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      flat.removeEventListener('change', schedule)
    }
  }, [])

  const go = useCallback((index: number) => {
    const page = book.current?.querySelectorAll<HTMLElement>('[data-folio]')[index]
    if (!page) return
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    page.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
    history.replaceState(null, '', `#${page.id}`)
  }, [])

  return { book, active, go }
}
