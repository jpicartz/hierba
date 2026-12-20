import type { ClearanceId, Clearances } from './clearances'
import type { Lang } from './i18n'
import type { DayLog, Question, Settings, State } from './store'
import type { WeekLog } from './week'

/**
 * The log as small independent cells, so two devices can be merged without one overwriting the other.
 * Each cell is [time it last changed, value]. A null value means "deleted", which must also travel.
 * Every block and foot check is its own cell, so work logged on two devices adds up.
 */
export type Cell = [stamp: number, value: unknown]
export type Cells = Record<string, Cell>

type Values = Map<string, unknown>

export function flatten(s: State): Values {
  const out: Values = new Map()
  for (const [date, d] of Object.entries(s.days)) {
    // Zero and false are left out: opening a new day on one device must not erase meals logged on another.
    if (d.protein) out.set(`day|${date}|protein`, d.protein)
    if (d.minimum) out.set(`day|${date}|minimum`, true)
    if (d.checkIn) out.set(`day|${date}|checkIn`, d.checkIn)
    if (d.night) out.set(`day|${date}|night`, d.night)
    for (const at of d.blocks) out.set(`block|${date}|${at}`, true)
    for (const f of d.footChecks ?? []) out.set(`foot|${date}|${f.at}`, f.allNormal)
  }
  for (const [date, w] of Object.entries(s.weeks)) out.set(`week|${date}`, w)
  for (const q of s.questions) out.set(`q|${q.id}`, q)
  for (const [id, at] of Object.entries(s.cardsSeen)) out.set(`seen|${id}`, at)
  for (const [id, at] of Object.entries(s.settings.clearances)) if (at) out.set(`clr|${id}`, at)
  out.set('set|lang', s.settings.lang)
  out.set('set|voiceLang', s.settings.voiceLang)
  if (s.settings.surgeryDate) out.set('set|surgeryDate', s.settings.surgeryDate)
  return out
}

/** Rebuilds a state. Voice and theme are per-device, so they come from `device`. */
export function unflatten(cells: Cells, device: Settings): State {
  const days: Record<string, DayLog> = {}
  const weeks: Record<string, WeekLog> = {}
  const questions: Question[] = []
  const cardsSeen: Record<string, string> = {}
  const clearances: Clearances = {}
  const settings: Settings = { ...device, surgeryDate: '', clearances }
  const stamps: Record<string, number> = {}
  const day = (date: string) => (days[date] ??= { date, blocks: [], protein: 0 })

  for (const key of Object.keys(cells).sort()) {
    const [stamp, v] = cells[key]
    if (stamp) stamps[key] = stamp
    if (v === null) continue
    const [kind, a, ...rest] = key.split('|')
    const b = rest.join('|')
    if (kind === 'day') Object.assign(day(a), { [b]: v })
    else if (kind === 'block') day(a).blocks.push(b)
    else if (kind === 'foot') (day(a).footChecks ??= []).push({ at: b, allNormal: v === true })
    else if (kind === 'week') weeks[a] = v as WeekLog
    else if (kind === 'q') questions.push(v as Question)
    else if (kind === 'seen') cardsSeen[a] = v as string
    else if (kind === 'clr') clearances[a as ClearanceId] = v as string
    else if (key === 'set|lang') settings.lang = v as Lang
    else if (key === 'set|voiceLang') settings.voiceLang = v as Lang
    else if (key === 'set|surgeryDate') settings.surgeryDate = v as string
  }
  questions.sort((x, y) => x.created.localeCompare(y.created) || x.id.localeCompare(y.id, 'en', { numeric: true }))
  return { version: 1, days, weeks, questions, settings, cardsSeen, stamps }
}

export function toCells(s: State): Cells {
  const values = flatten(s)
  const out: Cells = {}
  for (const key of new Set([...values.keys(), ...Object.keys(s.stamps)])) out[key] = [s.stamps[key] ?? 0, values.get(key) ?? null]
  return out
}

/** Marks what changed between two states, so a later merge knows which side is newer. */
export function stampChanges(prev: State, next: State, now: number = Date.now()): State {
  const a = flatten(prev)
  const b = flatten(next)
  const stamps = { ...next.stamps }
  for (const key of new Set([...a.keys(), ...b.keys()])) {
    if (JSON.stringify(a.get(key)) !== JSON.stringify(b.get(key))) stamps[key] = Math.max(now, (prev.stamps[key] ?? 0) + 1)
  }
  return { ...next, stamps }
}

function winner(key: string, a: Cell, b: Cell): Cell {
  if (a[0] !== b[0]) return a[0] > b[0] ? a : b
  // Same time, different value. A surgeon's lock stays locked; anything else keeps the data.
  if (a[1] === null || b[1] === null) {
    const [empty, full] = a[1] === null ? [a, b] : [b, a]
    return key.startsWith('clr|') ? empty : full
  }
  return JSON.stringify(a[1]) >= JSON.stringify(b[1]) ? a : b
}

/** Same result whichever side goes first, and merging twice changes nothing. */
export function mergeCells(a: Cells, b: Cells): Cells {
  const out: Cells = {}
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    out[key] = !a[key] ? b[key] : !b[key] ? a[key] : winner(key, a[key], b[key])
  }
  return out
}

export function sameCells(a: Cells, b: Cells): boolean {
  const keys = Object.keys(a)
  return keys.length === Object.keys(b).length && keys.every((k) => b[k] && a[k][0] === b[k][0] && JSON.stringify(a[k][1]) === JSON.stringify(b[k][1]))
}
