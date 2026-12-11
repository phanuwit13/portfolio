/** Shared helpers for the toys. */

export const isMorning = () => document.documentElement.dataset.theme === 'morning'

export const prefersReduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]

/** A keyboard press reaches a click handler with no pointer position. */
export const fromKeyboard = (event: { detail: number }) => event.detail === 0

const flickerFrames: Keyframe[] = [
  { opacity: 1, easing: 'steps(1)' }, { opacity: 0.12, offset: 0.08, easing: 'steps(1)' }, { opacity: 1, offset: 0.18, easing: 'steps(1)' },
  { opacity: 0.25, offset: 0.34, easing: 'steps(1)' }, { opacity: 0.9, offset: 0.46, easing: 'steps(1)' }, { opacity: 0.4, offset: 0.6, easing: 'steps(1)' }, { opacity: 1, offset: 0.72 },
]

/**
 * Makes a lit sign stutter like a neon tube. A script animation is laid over
 * the sign's own CSS animations for its run, then hands back to them.
 */
export function flicker(element: Element | null | undefined, delay = 0) {
  if (!element || prefersReduced()) return
  element.animate(flickerFrames, { duration: 760, delay })
}
