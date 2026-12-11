import type { CSSProperties } from 'react'

/*
 * The vending machine drawn like a street corner in an anime background:
 * inked outlines, two-tone cel shading with tinted shadows, a pink rim light
 * from the neon street, glare on the glass, scuffs and stickers, a recycling
 * bin beside it and its light pooled on the wet pavement below.
 *
 * One coordinate system (viewBox 184 × 340) holds the whole machine, so the
 * HTML parts laid over it (the LED button and the drinks in the tray) can be
 * placed in percentages. Everything outside the viewBox (the ground, the
 * reflection, the bin) is decoration and takes no part in the layout.
 */

export const DRINKS = [
  ['#3aa8ff', '#ff5d8f', '#ffd15c', '#7cf0b0', '#ffffff'],
  ['#ff8a4c', '#3a5bff', '#e8f3ff', '#ff4d5e', '#5fe0d0'],
  ['#c8955a', '#7a4a2a', '#ff7a3c', '#e2463a', '#f3d9a8'],
]
/** What stands in each slot: a PET bottle, a can, or a slim bottle-can of coffee. */
const KINDS = [
  ['bottle', 'can', 'bottle', 'can', 'bottle'],
  ['can', 'bottle', 'bottle', 'can', 'can'],
  ['slim', 'can', 'slim', 'can', 'slim'],
] as const
type Kind = (typeof KINDS)[number][number]

const SLOT = 26.8
const column = (i: number) => 14 + SLOT / 2 + i * SLOT
/** The shelf's floor, where the drinks stand. */
const floor = (row: number) => 86 + row * 55
export const isHot = (row: number, i: number) => row === 2 || i > 2

function Sample({ kind, x, y, label }: { kind: Kind; x: number; y: number; label: number }) {
  if (kind === 'bottle') {
    const body = `M${x - 2.8} ${y - 28.6}h5.6c.3 3.4 4.2 4.4 4.2 8.6V${y - 2}q0 2-2 2h-10q-2 0-2-2V${y - 20}c0-4.2 3.9-5.2 4.2-8.6z`
    return <g className="vm-sample">
      <path className="vm-liquid" d={body} />
      <rect className="vm-label" x={x - 7} y={y - 17} width="14" height="9" />
      {label % 2 ? <path className="vm-mark" d={`M${x - 5} ${y - 10.5}q5-5 10-2`} /> : <circle className="vm-mark-fill" cx={x} cy={y - 12.5} r="2.4" />}
      <path className="vm-shade" d={`M${x + 3} ${y - 24.6}c2.6 1.5 4 2.6 4 4.6V${y - 2}q0 2-2 2h-2z`} />
      <rect className="vm-shine" x={x - 5.3} y={y - 22.5} width="1.4" height="19" />
      <path className="vm-ink" d={body} />
      <rect className="vm-cap" x={x - 2.7} y={y - 33} width="5.4" height="3.6" rx=".7" />
      <path className="vm-ink-thin" d={`M${x - 3.1} ${y - 29.4}h6.2M${x - 5} ${y - 2.6}h10`} />
    </g>
  }
  if (kind === 'can') {
    return <g className="vm-sample">
      <rect className="vm-label" x={x - 6.5} y={y - 22.5} width="13" height="21" />
      {label % 2 ? <rect className="vm-mark-fill" x={x - 6.5} y={y - 16} width="13" height="3.4" /> : <path className="vm-mark" d={`M${x - 6.5} ${y - 7}l13-9`} />}
      <rect className="vm-shade" x={x + 2.4} y={y - 22.5} width="4.1" height="21" />
      <rect className="vm-shine" x={x - 4.8} y={y - 20.5} width="1.3" height="17" />
      <rect className="vm-metal" x={x - 6} y={y - 24} width="12" height="2.2" rx="1" />
      <rect className="vm-metal" x={x - 6} y={y - 2.2} width="12" height="2.2" rx="1" />
      <rect className="vm-ink" x={x - 6.5} y={y - 24} width="13" height="24" rx="1.4" />
    </g>
  }
  const body = `M${x - 2.3} ${y - 27}h4.6l2.7 4.6V${y - 1.4}q0 1.4-1.4 1.4h-7.2q-1.4 0-1.4-1.4V${y - 22.4}z`
  return <g className="vm-sample">
    <path className="vm-label" d={body} />
    <rect className="vm-band" x={x - 5} y={y - 15} width="10" height="5.5" />
    <path className="vm-shade" d={`M${x + 1.8} ${y - 23.6}l3.2 1.2V${y - 1.4}q0 1.4-1.4 1.4h-1.8z`} />
    <rect className="vm-shine" x={x - 3.7} y={y - 21} width="1.2" height="18" />
    <path className="vm-ink" d={body} />
    <rect className="vm-metal vm-ink-thin" x={x - 2.5} y={y - 30} width="5" height="3.2" rx=".6" />
  </g>
}

