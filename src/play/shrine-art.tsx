import type { CSSProperties } from 'react'

/*
 * The shrine's grounds, drawn like a morning background in an anime: a hall
 * seen through the torii at the end of a stone approach, an autumn grove and
 * a sacred tree in gold and maple orange behind a stone fence, gravel strewn
 * with fallen leaves, long shadows from the low sun and a street in front
 * where the utility pole stands.
 *
 * The drawing uses the torii's own coordinates (its viewBox is 320 × 300 and
 * its feet stand on y = 300), so the gate stands in its gateway; morning.css
 * places this SVG to match. The ground recedes to one vanishing point on the
 * approach. The street is a plain strip under the drawing (.sg-street),
 * pinned to the bottom of the scene, whatever its depth.
 */

const r = (n: number) => Math.round(n * 10) / 10
const r3 = (n: number) => Math.round(n * 1000) / 1000

/** The approach recedes to here; its edges spread from it toward the viewer. */
const VP = 160
const HORIZON = 196
const SPREAD = .42
const edge = (y: number, side: number) => r(VP + side * SPREAD * (y - HORIZON))

/** A scalloped clump of leaves: an ellipse whose rim bulges out in n arcs. */
function clump(cx: number, cy: number, rx: number, ry: number, n: number, turn = 0, round = r) {
  let d = ''
  let px = 0
  let py = 0
  for (let i = 0; i <= n; i++) {
    const a = turn + (i / n) * Math.PI * 2
    const x = cx + Math.cos(a) * rx
    const y = cy + Math.sin(a) * ry
    if (i) {
      const bulge = round(Math.hypot(x - px, y - py) * .62)
      d += `A${bulge} ${bulge} 0 0 1 ${round(x)} ${round(y)}`
    } else d += `M${round(x)} ${round(y)}`
    px = x
    py = y
  }
  return d + 'Z'
}

/** A clump of leaves and its autumn colour: gold (ginkgo), maple orange or ember red. */
type Clump = [cx: number, cy: number, rx: number, ry: number, n: number, tone?: 'gold' | 'maple' | 'ember']

/*
 * Every clump and every cedar crown is drawn once, at unit size, in <defs>,
 * and placed with <use> and a matrix: the page carries a few shapes rather
 * than a hundred. Their colours come in through custom properties, which
 * reach into a <use>, and their strokes keep one width whatever the scale.
 */
const LOBES = [6, 7, 8, 9]
const TIERS = [6, 7, 8, 9]

/** A clump in three hard-edged tones: inked shade at the rim, then the body, then its sunlit top. */
function ClumpShapes() {
  return <>{LOBES.map(n => <g key={n} id={`sg-k${n}`}>
    <path style={{ fill: 'var(--k-shade)', stroke: 'var(--k-ink)', strokeWidth: 'var(--k-ink-w, 1.6px)', strokeLinejoin: 'round' }} vectorEffect="non-scaling-stroke" d={clump(0, 0, 1, 1, n, 0, r3)} />
    <path style={{ fill: 'var(--k-base)' }} d={clump(-.1, -.16, .84, .74, n - 1, .5, r3)} />
    <path style={{ fill: 'var(--k-lit)' }} d={clump(-.28, -.36, .5, .4, Math.max(4, n - 3), 1, r3)} />
  </g>)}</>
}

function CrownShapes() {
  return <>{TIERS.map(t => {
    const c = crown(0, 0, 1, 1, t)
    return <g key={t} id={`sg-cr${t}`}>
      <path style={{ fill: 'var(--cr-base)' }} d={c.outline} />
      <path style={{ fill: 'var(--cr-shade)' }} d={c.shade} />
      <path style={{ fill: 'none', stroke: 'var(--cr-lit)', strokeWidth: 'var(--cr-lit-w)', strokeLinecap: 'round' }} vectorEffect="non-scaling-stroke" d={c.lit} />
      <path style={{ fill: 'none', stroke: 'var(--cr-ink, none)', strokeWidth: '1.1px', strokeLinejoin: 'round' }} vectorEffect="non-scaling-stroke" d={c.outline} />
    </g>
  })}</>
}

