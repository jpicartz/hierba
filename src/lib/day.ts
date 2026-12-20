import { BLOCKS_PER_DAY } from './protocol'
import type { DayLog } from './store'

/** "Held": the minimum happened. Rest grows roots, so a held day is never a failure. */
export function isHeld(d: DayLog | undefined): boolean {
  return !!d && d.blocks.length >= 1
}

/** "Full": every block and all four protein meals. */
export function isFull(d: DayLog | undefined): boolean {
  return !!d && d.blocks.length >= BLOCKS_PER_DAY && d.protein >= 4
}

export function blocksTarget(d: DayLog | undefined): number {
  return d?.minimum ? 1 : BLOCKS_PER_DAY
}
