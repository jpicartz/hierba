import { describe, expect, it } from 'vitest'
import { addDays, bioPhase, dayNumber, rehabPhaseForWeek, weekNumber } from './dates'
import { isFull, isHeld } from './day'
import { stepsForBlock } from './protocol'
import { allowedMeasures, closingSunday, lastSunday, weekOf, weekSummary } from './week'
import { buildWeed } from './weed'

describe('dates', () => {
  it('counts Dec 15 as day 1 and Dec 17 as day 3', () => {
    expect(dayNumber('2026-12-14', '2026-12-15')).toBe(1)
    expect(dayNumber('2026-12-14', '2026-12-17')).toBe(3)
  })
  it('crosses the year and DST safely', () => {
    expect(dayNumber('2026-12-14', '2027-01-04')).toBe(21)
    expect(addDays('2027-03-13', 1)).toBe('2027-03-14')
  })
  it('maps weeks to the plan', () => {
    expect(weekNumber(3)).toBe(1)
    expect(rehabPhaseForWeek(4)).toBe('locked')
    expect(rehabPhaseForWeek(5)).toBe('firstBend')
    expect(bioPhase(3)).toBe('inflammation')
    expect(bioPhase(60)).toBe('remodeling')
  })
})

describe('protocol', () => {
  it('keeps straight-leg raises off until cleared', () => {
    expect(stepsForBlock(1, {}, false).some((s) => s.id === 'slr')).toBe(false)
    expect(stepsForBlock(1, { slr: 'x' }, false).some((s) => s.id === 'slr')).toBe(true)
  })
  it('keeps squeezes off until cleared, even on a minimum day', () => {
    expect(stepsForBlock(2, {}, false).map((s) => s.id)).toEqual(['ankle', 'toes', 'elevate'])
    expect(stepsForBlock(2, {}, true).map((s) => s.id)).toEqual(['ankle'])
  })
  it('hamstring needs its own yes, and squeezes match the ankle pumps', () => {
    expect(stepsForBlock(2, { squeezes: 'x' }, false).some((s) => s.id === 'hamstring')).toBe(false)
    const on = stepsForBlock(2, { squeezes: 'x', hamstring: 'x' }, false)
    const reps = (id: string) => on.find((s) => s.id === id)?.reps
    expect([reps('quad'), reps('hamstring')]).toEqual([reps('ankle'), reps('ankle')])
    expect(stepsForBlock(2, { squeezes: 'x', hamstring: 'x' }, true).some((s) => s.id === 'hamstring')).toBe(false)
  })
  it('does the foot check three times a day', () => {
    const withFoot = [1, 2, 3, 4, 5].filter((b) => stepsForBlock(b, {}, false).some((s) => s.id === 'foot'))
    expect(withFoot).toEqual([1, 3, 5])
  })
  it('minimum day is ankle pumps and quad squeezes once cleared', () => {
    expect(stepsForBlock(2, { squeezes: 'x' }, true).map((s) => s.id)).toEqual(['ankle', 'quad'])
  })
})

describe('week', () => {
  it('closes week 1 on Sunday Dec 20 and is not ready before', () => {
    expect(lastSunday('2026-12-14', '2026-12-19')).toBeUndefined()
    expect(lastSunday('2026-12-14', '2026-12-20')).toBe('2026-12-20')
    expect(lastSunday('2026-12-14', '2026-12-23')).toBe('2026-12-20')
    expect(closingSunday('2026-12-19')).toBe('2026-12-20')
    expect(weekOf('2026-12-14', '2026-12-20')).toBe(1)
  })
  it('asks for nothing the surgeon has not cleared', () => {
    expect(allowedMeasures({})).toEqual([])
    expect(allowedMeasures({ bend: 'x' })).toEqual([])
    expect(allowedMeasures({ brace: 'x', bend: 'x' })).toContain('bend')
  })
  it('averages logged days only', () => {
    const c = { swelling: 1, sleep: 8, mood: 3, wake: '8:00', sunlight: true }
    const w = weekSummary({ '2026-12-17': { date: '2026-12-17', blocks: ['a'], protein: 2, checkIn: { ...c, pain: 6 } }, '2026-12-18': { date: '2026-12-18', blocks: [], protein: 0 } }, '2026-12-20')
    expect(w).toMatchObject({ blocks: 1, meals: 2, held: 1, pain: 6 })
  })
})

describe('weed', () => {
  const base = { day: 3, fullDays: 0, heldDays: 0, gatesPassed: 0, todayProgress: 0, wilting: false }
  it('one block holds the day; a full day needs every block and protein', () => {
    expect(isHeld({ date: 'x', blocks: ['a'], protein: 0 })).toBe(true)
    expect(isFull({ date: 'x', blocks: ['a', 'b', 'c', 'd', 'e'], protein: 3 })).toBe(false)
    expect(isFull({ date: 'x', blocks: ['a', 'b', 'c', 'd', 'e'], protein: 4 })).toBe(true)
  })
  it('work grows leaves and rest grows roots; nothing removes growth', () => {
    const a = buildWeed(base)
    const b = buildWeed({ ...base, fullDays: 5, heldDays: 12 })
    expect(b.leaves.length).toBe(a.leaves.length + 5)
    expect(b.roots.length).toBeGreaterThan(a.roots.length)
    expect(buildWeed({ ...base, fullDays: 5, wilting: true }).leaves.length).toBe(b.leaves.length)
  })
  it('leaf positions are stable as the plant grows', () => {
    const a = buildWeed({ ...base, fullDays: 3 })
    const b = buildWeed({ ...base, fullDays: 9 })
    expect(b.leaves.find((l) => l.index === 2)).toEqual(a.leaves.find((l) => l.index === 2))
  })
})