const place = (x: number, y: number, sx: number, sy: number) => `matrix(${sx} 0 0 ${sy} ${x} ${y})`

/** Foliage: clumps back to front, each inked against the ones behind it. */
function Foliage({ clumps, kind }: { clumps: Clump[]; kind: string }) {
  return <g className={`sg-leaves sg-leaves--${kind}`}>
    {clumps.map(([x, y, rx, ry, n, tone = 'gold'], i) => <use key={i} className={`k-${tone}`} href={`#sg-k${n}`} transform={place(x, y, rx, ry)} />)}
  </g>
}

/** A cedar's crown: tiers of drooping boughs, narrow at the tip. Lit on its left, the sun's side. */
function crown(cx: number, tip: number, h: number, w: number, tiers: number, round = r3) {
  const step = h / tiers
  const side: Array<[number, number]> = []
  for (let i = 1; i <= tiers; i++) {
    const out = w * (i / tiers) ** .75
    side.push([out, tip + step * i + step * .12], [out * .42, tip + step * i - step * .08])
  }
  side.pop()
  const foot = tip + h + step * .2
  side.push([w * .2, foot])
  const at = ([dx, y]: [number, number], s: number) => `${round(cx + s * dx)} ${round(y)}`
  const right = side.map(p => at(p, 1)).join('L')
  const left = [...side].reverse().map(p => at(p, -1)).join('L')
  let lit = ''
  for (let i = 0; i < side.length - 1; i += 2) {
    const [ox, oy] = side[i]
    const [ix, iy] = i ? side[i - 1] : [0, tip]
    lit += `M${round(cx - ix + w * .05)} ${round(iy + h * .012)}L${round(cx - ox + w * .07)} ${round(oy - h * .006)}`
  }
  return {
    outline: `M${round(cx)} ${round(tip)}L${right}L${left}Z`,
    shade: `M${round(cx)} ${round(tip)}L${right}L${round(cx)} ${round(foot)}Z`,
    lit,
  }
}

type Cedar = [cx: number, tip: number, h: number, w: number, tiers: number]

const crownAt = ([cx, tip, h, w, tiers]: Cedar, i?: number) => <use key={i} href={`#sg-cr${tiers}`} transform={place(cx, tip, w, h)} />

/** The pale grove far behind the hall, too far away for ink. */
function Grove({ trees }: { trees: Cedar[] }) {
  return <g className="sg-grove">{trees.map(crownAt)}</g>
}

/** A nearer cedar, inked, on a tall straight trunk. */
function Cedar({ tree, trunk }: { tree: Cedar; trunk: [x: number, top: number, bottom: number, width: number] }) {
  const [x, top, bottom, width] = trunk
  return <g className="sg-cedar">
    <rect className="sg-bark" x={x - width / 2} y={top} width={width} height={bottom - top} />
    <rect className="sg-bark-shade" x={x + width * .1} y={top} width={width * .4} height={bottom - top} />
    <path className="sg-bark-ink" d={`M${r(x - width / 2)} ${top}V${bottom}M${r(x + width / 2)} ${top}V${bottom}`} />
    {crownAt(tree)}
  </g>
}

/* The far grove: pale with the morning haze, too far away for ink. */
const FAR: Cedar[] = Array.from({ length: 32 }, (_, i) => {
  const x = -300 + i * 23 + ((i * 37) % 11) - 5
  const tip = 46 + ((i * 41) % 9) * 9
  return [x, tip, 214 - tip, 12 + ((i * 13) % 6), 6]
})

