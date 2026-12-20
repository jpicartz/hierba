import { useSyncExternalStore } from 'react'
import { flatten, mergeCells, sameCells, stampChanges, toCells, unflatten } from './cells'
import type { Cells } from './cells'
import { dateKey } from './dates'
import type { Clearances } from './clearances'
import type { Lang } from './i18n'
import type { WeekLog } from './week'

/** The log lives in this browser's localStorage. It leaves only if sync is turned on, and then only encrypted. */

export interface DayLog {
  date: string
  /** ISO timestamps of finished knee blocks. */
  blocks: string[]
  /** Protein meals of ~40 g, 0-4. */
  protein: number
  minimum?: boolean
  checkIn?: { pain: number; swelling: number; sleep: number; mood: number; wake: string; sunlight: boolean }
  night?: { mood: number; note: string }
  footChecks?: { at: string; allNormal: boolean }[]
}

export interface Question {
  id: string
  text: string
  textEs?: string
  created: string
  answer?: string
  answeredAt?: string
}

export interface Settings {
  lang: Lang
  voiceLang: Lang
  voiceName?: string
  voiceOn: boolean
  theme: 'auto' | 'day' | 'night'
  /** Empty until the first-run screen is answered. */
  surgeryDate: string
  clearances: Clearances
}

export interface State {
  version: 1
  days: Record<string, DayLog>
  weeks: Record<string, WeekLog>
  questions: Question[]
  settings: Settings
  cardsSeen: Record<string, string>
  /** When each piece last changed; see cells.ts. */
  stamps: Record<string, number>
}

const KEY = 'hierba.v1'

export const SEED_QUESTIONS: Omit<Question, 'id' | 'created'>[] = [
  { text: 'How far can I bend the knee after today, and how fast should it progress?', textEs: '¿Hasta cuánto puedo doblar la rodilla después de hoy, y qué tan rápido debe avanzar?' },
  { text: 'How much weight can I put on the leg, and from when?', textEs: '¿Cuánto peso puedo poner en la pierna, y desde cuándo?' },
  { text: 'When should physical therapy start?', textEs: '¿Cuándo debo empezar la fisioterapia?' },
  { text: 'Which tendon was used for the graft?', textEs: '¿Qué tendón se usó para el injerto?' },
  { text: 'Do I need anything to prevent blood clots?', textEs: '¿Necesito algo para prevenir coágulos?' },
  { text: 'When is it safe to fly?', textEs: '¿Cuándo es seguro volar?' },
  { text: 'Can I start straight-leg raises in the brace?', textEs: '¿Puedo empezar elevaciones de pierna recta con el brace?' },
  { text: 'Can I get a written report of the surgery for my PT?', textEs: '¿Me puede dar un informe escrito de la cirugía para mi fisioterapeuta?' },
  { text: 'Can I do quad and glute squeezes now, in the brace?', textEs: '¿Puedo hacer contracciones de cuádriceps y glúteos ya, con el brace?' },
]

function fresh(): State {
  const now = new Date().toISOString()
  return {
    version: 1,
    days: {},
    weeks: {},
    questions: SEED_QUESTIONS.map((q, i) => ({ ...q, id: `seed-${i}`, created: now })),
    settings: { lang: 'en', voiceLang: 'en', voiceOn: true, theme: 'auto', surgeryDate: '', clearances: {} },
    cardsSeen: {},
    stamps: {},
  }
}

/** Brings any older save or export up to the current shape without losing anything. */
export function normalize(parsed: State): State {
  const base = fresh()
  const { slrCleared, ...old } = parsed.settings as Settings & { slrCleared?: boolean }
  const clearances = old.clearances ?? (slrCleared ? { slr: dateKey() } : {})
  // Saves from before the Sunday log also predate the squeezes question.
  const questions = parsed.weeks ? parsed.questions : [...parsed.questions, base.questions[base.questions.length - 1]]
  const next: State = { ...base, ...parsed, questions, settings: { ...base.settings, ...old, clearances } }
  if (!parsed.stamps) {
    // Saves from before sync have no times. Mark them older than any new edit but newer than
    // untouched defaults, including the default questions that were deleted.
    next.stamps = Object.fromEntries([...flatten(base).keys(), ...flatten(next).keys()].map((k) => [k, 1]))
  }
  return next
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return fresh()
    return normalize(JSON.parse(raw) as State)
  } catch {
    return fresh()
  }
}

let state: State = load()
const listeners = new Set<() => void>()

const localListeners = new Set<() => void>()

function emit() {
  localStorage.setItem(KEY, JSON.stringify(state))
  listeners.forEach((l) => l())
}

/** Runs after an edit made here, not after a merge from another device. */
export function onLocalChange(l: () => void) {
  localListeners.add(l)
}

/** Merges cells from another device, tab or file into this log. */
export function absorb(cells: Cells) {
  const mine = toCells(state)
  const merged = mergeCells(mine, cells)
  if (sameCells(mine, merged)) return
  state = unflatten(merged, state.settings)
  emit()
}

// Two tabs share one save. Take in what the other tab wrote instead of overwriting it.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === KEY && e.newValue) absorb(toCells(normalize(JSON.parse(e.newValue) as State)))
  })
}

export function update(fn: (s: State) => State) {
  state = stampChanges(state, fn(state))
  emit()
  localListeners.forEach((l) => l())
}

export function getState() {
  return state
}

export function useStore<T>(select: (s: State) => T): T {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => select(state),
  )
}

export function emptyDay(date: string): DayLog {
  return { date, blocks: [], protein: 0 }
}

// Stable empty days, so useStore selectors don't return a new object on every read.
const empties = new Map<string, DayLog>()

export function getDay(s: State, date: string = dateKey()): DayLog {
  const d = s.days[date]
  if (d) return d
  let e = empties.get(date)
  if (!e) {
    e = emptyDay(date)
    empties.set(date, e)
  }
  return e
}

export function updateDay(date: string, fn: (d: DayLog) => DayLog) {
  update((s) => ({ ...s, days: { ...s.days, [date]: fn(getDay(s, date)) } }))
}

export function updateSettings(patch: Partial<Settings>) {
  update((s) => ({ ...s, settings: { ...s.settings, ...patch } }))
}

export function exportJson(): string {
  return JSON.stringify(state, null, 2)
}

/** Adds a file to this log. Anything edited here more recently is kept. */
export function importJson(raw: string) {
  const parsed = JSON.parse(raw) as State
  if (parsed.version !== 1 || typeof parsed.days !== 'object' || !parsed.settings || !Array.isArray(parsed.questions)) throw new Error('Not a Hierba export')
  absorb(toCells(normalize(parsed)))
  localListeners.forEach((l) => l())
}

export function setClearance(id: keyof Clearances, on: boolean) {
  update((s) => {
    const clearances = { ...s.settings.clearances }
    if (on) clearances[id] = dateKey()
    else delete clearances[id]
    return { ...s, settings: { ...s.settings, clearances } }
  })
}

export function saveWeek(w: WeekLog) {
  update((s) => ({ ...s, weeks: { ...s.weeks, [w.date]: w } }))
}
