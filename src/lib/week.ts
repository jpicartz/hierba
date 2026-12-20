import { addDays, dateKey, dayNumber, parseKey, weekNumber } from './dates'
import { isFull, isHeld } from './day'
import type { Clearances } from './clearances'
import type { DayLog } from './store'

export interface WeekLog {
  /** The Sunday that closes the week. */
  date: string
  savedAt: string
  swelling?: number
  waist?: number
  weight?: number
  extension?: 'same' | 'less' | 'unsure'
  bend?: number
  sag?: boolean
  thighRight?: number
  thighLeft?: number
  line?: string
}

/** The Sunday on or after a date. */
export function closingSunday(key: string): string {
  return addDays(key, (7 - parseKey(key).getDay()) % 7)
}

/** The last Sunday that has arrived since surgery, if any. */
export function lastSunday(surgery: string, today: string = dateKey()): string | undefined {
  const s = addDays(today, -parseKey(today).getDay())
  return s > surgery ? s : undefined
}

export function weekOf(surgery: string, sunday: string): number {
  return weekNumber(dayNumber(surgery, sunday))
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : undefined)

/** Monday to Sunday. Averages use logged days only; a missing day is never a zero. */
export function weekSummary(days: Record<string, DayLog>, sunday: string) {
  const logs = Array.from({ length: 7 }, (_, i) => days[addDays(sunday, i - 6)]).filter((d): d is DayLog => !!d)
  const checks = logs.flatMap((d) => (d.checkIn ? [d.checkIn] : []))
  return {
    blocks: logs.reduce((n, d) => n + d.blocks.length, 0),
    meals: logs.reduce((n, d) => n + d.protein, 0),
    held: logs.filter(isHeld).length,
    pain: mean(checks.map((c) => c.pain)),
    sleep: mean(checks.map((c) => c.sleep)),
  }
}

/** Growth as it stood at the end of a given day, so an old page never changes. */
export function growthAt(days: Record<string, DayLog>, end: string) {
  const logs = Object.values(days).filter((d) => d.date <= end)
  return { fullDays: logs.filter(isFull).length, heldDays: logs.filter(isHeld).length }
}

export type Measure = 'extension' | 'bend' | 'sag' | 'thigh' | 'weight'

/** What the Sunday log may ask for. Swelling by eye and waist are always allowed. */
export function allowedMeasures(c: Clearances): Measure[] {
  const out: Measure[] = []
  if (c.brace) out.push('extension', 'thigh')
  if (c.brace && c.bend) out.push('bend')
  if (c.slr) out.push('sag')
  if (c.weight) out.push('weight')
  return out
}
