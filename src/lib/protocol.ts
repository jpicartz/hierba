import type { ClearanceId, Clearances } from './clearances'
import type { Lang } from './i18n'

/**
 * The locked-phase knee block, taken from the recovery plan (brief §3, "Daily knee work").
 * Rep counts are starting values, not prescriptions: match them to what the surgeon said.
 * Anything marked needsClearance stays off until it is switched on in Settings.
 */
export type StepKind = 'reps' | 'holds' | 'timer' | 'footCheck'

export interface Step {
  id: string
  kind: StepKind
  name: Record<Lang, string>
  cue: Record<Lang, string>
  reps?: number
  /** Seconds per rep for 'reps', seconds held for 'holds', total seconds for 'timer'. */
  seconds?: number
  restSeconds?: number
  needsClearance?: ClearanceId
  /** Only in these block numbers (1-based). Foot check is 3 times a day. */
  onlyInBlocks?: number[]
}

export const BLOCKS_PER_DAY = 5

export const LOCKED_STEPS: Step[] = [
  {
    id: 'ankle',
    kind: 'reps',
    name: { en: 'Ankle pumps', es: 'Bombeos de tobillo' },
    cue: { en: 'Point, then pull your toes toward you. Slow and full range.', es: 'Apunta y luego jala los dedos hacia ti. Lento y completo.' },
    reps: 30,
    seconds: 2,
  },
  {
    id: 'toes',
    kind: 'reps',
    name: { en: 'Toe curls', es: 'Mover los dedos' },
    cue: { en: 'Curl and spread your toes.', es: 'Encoge y abre los dedos.' },
    reps: 15,
    seconds: 1.5,
  },
  {
    // The surgeon set no strict count ("throughout the day"), so quad and hamstring match the ankle pumps.
    id: 'quad',
    kind: 'reps',
    name: { en: 'Quad squeezes', es: 'Contracción de cuádriceps' },
    cue: { en: 'Tighten the front of your thigh on each number, then let go. Brace on, leg straight.', es: 'Aprieta el frente del muslo en cada número y suelta. Con el brace, pierna recta.' },
    reps: 30,
    seconds: 4,
    needsClearance: 'squeezes',
  },
  {
    id: 'hamstring',
    kind: 'reps',
    name: { en: 'Hamstring squeezes', es: 'Contracción de isquiotibiales' },
    cue: { en: 'Tighten the back of your thigh on each number, then let go. Brace on, leg straight, no bending.', es: 'Aprieta la parte de atrás del muslo en cada número y suelta. Con el brace, pierna recta, sin doblar.' },
    reps: 30,
    seconds: 4,
    needsClearance: 'hamstring',
  },
  {
    id: 'glute',
    kind: 'holds',
    name: { en: 'Glute squeezes', es: 'Contracción de glúteos' },
    cue: { en: 'Squeeze both glutes together.', es: 'Aprieta ambos glúteos.' },
    reps: 10,
    seconds: 5,
    restSeconds: 3,
    needsClearance: 'squeezes',
  },
  {
    id: 'slr',
    kind: 'reps',
    name: { en: 'Straight-leg raises', es: 'Elevación de pierna recta' },
    cue: { en: 'Quad tight first, then lift. In the brace.', es: 'Primero aprieta el cuádriceps, luego sube. Con el brace.' },
    reps: 10,
    seconds: 4,
    needsClearance: 'slr',
  },
  {
    id: 'elevate',
    kind: 'timer',
    name: { en: 'Elevate', es: 'Elevar la pierna' },
    cue: { en: 'Support under the calf and heel. Never only under the knee.', es: 'Apoyo bajo la pantorrilla y el talón. Nunca solo bajo la rodilla.' },
    seconds: 15 * 60,
  },
  {
    id: 'foot',
    kind: 'footCheck',
    name: { en: 'Foot check', es: 'Revisión del pie' },
    cue: { en: 'Look and feel. Answer honestly.', es: 'Mira y siente. Responde con honestidad.' },
    onlyInBlocks: [1, 3, 5],
  },
]

export interface FootQuestion {
  id: string
  q: Record<Lang, string>
}

/** Every question is phrased so "yes" is the normal answer. Any "no" opens the danger signs. */
export const FOOT_CHECK: FootQuestion[] = [
  { id: 'color', q: { en: 'Is the foot its normal color (not pale or blue)?', es: '¿El pie tiene su color normal (no pálido ni azul)?' } },
  { id: 'warm', q: { en: 'Is it warm, like the other foot?', es: '¿Está tibio, como el otro pie?' } },
  { id: 'feel', q: { en: 'Can you feel your toes normally?', es: '¿Sientes los dedos con normalidad?' } },
  { id: 'calf', q: { en: 'Is the calf free of new pain or swelling?', es: '¿La pantorrilla está sin dolor ni hinchazón nuevos?' } },
  { id: 'bandage', q: { en: 'Is the bandage no tighter than before?', es: '¿El vendaje no está más apretado que antes?' } },
]

export function stepsForBlock(blockNumber: number, cleared: Clearances, minimum: boolean): Step[] {
  return LOCKED_STEPS.filter((s) => {
    if (s.needsClearance && !cleared[s.needsClearance]) return false
    if (s.onlyInBlocks && !s.onlyInBlocks.includes(blockNumber)) return false
    // "Never miss twice": on a bad day the minimum is ankle pumps, plus quad squeezes once cleared.
    if (minimum && !['ankle', 'quad', 'foot'].includes(s.id)) return false
    return true
  })
}

export function stepSeconds(s: Step): number {
  if (s.kind === 'reps') return (s.reps ?? 0) * (s.seconds ?? 2)
  if (s.kind === 'holds') return (s.reps ?? 0) * ((s.seconds ?? 5) + (s.restSeconds ?? 3))
  if (s.kind === 'timer') return s.seconds ?? 0
  return 30
}

export function waitingSteps(cleared: Clearances): Step[] {
  return LOCKED_STEPS.filter((s) => s.needsClearance && !cleared[s.needsClearance])
}
