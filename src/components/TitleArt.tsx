import type { CSSProperties } from 'react'

/**
 * A heading drawn like an anime title: an ink outline round the whole block,
 * extruded depth in two tones, a bevel of light along the top-left edges, a
 * hard cel shadow across the foot of the letters, glints, a sheen that runs
 * across now and then, and sparkles. Colours come from CSS (see .title-art),
 * so the night and morning themes share one drawing.
 *
 * The words are drawn once as real text (the bevel layer), so they can be
 * read and indexed; every other layer is a <use> of that text. Its advance is
 * fixed with textLength, so a fallback font never changes the drawing's size.
 *
 * An optional tail (the "talk." of "Let's talk.") is drawn in a second set of
 * colours. Every layer says which colours its tail takes through --tail and
 * --tail-stroke, because a <use> copy can only pass colours down by inheritance.
 */

type Props = {
  /** Prefix for the ids inside this drawing; unique on the page. */
  id: string
  /** Picks the colours, e.g. name-art or talk-art. */
  className: string
  text: string
  tail?: string
  /** Size of the drawing in user units, where the letters are 100 units tall. */
  width: number
  height: number
  baseline: number
  textLength: number
  /** x positions where glints cross the letters: a pair, or one thin streak. */
  glints: Array<[number, 'pair' | 'single']>
  /** Sparkles: x, y and scale. */
  sparkles: Array<[number, number, number]>
}

/** Each step of the extrusion: down and to the right, in user units. */
const DEPTH = Array.from({ length: 8 }, (_, i) => i + 1)
const step = (i: number) => ({ x: i * 0.75, y: i })
/** The tops of the tallest letters sit here; the face's shading runs from here to the baseline. */
const TOP = 13

const SPARKLE = 'M0-10C1.2-2.4 2.4-1.2 10 0C2.4 1.2 1.2 2.4 0 10C-1.2 2.4-2.4 1.2-10 0C-2.4-1.2-1.2-2.4 0-10Z'

const streak = (x: number, wide: number) => `M${x} 0h${wide}l-27 112h-${wide}Z`

export function TitleArt({ id, className, text, tail, width, height, baseline, textLength, glints, sparkles }: Props) {
  const word = `#${id}-word`
  /** Where the cel shadow starts: 17 units above the baseline, as a share of the face's height. */
  const shadeAt = (baseline - 17 - TOP) / (baseline - TOP)
  const face = (n: '' | '2') => <linearGradient id={`${id}-face${n}`} x1="0" y1={TOP} x2="0" y2={baseline} gradientUnits="userSpaceOnUse">
    <stop className={`ta-top${n}`} offset="0" />
    <stop className={`ta-mid${n}`} offset={shadeAt} />
    <stop className={`ta-shade${n}`} offset={shadeAt} />
    <stop className={`ta-low${n}`} offset="1" />
  </linearGradient>
  const label = tail ? `${text}${tail}` : text

  return <svg className={`title-art ${className}`} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}
    style={{ '--w': `${width / 100}em`, aspectRatio: `${width} / ${height}` } as CSSProperties}>
    <defs>
      <clipPath id={`${id}-clip`}><use href={word} /></clipPath>
      {face('')}
      {face('2')}
      <linearGradient id={`${id}-sweep`}>
        <stop offset="0" stopColor="#fff" stopOpacity="0" />
        <stop offset=".5" stopColor="#fff" stopOpacity=".75" />
        <stop offset="1" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
    </defs>

    {/* Ink round the face and every step of its depth. */}
    <g className="ta-outline">
      {[0, ...DEPTH].map(i => <use key={i} href={word} {...step(i)} />)}
    </g>
    {/* The far side catches the light behind it: drawn first, so only its outer edge shows. */}
    <use className="ta-rim" href={word} {...step(DEPTH.length)} />
    {/* The depth, farthest step first: a dark half away from the face, a lighter half next to it. */}
    {DEPTH.slice().reverse().map(i => <use key={i} className={i > 4 ? 'ta-far' : 'ta-near'} href={word} {...step(i)} />)}
    <use className="ta-face-ink" href={word} />

    {/* The words themselves, in the bevel's light colour. The face is laid over them a little down
        and to the right, so the light shows only along the top-left edges. */}
    <g className="ta-light">
      <text id={`${id}-word`} className="ta-word" x="10" y={baseline} textLength={textLength} lengthAdjust="spacing">{text}{tail && <tspan className="ta-tail">{tail}</tspan>}</text>
    </g>
    <g clipPath={`url(#${id}-clip)`}>
      <use className="ta-face" href={word} x="2.2" y="2.6" style={{ fill: `url(#${id}-face)`, '--tail': `url(#${id}-face2)` } as CSSProperties} />
      <path className="ta-glint" d={glints.map(([x, kind]) => kind === 'pair' ? `${streak(x, 10)}${streak(x + 16, 3.4)}` : streak(x, 8)).join('')} />
      <path className="ta-sweep" d="M40 0h46l-30 112H10Z" style={{ fill: `url(#${id}-sweep)` }} />
    </g>
    <use className="ta-edge" href={word} />

    <g className="ta-sparkles">
      {sparkles.map(([x, y, scale]) => <g key={`${x},${y}`} transform={`translate(${x} ${y}) scale(${scale})`}><path d={SPARKLE} /></g>)}
    </g>
  </svg>
}