/* The sacred tree's crown in autumn, back to front: ginkgo gold with maple through it. */
const CAMPHOR: Clump[] = [
  [-90, -122, 60, 40, 9, 'maple'], [10, -142, 70, 44, 9], [104, -112, 56, 38, 8, 'maple'], [-146, -62, 50, 36, 8],
  [-40, -72, 64, 42, 9, 'ember'], [62, -62, 60, 40, 9], [142, -40, 40, 28, 7, 'maple'], [-104, -2, 54, 34, 8],
  [-12, -12, 58, 36, 9, 'maple'], [84, 8, 50, 30, 8], [-62, 46, 44, 24, 7, 'ember'], [30, 48, 42, 22, 7],
]

/* Low hedges inside the fence, turned red and orange, and the shrubs by the hall. */
const HEDGE_TONES = ['ember', 'maple', 'gold'] as const
const HEDGE: Clump[] = [
  ...Array.from({ length: 13 }, (_, i): Clump => [-290 + i * 27 + ((i * 7) % 5), 283 - ((i * 5) % 3) * 3, 18 + (i % 3) * 2, 15, 7, HEDGE_TONES[(i * 2) % 3]]),
  ...Array.from({ length: 7 }, (_, i): Clump => [276 + i * 26 + ((i * 7) % 5), 283 - ((i * 5) % 3) * 3, 18 + (i % 3) * 2, 15, 7, HEDGE_TONES[(i * 2 + 1) % 3]]),
]
const SHRUBS: Clump[] = [[98, 242, 17, 9, 7, 'maple'], [118, 247, 12, 7, 6], [222, 242, 17, 9, 7, 'maple'], [202, 247, 12, 7, 6], [62, 240, 16, 9, 6, 'ember'], [258, 240, 16, 9, 6, 'ember']]
/** Bright leaves catching the sun on the hedge. */
const GLINTS = [-262, -208, -152, -70, -16, 290, 342, 392].flatMap((x, i) => [[x - 6, 272 + (i % 2) * 2], [x + 3, 268 + (i % 3)], [x + 9, 275], [x - 1, 279]])
/** Fallen leaves on the ground: gold and orange, gathered under the trees and along the approach. */
const FALLEN_GOLD = [[-150, 318], [-96, 334], [-40, 322], [-8, 360], [34, 318], [92, 342], [214, 330], [238, 364], [286, 318], [330, 340], [-210, 352], [-260, 326], [70, 392], [252, 408], [128, 372], [176, 314]]
const FALLEN_ORANGE = [[-130, 350], [-66, 310], [12, 336], [56, 356], [104, 318], [226, 346], [270, 384], [310, 326], [-180, 338], [-230, 366], [44, 404], [196, 396], [150, 330]]
const dots = (pts: number[][]) => pts.map(([x, y]) => `M${x} ${y}h2.2`).join('')

/* The stone approach: rows of slabs between these lines, nearer rows deeper. */
const ROWS = [229, 236, 244, 253, 264, 277, 292, 310, 331, 356, 386, 421, 462]
function slabJoints(from: number, to: number) {
  let d = ''
  for (let i = from; i < to; i++) {
    const [a, b] = [ROWS[i], ROWS[i + 1]]
    d += `M${edge(b, -1)} ${b}H${edge(b, 1)}`
    for (const f of i % 2 ? [.5] : [.33, .67]) {
      const s = f * 2 - 1
      d += `M${r(VP + s * SPREAD * (a - HORIZON))} ${a}L${r(VP + s * SPREAD * (b - HORIZON))} ${b}`
    }
  }
  return d
}
const slabLight = ROWS.slice(1).map(y => `M${r(edge(y, -1) + 2)} ${y + 1.2}H${r(edge(y, 1) - 2)}`).join('')