/** The machine itself, drinks and all: drawn once and mirrored again in the puddle. */
function Machine({ pressed }: { pressed: string | null }) {
  return <g>
    {/* The side, turned away from the machine's own light. */}
    <path className="vm-side" d="M158 4 176 10V328L158 334Z" />
    <path className="vm-side-lit" d="M158 4 176 10V62L158 60Z" />
    <path className="vm-ink-thin" d="M167 7.2V331" />
    <path className="vm-sticker" d="M161 150 172 153.4V170L161 167Z" />
    <circle className="vm-sticker-mark" cx="166.5" cy="160" r="3" />
    <path className="vm-scuff" d="M162 230l9 4M163 240l6 2.2M160 300l14 5" />
    <path className="vm-grime" d="M158 300 176 302V328L158 334Z" />

    {/* The front, lit by its own window. */}
    <rect className="vm-front" x="4" y="4" width="154" height="330" />
    <rect className="vm-front-shade" x="150" y="4" width="8" height="330" />
    <rect className="vm-front-shade" x="4" y="214" width="154" height="7" />
    <rect className="vm-grime" x="4" y="296" width="154" height="38" />

    {/* The lit header. */}
    <g className="vm-header">
      <rect className="vm-header-panel" x="10" y="10" width="142" height="28" rx="1.5" />
      <path className="vm-wave" d="M10 30c18-9 34 4 54-3s38-12 56-4 22 2 32-1V38H10Z" />
      <path className="vm-wave-line" d="M10 26c20-8 36 2 56-4s36-9 54-3 20 1 32-2" />
      <g className="vm-bubbles"><circle cx="118" cy="17" r="2.2" /><circle cx="128" cy="22" r="1.4" /><circle cx="138" cy="15" r="2.8" /><circle cx="146" cy="24" r="1.1" /><circle cx="110" cy="25" r="1" /></g>
      <text className="vm-logo" x="18" y="27">DRINK</text>
      <text className="vm-logo-small" x="19.5" y="33.5">COLD &amp; HOT</text>
      <rect className="vm-ink" x="10" y="10" width="142" height="28" rx="1.5" />
    </g>

    {/* The window: three shelves behind the glass. */}
    <rect className="vm-window" x="10" y="44" width="142" height="170" />
    <rect className="vm-tube" x="12" y="45" width="138" height="1.6" rx=".8" />
    {DRINKS.map((row, r) => <g className="vm-shelf" key={r}>
      <rect className="vm-shelf-wall" x="12" y={floor(r) - 36} width="138" height="36" />
      {row.map((color, i) => <g className="vm-drink" key={i} data-drink={`${r}-${i}`} style={{ '--c': color } as CSSProperties}>
        <rect className="vm-hit" x={column(i) - SLOT / 2} y={floor(r) - 38} width={SLOT} height="52" />
        <ellipse className="vm-contact" cx={column(i)} cy={floor(r)} rx="7" ry="1.2" />
        <Sample kind={KINDS[r][i]} x={column(i)} y={floor(r)} label={r + i} />
      </g>)}
      <rect className="vm-lip" x="12" y={floor(r)} width="138" height="2.4" />
      <rect className="vm-rail" x="12" y={floor(r) + 2.4} width="138" height="11.6" />
      {row.map((_, i) => <g key={i} data-drink={`${r}-${i}`} className="vm-drink-ui">
        <rect className="vm-price" x={column(i) - 6} y={floor(r) + 3.6} width="12" height="5" rx=".6" />
        <text className="vm-price-text" x={column(i)} y={floor(r) + 7.4}>130</text>
        <rect className={`vm-button ${isHot(r, i) ? 'hot' : 'cold'}${pressed === `${r}-${i}` ? ' is-pressed' : ''}`} x={column(i) - 5} y={floor(r) + 9.6} width="10" height="3.6" rx="1.6" />
      </g>)}
    </g>)}
    <g className="vm-glass">
      <path className="vm-glare" d="M98 44h24L62 214H38Z" />
      <path className="vm-glare vm-glare--thin" d="M132 44h6L78 214h-6Z" />
      <rect className="vm-glass-edge" x="11" y="45" width="140" height="168" />
    </g>
    <rect className="vm-frame" x="10" y="44" width="142" height="170" />

    {/* Cold and hot. */}
    <rect className="vm-tag cold" x="14" y="217" width="44" height="9" rx="1" />
    <text className="vm-tag-text" x="36" y="223.9" lang="ja">つめた〜い</text>
    <rect className="vm-tag hot" x="104" y="217" width="44" height="9" rx="1" />
    <text className="vm-tag-text" x="126" y="223.9" lang="ja">あったか〜い</text>

    {/* The panel: card reader, the lottery display, money in and change out. */}
    <rect className="vm-panel" x="10" y="230" width="142" height="60" rx="1.5" />
    <rect className="vm-reader" x="16" y="236" width="30" height="26" rx="3" />
    <circle className="vm-reader-ring" cx="31" cy="249" r="8.5" />
    <text className="vm-reader-text" x="31" y="251.6">IC</text>
    <text className="vm-tiny" x="31" y="268.5">TOUCH</text>
    <g className="vm-speaker">{[0, 1, 2, 3, 4].map(c => [0, 1, 2].map(r => <circle key={`${c}${r}`} cx={21 + c * 5} cy={275 + r * 4.5} r="1" />))}</g>
    <rect className="vm-led-bezel" x="54" y="234" width="56" height="22" rx="2" />
    <rect className="vm-sticker-gold" x="58" y="262" width="48" height="10" rx="1.5" />
    <text className="vm-sticker-text" x="82" y="269">7777 = 1 FREE</text>
    <text className="vm-tiny" x="82" y="283">LUCKY DRAW</text>
    <rect className="vm-money" x="116" y="234" width="32" height="52" rx="2" />
    <rect className="vm-slot" x="121" y="240" width="2.4" height="13" rx="1" />
    <text className="vm-tiny vm-tiny--start" x="126" y="249">COIN</text>
    <rect className="vm-slot" x="120" y="259" width="24" height="3" rx="1.2" />
    <circle className="vm-ready" cx="141" cy="255.5" r="1.3" />
    <circle className="vm-return" cx="141" cy="245" r="3.4" />
    <rect className="vm-change" x="121" y="268" width="22" height="13" rx="2.5" />
    <path className="vm-ink-thin" d="M121 272h22" />
    <path className="vm-scuff" d="M20 297l10-2M140 312l8 3M60 288l12 1" />

    {/* Where the drinks come out. */}
    <rect className="vm-outlet" x="24" y="296" width="114" height="24" rx="3" />
    <path className="vm-flap" d="M26 297.5h110v9c-36 3-74 3-110 0Z" />
    <path className="vm-flap-shine" d="M30 299.5h46" />
    <text className="vm-tiny vm-tiny--light" x="79" y="304.6">PUSH</text>
    <path className="vm-arrow" d="M88.5 301.6h4l-2 2.6Z" />
    <rect className="vm-kick" x="4" y="324" width="154" height="10" />
    <path className="vm-vents" d="M20 327v4M26 327v4M32 327v4M38 327v4M44 327v4M50 327v4M112 327v4M118 327v4M124 327v4M130 327v4M136 327v4M142 327v4" />

    <path className="vm-rim" d="M4.9 8V330" />
    <path className="vm-rim vm-rim--top" d="M8 4.9H150" />
    <path className="vm-outline" d="M4 4H158L176 10V328L158 334H4Z" />
    <path className="vm-ink" d="M158 4V334" />
  </g>
}

