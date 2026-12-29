import { useEffect, useRef } from 'react'
import { subscribe } from '../lib/ticker'

/** Two is enough for a retina display; three only costs fill rate. */
const MAX_DPR = 2

/**
 * Wires a <canvas> to the shared animation loop.
 *
 * Takes care of the four things every canvas on this page needs and none of
 * them should repeat: device-pixel sizing that survives a resize, drawing in
 * CSS pixels, pausing while the canvas is off screen, and a single static
 * frame when the visitor has asked for reduced motion.
 *
 * `draw(ctx, frame)` receives `{ w, h, dt, t, reduced }` in CSS pixels.
 */
export const useCanvas = (draw, { reduced = false, paused = false, rootMargin = '200px' } = {}) => {
  const canvasRef = useRef(null)
  const drawRef = useRef(draw)
  drawRef.current = draw

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined

    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) return undefined

    let w = 0
    let h = 0
    let visible = false
    let unsubscribe = null

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR)
      w = Math.max(1, Math.round(rect.width))
      h = Math.max(1, Math.round(rect.height))
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const paint = (dt, t) => {
      // `travel` stacks every panel in the same place with visibility: hidden,
      // which an IntersectionObserver still counts as on screen.
      if (canvas.checkVisibility?.({ visibilityProperty: true }) === false) return
      ctx.clearRect(0, 0, w, h)
      drawRef.current(ctx, { w, h, dt, t, reduced })
    }

    const stop = () => {
      if (unsubscribe) {
        unsubscribe()
        unsubscribe = null
      }
    }

    const sync = () => {
      const shouldRun = visible && !paused && !reduced
      if (shouldRun && !unsubscribe) unsubscribe = subscribe(paint)
      if (!shouldRun) stop()
      // A paused or reduced-motion canvas still deserves one correct frame.
      if (!shouldRun && visible) paint(0, 0)
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
        if (visible) resize()
        sync()
      },
      { rootMargin }
    )

    const resizeObserver = new ResizeObserver(() => {
      resize()
      if (!unsubscribe && visible) paint(0, 0)
    })

    resize()
    observer.observe(canvas)
    resizeObserver.observe(canvas)

    return () => {
      observer.disconnect()
      resizeObserver.disconnect()
      stop()
    }
  }, [reduced, paused, rootMargin])

  return canvasRef
}
