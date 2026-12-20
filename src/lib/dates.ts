// Day 0 is surgery day; the day after is day 1.

export function dateKey(d: Date = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function parseKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(key: string, n: number): string {
  const d = parseKey(key)
  d.setDate(d.getDate() + n)
  return dateKey(d)
}

/** Whole calendar days between two date keys, DST-safe. */
export function daysBetween(fromKey: string, toKey: string): number {
  const a = parseKey(fromKey)
  const b = parseKey(toKey)
  return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86_400_000)
}

export function dayNumber(surgeryKey: string, todayKey: string = dateKey()): number {
  return daysBetween(surgeryKey, todayKey)
}

export function weekNumber(day: number): number {
  return Math.max(1, Math.floor(day / 7) + 1)
}

export type BioPhase = 'inflammation' | 'proliferation' | 'remodeling'

/** Rough biological healing phase. Boundaries overlap in reality; these are the textbook landmarks. */
export function bioPhase(day: number): BioPhase {
  if (day < 7) return 'inflammation'
  if (day < 42) return 'proliferation'
  return 'remodeling'
}

export type RehabPhase = 'locked' | 'firstBend' | 'walk' | 'singleLeg' | 'run' | 'firstFiveK' | 'cutting' | 'team'

/** The plan's forecast by week. Gates, not dates, decide the real move. */
export function rehabPhaseForWeek(week: number): RehabPhase {
  if (week <= 4) return 'locked'
  if (week <= 8) return 'firstBend'
  if (week <= 14) return 'walk'
  if (week <= 22) return 'singleLeg'
  if (week <= 30) return 'run'
  if (week <= 34) return 'firstFiveK'
  if (week <= 41) return 'cutting'
  return 'team'
}