/** A recycling bin, the vending machine's constant companion. */
function Bin() {
  return <g className="vm-bin">
    <path className="vm-bin-side" d="M226 276l6 2v54l-6 2Z" />
    <rect className="vm-bin-body" x="186" y="276" width="40" height="58" rx="2" />
    <rect className="vm-bin-shade" x="218" y="276" width="8" height="58" />
    <rect className="vm-bin-label" x="190" y="296" width="32" height="12" />
    <text className="vm-tiny vm-tiny--dark" x="198" y="304.2">CANS</text>
    <text className="vm-tiny vm-tiny--dark" x="214" y="304.2">PET</text>
    <path className="vm-ink-thin" d="M206 296v12" />
    <circle className="vm-bin-hole" cx="197" cy="285" r="4.6" />
    <circle className="vm-bin-hole" cx="215" cy="285" r="4.6" />
    <path className="vm-rim vm-rim--top" d="M186.9 279V331" />
    <path className="vm-outline" d="M188 276H226L232 278V332L226 334H186V278Q186 276 188 276Z" />
    <g className="vm-litter">
      <rect className="vm-litter-can" x="234" y="327.5" width="12" height="6" rx="1.5" transform="rotate(-8 240 330)" />
      <path className="vm-ink-thin" d="M236 329v4" transform="rotate(-8 240 330)" />
    </g>
  </g>
}