/* The stone fence (tamagaki) either side of the gate. */
const POSTS_LEFT = Array.from({ length: 24 }, (_, i) => 36 - i * 14)
const POSTS_RIGHT = Array.from({ length: 11 }, (_, i) => 284 + i * 14)
const posts = (xs: number[]) => xs.map(x => `M${x} 275h8v24h-8z`).join('')
const postShade = (xs: number[]) => xs.map(x => `M${x + 5.4} 275h2.6v24h-2.6z`).join('')
const postLight = (xs: number[]) => xs.map(x => `M${x + 1} 276v22`).join('')

/* Leaves let go by the camphor, each on its own loop. */
const FALLING: Array<[x: number, y: number, duration: number, delay: number]> = [[-40, -10, 13, 0], [70, 10, 11, -4], [10, -40, 15, -9], [130, -20, 12, -6], [-100, 20, 14, -2]]

export function ShrineGrounds() {
  return <div className="shrine-grounds" aria-hidden="true">
    <svg className="sg-art" viewBox="-300 -170 720 640">
      <defs>
        <ClumpShapes />
        <CrownShapes />
        <pattern id="sg-gravel" width="24" height="16" patternUnits="userSpaceOnUse">
          <rect width="24" height="16" fill="#ece5d7" />
          <path stroke="#cdbfa8" strokeWidth="1.3" strokeLinecap="round" d="M3 3h.1M15 2h.1M9 9h.1M21 11h.1M4 14h.1M17 7h.1" />
          <path stroke="#fdf9f1" strokeWidth="1.1" strokeLinecap="round" d="M7 5h.1M19 4h.1M12 13h.1M1 9h.1M23 15h.1" />
          <path stroke="#b9ab93" strokeWidth=".9" strokeLinecap="round" d="M11 2h.1M2 7h.1M15 12h.1" />
        </pattern>
        <linearGradient id="sg-haze" x1="0" y1="204" x2="0" y2="306" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#f8f3ea" stopOpacity=".95" />
          <stop offset="1" stopColor="#f8f3ea" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="sg-mist" x1="0" y1="150" x2="0" y2="232" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fffaf2" stopOpacity="0" />
          <stop offset=".62" stopColor="#fffaf2" stopOpacity=".92" />
          <stop offset="1" stopColor="#fffaf2" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="sg-mist-low" x1="0" y1="204" x2="0" y2="250" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fffaf2" stopOpacity="0" />
          <stop offset=".5" stopColor="#fffaf2" stopOpacity=".7" />
          <stop offset="1" stopColor="#fffaf2" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="sg-ray" x1="-120" y1="-170" x2="200" y2="300" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fff6dc" stopOpacity=".75" />
          <stop offset="1" stopColor="#fff6dc" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="sg-cast">
          <stop offset="0" stopColor="#5a4e7d" stopOpacity=".34" />
          <stop offset="1" stopColor="#5a4e7d" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* The ground: gravel fading into the haze toward the hall, the stone approach on it. */}
      <rect x="-300" y="204" width="720" height="266" fill="url(#sg-gravel)" />
      <rect x="-300" y="204" width="720" height="102" fill="url(#sg-haze)" />
      <path className="sg-kerb" d={`M${edge(229, -1.14)} 229H${edge(229, 1.14)}L${edge(470, 1.14)} 470H${edge(470, -1.14)}Z`} />
      <path className="sg-slab" d={`M${edge(229, -1)} 229H${edge(229, 1)}L${edge(470, 1)} 470H${edge(470, -1)}Z`} />
      <path className="sg-slab-light" d={slabLight} />
      <path className="sg-joint sg-joint--far" d={slabJoints(0, 6)} />
      <path className="sg-joint" d={slabJoints(6, ROWS.length - 1)} />
      <path className="sg-fallen sg-fallen--gold" d={dots(FALLEN_GOLD)} />
      <path className="sg-fallen sg-fallen--orange" d={dots(FALLEN_ORANGE)} />

      {/* Shadows on the ground: the gate's posts, long in the low sun, the fence, and the canopy's dappled shade. */}
      <g className="sg-cast">
        <path d="M60 299L86 303L244 328L238 316Z" />
        <path d="M238 299L264 303L420 328L416 316Z" />
        <path d="M-300 299H56V305H-300ZM264 299H420V305H264Z" />
        <ellipse cx="-70" cy="344" rx="120" ry="16" />
        <ellipse cx="20" cy="376" rx="76" ry="12" />
        <ellipse cx="-170" cy="372" rx="96" ry="14" />
      </g>
      <g className="sg-sunspot">
        <ellipse cx="150" cy="348" rx="16" ry="3.6" />
        <ellipse cx="196" cy="331" rx="10" ry="2.6" />
        <ellipse cx="118" cy="398" rx="22" ry="5" />
        <ellipse cx="-40" cy="350" rx="14" ry="3" />
      </g>

      {/* The grove far behind the hall, pale in the haze. */}
      <Grove trees={FAR} />
      <rect x="-300" y="150" width="720" height="82" fill="url(#sg-mist)" />

      {/* Nearer trees on tall straight trunks, gone gold like larches. */}
      <Cedar tree={[-104, -80, 196, 44, 8]} trunk={[-104, 104, 262, 10]} />
      <Cedar tree={[98, 22, 136, 30, 7]} trunk={[98, 150, 238, 6]} />
      <Cedar tree={[224, -24, 166, 36, 8]} trunk={[224, 134, 238, 8]} />
      <Cedar tree={[318, -130, 246, 50, 9]} trunk={[318, 106, 268, 12]} />
      <rect x="-300" y="204" width="720" height="46" fill="url(#sg-mist-low)" />

      {/* The hall at the end of the approach: a copper roof gone green, a curved gable over the door. */}
      <g className="sg-hall">
        <path className="sg-cast-soft" d="M100 221H220L230 231H90Z" />
        <path className="sg-stone" d="M106 213H214V222H106ZM146 222H174V225H146ZM142 225H178V228H142ZM138 228H182V231H138Z" />
        <path className="sg-stone-shade" d="M196 213H214V222H196ZM168 222H174V225H168ZM171 225H178V228H171ZM174 228H182V231H174Z" />
        <path className="sg-stone-light" d="M107 213.9H194M147 222.9H166M143 225.9H169M139 228.9H172" />
        <path className="sg-stone-ink" d="M106 213H214V222H106ZM146 222V225M174 222V225M142 225H178M142 225V228M178 225V228M138 228H182V231H138Z" />
        <path className="sg-wall" d="M112 172H208V213H112Z" />
        <path className="sg-lattice" d="M119 177V211M124 177V211M129 177V211M191 177V211M196 177V211M201 177V211M115 184H136M115 191H136M115 198H136M115 205H136M184 184H205M184 191H205M184 198H205M184 205H205" />
        <path className="sg-inside" d="M141 176H179V213H141Z" />
        <path className="sg-gold-line" d="M146 198H174M146 202H174" />
        <path className="sg-curtain" d="M141 176H179V183Q170 185 160 183Q150 185 141 183Z" />
        <path className="sg-curtain-band" d="M141 176H179V178.6H141Z" />
        <path className="sg-red" d="M110 172H115V213H110ZM136 172H141V213H136ZM179 172H184V213H179ZM205 172H210V213H205ZM106 166H214V172H106Z" />
        <path className="sg-red-shade" d="M113 172H115V213H113ZM139 172H141V213H139ZM182 172H184V213H182ZM208 172H210V213H208ZM106 170H214V172H106Z" />
        <path className="sg-hall-ink" d="M110 172V213M115 172V213M136 172V213M141 172V213M179 172V213M184 172V213M205 172V213M210 172V213M106 166H214V172H106Z" />
        <path className="sg-rope" d="M139 180Q160 190 181 180" />
        <path className="sg-rope-twist" d="M139 180Q160 190 181 180" />
        <path className="sg-shide" d="M150 185l-2 3 3 1-2 3 3 1M160 186.5l-2 3 3 1-2 3 3 1M170 185l-2 3 3 1-2 3 3 1" />
        <path className="sg-bell-rope" d="M160 184V206" />
        <circle className="sg-bell" cx="160" cy="183" r="2.6" />
        <path className="sg-wood" d="M149 205H171V213H149Z" />
        <path className="sg-wood-line" d="M151 207.5H169M151 210H169" />
        <path className="sg-eave" d="M94 159Q160 169 226 159L214 166H106Z" />
        <path className="sg-rafters" d="M110 161.6v3M118 162.6v3M126 163.3v3M194 163.3v3M202 162.6v3M210 161.6v3" />
        <path className="sg-gable" d="M143 157Q160 149 177 157V166H143Z" />
        <path className="sg-gold-line" d="M155 158.6Q160 155.6 165 158.6" />
        <path className="sg-roof" d="M114 135L130 116H190L206 135Z" />
        <path className="sg-roof-shade" d="M160 116H190L206 135H160Z" />
        <path className="sg-roof" d="M82 153Q100 152 112 134H208Q220 152 238 153Q228 160 214 160Q190 158 177 156Q168 148 160 148Q152 148 143 156Q130 158 106 160Q92 160 82 153Z" />
        <path className="sg-roof-shade" d="M160 134H208Q220 152 238 153Q228 160 214 160Q190 158 177 156Q168 148 160 148Z" />
        <path className="sg-roof-seam" d="M122 138L114 157M134 136L128 158M146 135L142 153M174 135L178 153M186 136L192 158M198 138L206 157M140 120L134 134M150 118L147 134M170 118L173 134M180 120L186 134" />
        <path className="sg-roof-light" d="M84 152.4Q100 151.4 111.4 134.6M107 159.2Q130 157.2 142.6 155.2M114.8 134.4L130.4 116.6" />
        <path className="sg-ridge" d="M126 113H194V117H126ZM121 110H128V117H121ZM192 110H199V117H192Z" />
        <path className="sg-roof-ink" d="M114 135L130 116H190L206 135M82 153Q100 152 112 134H208Q220 152 238 153Q228 160 214 160Q190 158 177 156Q168 148 160 148Q152 148 143 156Q130 158 106 160Q92 160 82 153ZM126 113H194V117H126ZM121 110H128V117H121ZM192 110H199V117H192Z" />
      </g>
      <g className="sg-small-lanterns">
        <path className="sg-stone" d="M130 236H138V240H130ZM132.8 229H135.2V236H132.8ZM131 223H137V229H131ZM128.6 223L134 218.6L139.4 223ZM182 236H190V240H182ZM184.8 229H187.2V236H184.8ZM183 223H189V229H183ZM180.6 223L186 218.6L191.4 223Z" />
        <path className="sg-stone-shade" d="M135.5 236H138V240H135.5ZM135 223H137V229H135ZM187.5 236H190V240H187.5ZM187 223H189V229H187Z" />
        <path className="sg-stone-ink" d="M130 236H138V240H130ZM132.8 229V236M135.2 229V236M131 223H137V229H131ZM128.6 223L134 218.6L139.4 223ZM182 236H190V240H182ZM184.8 229V236M187.2 229V236M183 223H189V229H183ZM180.6 223L186 218.6L191.4 223Z" />
      </g>
      <Foliage clumps={SHRUBS} kind="shrub" />

      {/* The sacred tree: a thick old trunk with a shimenawa round it, its autumn crown over the gate. */}
      <g className="sg-camphor">
        <path className="sg-trunk" d="M-30 302C-17 296-12 280-11 252L-8 122C-7 96-11 76-26 50L-58-6L-42-14L-12 34C-4 48 2 54 7 54C12 42 22 20 40-30L56-24C40 18 28 62 26 104L27 252C29 282 36 296 48 302Z" />
        <path className="sg-trunk-shade" d="M12 104C16 70 26 34 44-28L56-24C40 18 28 62 26 104L27 252C29 282 36 296 48 302H14C16 290 15 270 15 252Z" />
        <path className="sg-trunk-light" d="M-9 250L-6.4 124C-5.6 98-9.2 78-23.6 52L-53-3" />
        <path className="sg-bark-line" d="M-1 240C1 210-2 180 1 150M6 262C8 230 5 200 8 168M-4 120C-2 100-6 84-14 70M2 96C1 80 4 70 9 60M18 230C20 200 18 170 21 140" />
        <path className="sg-moss" d="M-22 296q6-6 12 0q5-4 10 0M30 292q5-5 10 0" />
        <path className="sg-trunk-ink" d="M-30 302C-17 296-12 280-11 252L-8 122C-7 96-11 76-26 50L-58-6L-42-14L-12 34C-4 48 2 54 7 54C12 42 22 20 40-30L56-24C40 18 28 62 26 104L27 252C29 282 36 296 48 302" />
        <path className="sg-rope sg-rope--thick" d="M-11 176Q8 190 27 176" />
        <path className="sg-rope-twist sg-rope--thick" d="M-11 176Q8 190 27 176" />
        <path className="sg-shide" d="M-1 184l-3 4 4 1-3 4 4 1-3 4M9 186.5l-3 4 4 1-3 4 4 1-3 4M19 184l-3 4 4 1-3 4 4 1-3 4" />
      </g>
      <Foliage clumps={CAMPHOR} kind="camphor" />

      {/* Shafts of sun through the leaves. */}
      <g className="sg-rays">
        <path d="M-70-170H-34L250 300H186Z" />
        <path d="M-136-170H-116L116 300H80Z" />
        <path d="M18-170H32L340 300H306Z" />
      </g>
      {FALLING.map(([x, y, d, at], i) => <g key={i} transform={`translate(${x} ${y})`}>
        <path className={`sg-leaf${i % 2 ? ' sg-leaf--gold' : ''}`} style={{ '--d': `${d}s`, '--at': `${at}s` } as CSSProperties} d="M0-4.4L1.2-1.8L4-2.6L2.6 0L4.2 1.8L1 1.6L.4 4.2H-.4L-1 1.6L-4.2 1.8L-2.6 0L-4-2.6L-1.2-1.8Z" />
      </g>)}

      {/* Autumn hedges behind the stone fence, then the fence itself. */}
      <Foliage clumps={HEDGE} kind="hedge" />
      <path className="sg-glint" d={GLINTS.map(([x, y]) => `M${x} ${y}h.1`).join('')} />
      <g className="sg-fence">
        <path className="sg-stone" d={`${posts(POSTS_LEFT)}${posts(POSTS_RIGHT)}M-300 268H58V275H-300ZM264 268H420V275H264ZM-300 298H58V302H-300ZM264 298H420V302H264ZM46 262H58V302H46ZM264 262H276V302H264Z`} />
        <path className="sg-stone-shade" d={`${postShade(POSTS_LEFT)}${postShade(POSTS_RIGHT)}M-300 273H58V275H-300ZM264 273H420V275H264ZM54 262H58V302H54ZM272 262H276V302H272Z`} />
        <path className="sg-stone-light" d={`${postLight(POSTS_LEFT)}${postLight(POSTS_RIGHT)}M-300 268.9H54M264 268.9H420M47 263V300M265 263V300`} />
        <path className="sg-stone" d="M44 259H60V263H44ZM262 259H278V263H262Z" />
        <path className="sg-stone-ink" d={`${posts(POSTS_LEFT)}${posts(POSTS_RIGHT)}M-300 268H58V275H-300ZM264 268H420V275H264ZM46 262H58V302H46ZM264 262H276V302H264ZM44 259H60V263H44ZM262 259H278V263H262Z`} />
      </g>
    </svg>
    <div className="sg-street" />
  </div>
}
