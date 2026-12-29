import { useCallback, useEffect, useRef, useState } from 'react'

/** How long one leg of the journey takes before another can be started. */
const LEG_MS = 900
/** A pause this long ends a wheel gesture, trackpad inertia included. */
const GESTURE_GAP_MS = 250
/** Scrolling needed to leave a long panel from its edge: about three notches. */
const PUSH_PX = 280
/** A push left unfinished this long is forgotten. */
const PUSH_RESET_MS = 900

/**
 * Travel, not scroll.
 *
 * The page has no document scroll at all. One gesture — a wheel notch, an
 * arrow key, a swipe, a click on a station — moves you one stop down the
 * line, and the camera flies the leg between. `targetRef` is the stop the
 * journey is heading for; the world eases towards it in its own frame loop,
 * which is what makes the movement a flight rather than a cut.
 *
 * The one thing that must not break: a station whose panel is taller than
 * the window still has to be readable. So such a panel scrolls first, and
 * reaching its end never travels by itself. The gesture that got you there is
 * spent; leaving takes a new one, pushed on for PUSH_PX. `push` is how far
 * along that is, 0 to 1, for the "next" button to show.
 */
export const useTravel = (count, { reduced = false } = {}) => {
  const [station, setStation] = useState(0)
  const targetRef = useRef(0)
  const lock = useRef(false)
  const [push, setPush] = useState(0)

  const go = useCallback(
    (next) => {
      const clamped = Math.max(0, Math.min(count - 1, next))
      setStation((current) => {
        if (current === clamped) return current
        targetRef.current = clamped
        return clamped
      })
    },
    [count]
  )

  const step = useCallback(
    (delta) => {
      if (lock.current) return
      lock.current = true
      window.setTimeout(() => (lock.current = false), reduced ? 120 : LEG_MS * 0.8)
      setStation((current) => {
        const next = Math.max(0, Math.min(count - 1, current + delta))
        targetRef.current = next
        return next
      })
    },
    [count, reduced]
  )

  useEffect(() => {
    const paneNow = () => document.querySelector('[data-state="here"] [data-pane]')
    const isLong = (pane) => Boolean(pane) && pane.scrollHeight - pane.clientHeight > 2
    /** Can the panel still scroll that way? */
    const hasRoom = (pane, delta) => {
      if (!isLong(pane)) return false
      if (delta < 0) return pane.scrollTop > 1
      return pane.scrollTop < pane.scrollHeight - pane.clientHeight - 2
    }

    let lastWheel = -Infinity
    /** This gesture has already scrolled a panel or moved a stop. */
    let spent = false
    let pushed = 0
    let forget = 0
    const setPushed = (value) => {
      pushed = value
      setPush(Math.min(1, Math.max(0, value / PUSH_PX)))
    }

    const onWheel = (event) => {
      if (event.ctrlKey || !event.deltaY) return
      const pane = paneNow()
      const delta = Math.sign(event.deltaY)
      // Firefox can report lines instead of pixels.
      const pixels = event.deltaMode === 1 ? event.deltaY * 34 : event.deltaY

      if (event.timeStamp - lastWheel > GESTURE_GAP_MS) spent = false
      lastWheel = event.timeStamp

      if (hasRoom(pane, delta)) {
        spent = true
        setPushed(0)
        // Beside the panel, over the object, the wheel still reads the panel.
        if (!pane.contains(event.target)) {
          event.preventDefault()
          pane.scrollTop += pixels
        }
        return
      }

      event.preventDefault()
      if (spent || lock.current) return

      if (isLong(pane)) {
        if (Math.sign(pushed) === -delta) pushed = 0
        setPushed(pushed + pixels)
        window.clearTimeout(forget)
        forget = window.setTimeout(() => setPushed(0), PUSH_RESET_MS)
        if (Math.abs(pushed) < PUSH_PX) return
      } else if (Math.abs(pixels) < 8) return

      spent = true
      setPushed(0)
      step(delta)
    }

    const onKey = (event) => {
      const tag = document.activeElement?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
      // Space presses the focused button; it must not also travel.
      if (event.key === ' ' && (tag === 'BUTTON' || tag === 'A')) return
      const map = {
        ArrowDown: 1,
        ArrowRight: 1,
        PageDown: 1,
        ' ': 1,
        ArrowUp: -1,
        ArrowLeft: -1,
        PageUp: -1,
      }
      if (event.key === 'Home') return event.preventDefault() ?? go(0)
      if (event.key === 'End') return event.preventDefault() ?? go(count - 1)
      const delta = map[event.key]
      if (!delta) return
      event.preventDefault()

      // Left and right always travel. The others read the panel first, and a
      // key held down stops at its end.
      const sideways = event.key === 'ArrowLeft' || event.key === 'ArrowRight'
      const pane = paneNow()
      if (!sideways && hasRoom(pane, delta)) {
        const arrow = event.key.startsWith('Arrow')
        pane.scrollTop += delta * (arrow ? 60 : pane.clientHeight * 0.8)
        return
      }
      if (!event.repeat) step(delta)
    }

    let startY = 0
    /** Which ways the panel could scroll when the finger went down. */
    let room = { up: false, down: false }
    const onTouchStart = (event) => {
      startY = event.touches[0]?.clientY ?? 0
      const pane = paneNow()
      room = { up: hasRoom(pane, -1), down: hasRoom(pane, 1) }
    }
    const onTouchEnd = (event) => {
      const endY = event.changedTouches[0]?.clientY ?? startY
      const travelled = startY - endY
      if (Math.abs(travelled) < (isLong(paneNow()) ? 90 : 56)) return
      // The swipe that reaches the end stops there; the next one travels.
      if (travelled > 0 ? room.down : room.up) return
      step(Math.sign(travelled))
    }

    window.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('keydown', onKey)
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchend', onTouchEnd, { passive: true })
    return () => {
      window.clearTimeout(forget)
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchend', onTouchEnd)
    }
  }, [count, go, step, reduced])

  // Nothing scrolls the document, so nothing should suggest it can.
  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [])

  return { station, targetRef, push, go }
}
