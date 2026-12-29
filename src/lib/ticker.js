/**
 * One requestAnimationFrame loop for the whole page.
 *
 * Several canvases animate at once (the hero roll, the sync diagram, the
 * timeline playhead). Giving each its own rAF loop costs a frame budget per
 * canvas and makes them drift out of phase; one loop keeps them on the same
 * clock and lets the whole page stop in a single place.
 *
 * The loop runs only while at least one subscriber is active, and stops while
 * the tab is hidden. `dt` is clamped so a backgrounded tab does not resume with
 * a thirty-second jump.
 */

const subscribers = new Set()

let rafId = null
let last = 0
/** Shared clock in seconds. Only advances while the loop is running. */
let clock = 0

const MAX_DT = 1 / 20

const frame = (now) => {
  rafId = requestAnimationFrame(frame)

  const dt = Math.min((now - last) / 1000, MAX_DT)
  last = now
  clock += dt

  for (const fn of subscribers) fn(dt, clock)
}

const start = () => {
  if (rafId !== null || subscribers.size === 0) return
  if (typeof document !== 'undefined' && document.hidden) return
  last = performance.now()
  rafId = requestAnimationFrame(frame)
}

const stop = () => {
  if (rafId === null) return
  cancelAnimationFrame(rafId)
  rafId = null
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop()
    else start()
  })
}

/** Subscribe to the shared loop. Returns the unsubscribe function. */
export const subscribe = (fn) => {
  subscribers.add(fn)
  start()
  return () => {
    subscribers.delete(fn)
    if (subscribers.size === 0) stop()
  }
}
