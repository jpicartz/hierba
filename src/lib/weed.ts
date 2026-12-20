/**
 * The weed is drawn from real data, with three rules:
 *   time grows the stem, work grows leaves, rest grows roots.
 * Nothing ever removes growth. A bad swelling day makes it droop, never die.
 * Positions are seeded per leaf index, so leaf 7 is always in the same place.
 */

export interface WeedInput {
  day: number
  fullDays: number
  heldDays: number
  gatesPassed: number
  todayProgress: number // 0..1
  wilting: boolean
}

export interface Pt { x: number; y: number }
export interface Leaf { x: number; y: number; angle: number; length: number; width: number; light: boolean; index: number }
export interface Root { d: string; index: number }
export interface Knot { x: number; y: number; passed: boolean }

export interface WeedShape {
  stem: string
  stemWidth: number
  leaves: Leaf[]
  roots: Root[]
  knots: Knot[]
  tip: Pt
  petals: number
  bloom: boolean
  rootDepth: number
}

export const GROUND_Y = 200
const CX = 100
const MAX_LEAVES = 44
const GATE_FRACTIONS = [0.3, 0.5, 0.7, 0.88]

function rand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

export function stemHeight(day: number): number {
  return 46 + 134 * Math.min(1, Math.sqrt(Math.max(0, day) / 365))
}

function stemPoint(t: number, h: number, wilting: boolean): Pt {
  const sway = Math.sin(t * Math.PI * 1.4 + 0.6) * 7 * t
  const droop = wilting ? t * t * t * 22 : 0
  const sag = wilting ? t * t * t * 14 : 0
  return { x: CX + sway + droop, y: GROUND_Y - t * h + sag }
}

export function buildWeed(input: WeedInput): WeedShape {
  const h = stemHeight(input.day)
  const n = 24
  const pts = Array.from({ length: n + 1 }, (_, i) => stemPoint(i / n, h, input.wilting))
  const stem = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')

  const leafCount = Math.min(MAX_LEAVES, input.fullDays)
  // Two seed leaves from day 0, so the plant is never bare.
  const base = stemPoint(0.14, h, input.wilting)
  const leaves: Leaf[] = [
    { x: base.x, y: base.y, angle: -18 + (input.wilting ? 20 : 0), length: 11, width: 4.5, light: true, index: -1 },
    { x: base.x, y: base.y, angle: -162 - (input.wilting ? 20 : 0), length: 11, width: 4.5, light: true, index: -2 },
  ]
  for (let i = 0; i < leafCount; i++) {
    const f = 0.1 + 0.78 * ((i * 0.618034) % 1)
    const p = stemPoint(f, h, input.wilting)
    const side = i % 2 === 0 ? 1 : -1
    const lift = 25 + rand(i + 3) * 25
    const angle = side === 1 ? -lift : -(180 - lift)
    const droopExtra = input.wilting ? side * 28 : 0
    leaves.push({
      x: p.x,
      y: p.y,
      angle: angle + droopExtra,
      length: 13 + rand(i + 11) * 9 + Math.min(6, input.day / 60),
      width: 4 + rand(i + 19) * 2.5,
      light: rand(i + 29) > 0.55,
      index: i,
    })
  }

  const rootCount = Math.min(7, 1 + Math.floor(input.heldDays / 3))
  const totalLen = 8 + Math.min(70, input.heldDays * 2.2)
  const roots: Root[] = []
  for (let i = 0; i < rootCount; i++) {
    const spread = (i - (rootCount - 1) / 2) * 11 + (rand(i + 41) - 0.5) * 6
    const len = totalLen * (0.55 + rand(i + 47) * 0.45) * (i === Math.floor(rootCount / 2) ? 1.1 : 1)
    const x0 = CX + (rand(i + 53) - 0.5) * 4
    const y0 = GROUND_Y + 3
    const x1 = x0 + spread * 0.4
    const y1 = y0 + len * 0.45
    const x2 = x0 + spread
    const y2 = y0 + len
    roots.push({ d: `M${x0.toFixed(1)} ${y0} Q${x1.toFixed(1)} ${y1.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`, index: i })
  }

  const knots: Knot[] = GATE_FRACTIONS.map((f, i) => {
    const p = stemPoint(f, h, input.wilting)
    return { x: p.x, y: p.y, passed: i < input.gatesPassed }
  })

  const tip = pts[pts.length - 1]
  const p = Math.max(0, Math.min(1, input.todayProgress))
  return { rootDepth: totalLen, stem, stemWidth: 2.2 + Math.min(2.2, input.day / 120), leaves, roots, knots, tip, petals: Math.round(p * 8), bloom: p >= 1 }
}

/** Almond leaf pointing along +x, base at 0,0. */
export function leafPath(length: number, width: number): string {
  const l = length
  const w = width
  return `M0 0 C${(l * 0.3).toFixed(1)} ${(-w * 1.2).toFixed(1)} ${(l * 0.75).toFixed(1)} ${(-w * 1.1).toFixed(1)} ${l.toFixed(1)} 0 C${(l * 0.7).toFixed(1)} ${(w * 0.9).toFixed(1)} ${(l * 0.3).toFixed(1)} ${(w * 0.9).toFixed(1)} 0 0Z`
}
