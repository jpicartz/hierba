import type { Lang } from './i18n'

/**
 * The surgeon's limits as hard rules. Everything here is OFF until a yes is recorded:
 * that the surgeon or PT said yes. Screens must hide what is not cleared, not warn about it.
 */
export const CLEARANCE_IDS = ['squeezes', 'hamstring', 'slr', 'brace', 'bend', 'weight'] as const
export type ClearanceId = (typeof CLEARANCE_IDS)[number]

/** Value is the date the yes was recorded. */
export type Clearances = Partial<Record<ClearanceId, string>>

export const CLEARANCE_LABEL: Record<ClearanceId, Record<Lang, string>> = {
  squeezes: { en: 'Quad and glute squeezes', es: 'Contracciones de cuádriceps y glúteos' },
  hamstring: { en: 'Hamstring squeezes, leg straight in the brace', es: 'Contracciones de isquiotibiales, pierna recta con el brace' },
  slr: { en: 'Straight-leg raises in the brace', es: 'Elevaciones de pierna recta con el brace' },
  brace: { en: 'Opening the brace to measure', es: 'Abrir el brace para medir' },
  bend: { en: 'Bending the knee', es: 'Doblar la rodilla' },
  weight: { en: 'Standing on the leg', es: 'Apoyar peso en la pierna' },
}
