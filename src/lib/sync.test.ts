import { describe, expect, it } from 'vitest'
import { mergeCells, sameCells, stampChanges, toCells, unflatten } from './cells'
import { newCode, openVault, parseCode, seal, unseal } from './crypto'
import { normalize } from './store'
import type { State } from './store'

const D = '2026-12-19'
const settings = { lang: 'en' as const, voiceLang: 'en' as const, voiceOn: true, theme: 'auto' as const, surgeryDate: '2026-12-14', clearances: {} }
const start: State = { version: 1, days: {}, weeks: {}, questions: [], settings, cardsSeen: {}, stamps: {} }
const edit = (s: State, now: number, fn: (s: State) => State) => stampChanges(s, fn(s), now)
const day = (s: State, patch: object): State => ({ ...s, days: { ...s.days, [D]: { ...(s.days[D] ?? { date: D, blocks: [], protein: 0 }), ...patch } } })
const merge = (a: State, b: State) => unflatten(mergeCells(toCells(a), toCells(b)), a.settings)

describe('merging two devices', () => {
  it('adds up blocks and keeps different fields from each', () => {
    const phone = edit(start, 100, (s) => day(s, { blocks: ['t1'], protein: 2 }))
    const laptop = edit(start, 200, (s) => day(s, { blocks: ['t2'], night: { mood: 3, note: 'hi' } }))
    expect(merge(phone, laptop).days[D]).toEqual({ date: D, blocks: ['t1', 't2'], protein: 2, night: { mood: 3, note: 'hi' } })
  })
  it('gives the same answer in either order, and settles', () => {
    const a = edit(start, 100, (s) => day(s, { protein: 1, blocks: ['t1'] }))
    const b = edit(start, 100, (s) => day(s, { protein: 3 }))
    const ab = mergeCells(toCells(a), toCells(b))
    expect(sameCells(ab, mergeCells(toCells(b), toCells(a)))).toBe(true)
    expect(sameCells(ab, mergeCells(ab, toCells(b)))).toBe(true)
  })
  it('the newer edit wins, including setting protein back to zero', () => {
    const a = edit(start, 100, (s) => day(s, { protein: 3 }))
    expect(merge(a, edit(a, 200, (s) => day(s, { protein: 0 }))).days[D]?.protein ?? 0).toBe(0)
  })
  it('a lock turned back on wins over an older yes, and wins a tie', () => {
    const yes = edit(start, 100, (s) => ({ ...s, settings: { ...s.settings, clearances: { bend: D } } }))
    const off = edit(yes, 200, (s) => ({ ...s, settings: { ...s.settings, clearances: {} } }))
    expect(merge(yes, off).settings.clearances).toEqual({})
    expect(merge({ ...yes, stamps: { ...yes.stamps, 'clr|bend': 200 } }, off).settings.clearances).toEqual({})
  })
  it('deleted questions stay deleted, but a later answer brings one back', () => {
    const q = { id: 'a', text: 'Q', created: 'x' }
    const both = edit(start, 100, (s) => ({ ...s, questions: [q] }))
    const deleted = edit(both, 200, (s) => ({ ...s, questions: [] }))
    expect(merge(both, deleted).questions).toEqual([])
    const answered = edit(both, 300, (s) => ({ ...s, questions: [{ ...q, answer: 'yes' }] }))
    expect(merge(deleted, answered).questions[0].answer).toBe('yes')
  })
  it('upgrades a save from before sync, and a new device does not bring deleted defaults back', () => {
    const old = { version: 1, days: { [D]: { date: D, blocks: ['t'], protein: 2 } }, weeks: {}, questions: [], cardsSeen: {}, settings } as unknown as State
    const mine = normalize(old)
    const fresh = normalize({ ...start, settings: { ...settings, surgeryDate: '' }, questions: [{ id: 'seed-0', text: 'default', created: 'x' }] })
    const out = merge(fresh, mine)
    expect(out.days[D]).toEqual(old.days[D])
    expect(out.questions).toEqual([])
    expect(out.settings.surgeryDate).toBe('2026-12-14')
  })
})

describe('encryption', () => {
  it('round-trips, hides the content, and rejects another code', async () => {
    const v = await openVault(newCode())
    const data = await seal(v, { note: 'private' })
    expect(atob(data)).not.toContain('private')
    expect(await unseal(v, data)).toEqual({ note: 'private' })
    await expect(unseal(await openVault(newCode()), data)).rejects.toThrow()
  })
  it('reads a code typed loosely and refuses a partial one', () => {
    const c = newCode()
    expect(parseCode(c.toLowerCase().replace(/-/g, ' '))).toBe(c)
    expect(parseCode(c.slice(0, -1))).toBeUndefined()
  })
})
