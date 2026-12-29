import { useEffect, useRef } from 'react'

/**
 * Pointer position inside an element, in CSS pixels, written to a ref.
 *
 * Canvas effects read this every frame; putting it in React state would mean a
 * render per mousemove. `active` goes false on leave so the drawing can fall
 * back to its idle behaviour instead of freezing where the cursor left.
 *
 * Touch is deliberately not tracked: on a phone the finger covers whatever it
 * would reveal, so those canvases animate on their own instead.
 */
export const usePointer = (targetRef) => {
  const pointer = useRef({ x: 0, y: 0, active: false, everMoved: false })

  useEffect(() => {
    const element = targetRef.current
    if (!element) return undefined
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return undefined

    const onMove = (event) => {
      const rect = element.getBoundingClientRect()
      pointer.current.x = event.clientX - rect.left
      pointer.current.y = event.clientY - rect.top
      pointer.current.active = true
      pointer.current.everMoved = true
    }

    const onLeave = () => {
      pointer.current.active = false
    }

    element.addEventListener('pointermove', onMove, { passive: true })
    element.addEventListener('pointerleave', onLeave, { passive: true })

    return () => {
      element.removeEventListener('pointermove', onMove)
      element.removeEventListener('pointerleave', onLeave)
    }
  }, [targetRef])

  return pointer
}
