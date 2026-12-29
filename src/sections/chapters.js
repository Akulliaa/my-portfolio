import { memo } from 'react'
import Hero from './Hero'
import Thesis from './Thesis'
import Work from './Work'
import Trace from './Trace'
import Instruments from './Instruments'
import Signal from './Signal'

/**
 * The six chapters, by id.
 *
 * Every shell composes from this same map — stacked vertically, shown one at
 * a time, or laid end to end along a horizontal world. The chapters know
 * nothing about which one is doing it.
 *
 * Memoised because `travel` keeps all of them mounted: without it, every move
 * re-rendered all ten panels just as the camera set off.
 */
export const CHAPTER_VIEWS = {
  hero: memo(Hero),
  thesis: memo(Thesis),
  work: memo(Work),
  trace: memo(Trace),
  instruments: memo(Instruments),
  signal: memo(Signal),
}