/** Moths that circle the light, as they do on any summer night. */
function Moths() {
  return <g className="vm-moths">
    {[[52, 2], [132, -4], [96, -10]].map(([x, y], i) => <g key={i} className="vm-moth" style={{ '--i': i } as CSSProperties}>
      <g transform={`translate(${x} ${y})`}><path d="M0 0c-3-3-5-1-4 1s3 1 4-1Zm0 0c3-3 5-1 4 1s-3 1-4-1Z" /></g>
    </g>)}
  </g>
}

export function VendingArt({ pressed }: { pressed: string | null }) {
  return <svg className="vending-art" viewBox="0 0 184 340" aria-hidden="true">
    <defs>
      <linearGradient id="vm-header-light" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6fe2ff" /><stop offset="1" stopColor="#2a6dff" /></linearGradient>
      <linearGradient id="vm-wall-light" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#d4e3fb" /></linearGradient>
      <linearGradient id="vm-ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#120f2a" stopOpacity=".95" /><stop offset="1" stopColor="#120f2a" stopOpacity="0" /></linearGradient>
      <radialGradient id="vm-pool"><stop offset="0" stopColor="#9fd4ff" stopOpacity=".55" /><stop offset="1" stopColor="#9fd4ff" stopOpacity="0" /></radialGradient>
      <linearGradient id="vm-streak" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="1" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
      <linearGradient id="vm-edges" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".25" stopColor="#fff" /><stop offset=".75" stopColor="#fff" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
      <mask id="vm-ground-mask" maskUnits="userSpaceOnUse" x="-80" y="326" width="344" height="60"><rect x="-80" y="326" width="344" height="60" fill="url(#vm-edges)" /></mask>
      <filter id="vm-bloom" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="9" /></filter>
      <filter id="vm-soft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.1" /></filter>
      <filter id="vm-grain" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="7" />
        <feColorMatrix values="0 0 0 0 .1  0 0 0 0 .08  0 0 0 0 .22  1.4 0 0 0 -.62" />
        <feComposite in2="SourceGraphic" operator="in" />
      </filter>
      <clipPath id="vm-body"><path d="M4 4H158L176 10V328L158 334H4Z" /></clipPath>
    </defs>

    {/* Light thrown round the machine, and the pavement it stands on. */}
    <rect className="vm-aura" x="0" y="0" width="160" height="330" filter="url(#vm-bloom)" />
    <g className="vm-street" mask="url(#vm-ground-mask)">
      <rect x="-80" y="333" width="344" height="46" fill="url(#vm-ground)" />
      <ellipse cx="90" cy="340" rx="128" ry="16" fill="url(#vm-pool)" />
    </g>
    {/* Its reflection, smeared into streaks the way wet pavement paints it. */}
    <g className="vm-reflection" filter="url(#vm-soft)">
      <rect className="vm-streak vm-streak--window" x="12" y="335" width="138" height="44" />
      <rect className="vm-streak vm-streak--side" x="158" y="335" width="18" height="30" />
      <rect className="vm-streak vm-streak--bin" x="186" y="335" width="40" height="24" />
      {DRINKS[0].map((color, i) => <rect key={i} className="vm-streak vm-streak--drink" x={column(i) - 3} y="338" width="6" height="34" style={{ '--c': color } as CSSProperties} />)}
    </g>
    <path className="vm-ripples" d="M-30 340h60m24 0h70m30 0h60M-10 347h44m20 0h90m26 0h50M10 355h70m30 0h56M30 364h40m28 0h52" />
    <ellipse className="vm-contact-shadow" cx="92" cy="334.5" rx="96" ry="2.6" />

    <Machine pressed={pressed} />
    <rect className="vm-grain" x="4" y="4" width="172" height="330" clipPath="url(#vm-body)" filter="url(#vm-grain)" />
    <Bin />
    <Moths />
  </svg>
}
