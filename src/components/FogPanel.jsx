import { useCallback, useRef } from 'react'
import { useCanvas } from '../hooks/useCanvas'
import { usePointer } from '../hooks/usePointer'
import { readPalette, withAlpha } from '../lib/palette'

/** Cells, not a soft brush: Noita Kirja stores exploration as a bitmap too. */
const CELL = 30
const RADIUS = 158
/** Slow enough that a revealed area stays revealed while you read about it. */
const REFOG = 0.07

/**
 * The Noita Kirja screenshot under fog of war.
 *
 * The reveal snaps to a grid because that is how the real thing works: each
 * player's exploration is a 512-byte bitmap of 64×64 cells, and the same bit
 * logic runs in TypeScript and in SQL so the drawing and the percentage can
 * never disagree. On a touch screen, where a finger would cover whatever it
 * uncovered, the panel explores itself instead.
 */
const FogPanel = ({ src, size, alt, hint, reduced = false, tone = 'violet' }) => {
  const wrapRef = useRef(null)
  const pointer = usePointer(wrapRef)

  const gridRef = useRef({ cols: 0, rows: 0, alpha: null, flash: null })

  const draw = useCallback(
    (ctx, { w, h, dt, t }) => {
      const c = readPalette()
      const cols = Math.ceil(w / CELL)
      const rows = Math.ceil(h / CELL)
      const grid = gridRef.current

      if (grid.cols !== cols || grid.rows !== rows) {
        grid.cols = cols
        grid.rows = rows
        grid.alpha = new Float32Array(cols * rows).fill(1)
        grid.flash = new Float32Array(cols * rows)
      }

      const { alpha, flash } = grid

      if (reduced) {
        // Still frame: a quiet vignette, and the screenshot left readable.
        const vignette = ctx.createRadialGradient(w / 2, h / 2, h * 0.2, w / 2, h / 2, h * 0.95)
        vignette.addColorStop(0, withAlpha(c.ink, 0))
        vignette.addColorStop(1, withAlpha(c.ink, 0.75))
        ctx.fillStyle = vignette
        ctx.fillRect(0, 0, w, h)
        return
      }

      // Where the lantern is: the pointer, or a wander that reads like
      // somebody walking the map.
      const p = pointer.current
      let px
      let py
      if (p.active) {
        px = p.x
        py = p.y
      } else {
        px = w * (0.5 + 0.36 * Math.sin(t * 0.21) + 0.08 * Math.sin(t * 0.77))
        py = h * (0.5 + 0.3 * Math.sin(t * 0.33 + 1.2) + 0.08 * Math.cos(t * 0.61))
      }

      const r2 = RADIUS * RADIUS

      for (let row = 0; row < rows; row += 1) {
        const cy = row * CELL + CELL / 2
        for (let col = 0; col < cols; col += 1) {
          const i = row * cols + col
          const cx = col * CELL + CELL / 2

          let a = Math.min(1, alpha[i] + REFOG * dt)

          const dx = cx - px
          const dy = cy - py
          const d2 = dx * dx + dy * dy
          if (d2 < r2) {
            const target = (d2 / r2) ** 2
            if (target < a) {
              if (a - target > 0.25) flash[i] = 1
              a = target
            }
          }

          alpha[i] = a
          flash[i] = Math.max(0, flash[i] - dt * 1.6)

          if (a > 0.015) {
            ctx.fillStyle = withAlpha(c.ink, a * 0.94)
            ctx.fillRect(col * CELL, row * CELL, CELL + 1, CELL + 1)
          }
          if (flash[i] > 0.01) {
            ctx.fillStyle = withAlpha(c[tone], flash[i] * 0.3)
            ctx.fillRect(col * CELL, row * CELL, CELL + 1, CELL + 1)
          }
        }
      }

      // Chunk lines, only over what is still hidden.
      ctx.strokeStyle = withAlpha(c.line, 0.5)
      ctx.lineWidth = 1
      ctx.beginPath()
      for (let col = 1; col < cols; col += 1) {
        const x = Math.round(col * CELL) + 0.5
        ctx.moveTo(x, 0)
        ctx.lineTo(x, h)
      }
      for (let row = 1; row < rows; row += 1) {
        const y = Math.round(row * CELL) + 0.5
        ctx.moveTo(0, y)
        ctx.lineTo(w, y)
      }
      ctx.save()
      ctx.globalAlpha = 0.5
      ctx.stroke()
      ctx.restore()
    },
    [pointer, reduced, tone]
  )

  const canvasRef = useCanvas(draw, { reduced: false, paused: reduced })

  return (
    <figure className="fog" ref={wrapRef}>
      <img
        className="fog__image"
        src={src}
        alt={alt}
        width={size?.w}
        height={size?.h}
        loading="lazy"
        decoding="async"
      />
      <canvas className="fog__canvas" ref={canvasRef} aria-hidden="true" />
      {hint && !reduced && (
        <figcaption className="fog__hint" aria-hidden="true">
          {hint}
        </figcaption>
      )}
    </figure>
  )
}

export default FogPanel
