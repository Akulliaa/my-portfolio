import { useCallback } from 'react'
import { useCanvas } from '../hooks/useCanvas'
import { readPalette, withAlpha } from '../lib/palette'

/**
 * How fast each player gets through one in-game month, relative to the others.
 *
 * Nobody plays at the same pace — one is clearing a dungeon while another is
 * standing in a shop — and that difference is the entire reason a barrier is
 * needed. So it is the first thing the drawing says: the slope of a line is
 * that player's speed.
 */
const LANES = [
  { key: 'host', rate: 1.0, weight: 2 },
  { key: 'p2', rate: 1.6, weight: 1.5 },
  { key: 'p3', rate: 0.68, weight: 1.5 },
]

/** Real time a rate-1.0 player needs for one in-game month, as a share of width. */
const MONTH = 0.34
const spanOf = (lane) => MONTH / lane.rate

/** The slowest player sets the barrier. That is what a barrier is. */
const BARRIER = Math.max(...LANES.map(spanOf))
const COMMIT = BARRIER + 0.07
const SETTLE = BARRIER + 0.15
const RESUME = BARRIER + 0.22

const CYCLE = 13
/** The diagram writes itself, then holds so it can actually be read. */
const WRITE = 0.8

/** In-game days done this month, 0 → 1, at real time `u`. */
const dayOf = (lane, u) => {
  const span = spanOf(lane)
  if (u >= RESUME) return Math.min(1, (u - RESUME) / span)
  return Math.min(1, u / span)
}

/**
 * The Tale of Immortal sync model, drawn.
 *
 * Each player simulates one in-game month at their own speed. Whoever finishes
 * first waits — that is the dashed stretch — until the last one arrives. Only
 * then does the host commit, the month settle identically everywhere, and all
 * three carry on into the next one at their own speed again.
 *
 * It is the one decision the whole mod rests on, and a sentence explains it far
 * worse than watching it does.
 */
const SyncDiagram = ({ reduced = false, lanes, steps, title }) => {
  const draw = useCallback(
    (ctx, { w, h, t }) => {
      const c = readPalette()
      const compact = w < 560
      const roomy = w >= 470

      const padL = compact ? 54 : 86
      const padR = 12
      const padT = 20
      // Room for two staggered rows of step labels, so neighbouring markers
      // never collide at narrow widths.
      const padB = 46
      const plotW = Math.max(1, w - padL - padR)
      const plotH = Math.max(1, h - padT - padB)
      const laneH = plotH / LANES.length
      // Steep enough that the difference between two slopes is the first thing
      // you see, shallow enough to stay clear of the lane above.
      const amp = Math.min(laneH * 0.58, 30)

      const phase = reduced ? WRITE : (t % CYCLE) / CYCLE
      const progress = Math.min(1, phase / WRITE)
      const fade = phase > 0.96 ? 1 - (phase - 0.96) / 0.04 : 1

      const xOf = (u) => padL + u * plotW
      /** Day zero of the month, for lane `i`. */
      const baseOf = (i) => padT + laneH * (i + 1) - laneH * 0.18
      const topOf = (i) => baseOf(i) - amp

      ctx.globalAlpha = fade
      ctx.font = `500 ${compact ? 9 : 10}px "JetBrains Mono", ui-monospace, monospace`
      ctx.textBaseline = 'middle'

      // Two zones: before the barrier the machines are allowed to disagree,
      // after it they are not.
      ctx.fillStyle = withAlpha(c.violet, 0.05)
      ctx.fillRect(padL, padT, BARRIER * plotW, plotH)
      ctx.fillStyle = withAlpha(c.gold, 0.07)
      ctx.fillRect(xOf(BARRIER), padT, (SETTLE - BARRIER) * plotW, plotH)

      // Per lane: the day-zero rail, the month-end rule it climbs towards, and
      // the player's name.
      LANES.forEach((lane, i) => {
        const base = Math.round(baseOf(i)) + 0.5
        const top = Math.round(topOf(i)) + 0.5

        ctx.strokeStyle = withAlpha(c.line, 0.75)
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(padL, base)
        ctx.lineTo(w - padR, base)
        ctx.stroke()

        ctx.strokeStyle = withAlpha(c.line, 0.45)
        ctx.setLineDash([2, 4])
        ctx.beginPath()
        ctx.moveTo(padL, top)
        ctx.lineTo(w - padR, top)
        ctx.stroke()
        ctx.setLineDash([])

        ctx.fillStyle = withAlpha(c.muted, 0.9)
        ctx.textAlign = 'left'
        ctx.fillText(lanes[lane.key], 2, (base + top) / 2)
      })

      // The barrier itself: the wall the fast players wait at.
      if (progress >= BARRIER) {
        const x = Math.round(xOf(BARRIER)) + 0.5
        ctx.strokeStyle = withAlpha(c.gold, 0.55)
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(x, padT - 4)
        ctx.lineTo(x, padT + plotH + 4)
        ctx.stroke()
      }

      // The traces. Climbing is solid, waiting is dashed — that reads without
      // a legend, which is the point.
      LANES.forEach((lane, i) => {
        const colour = i === 0 ? c.gold : i === 1 ? c.violet : c.cinnabar
        const base = baseOf(i)
        const top = topOf(i)
        const span = spanOf(lane)
        const yOf = (day) => base - day * amp

        ctx.lineJoin = 'round'
        ctx.lineCap = 'round'

        // Climb through the first month.
        const climbEnd = Math.min(progress, span)
        if (climbEnd > 0) {
          ctx.strokeStyle = withAlpha(colour, 0.95)
          ctx.lineWidth = lane.weight
          ctx.beginPath()
          ctx.moveTo(xOf(0), base)
          ctx.lineTo(xOf(climbEnd), yOf(dayOf(lane, climbEnd)))
          ctx.stroke()
        }

        // Done early, now waiting for everyone else.
        if (progress > span) {
          const waitEnd = Math.min(progress, RESUME)
          ctx.strokeStyle = withAlpha(colour, 0.5)
          ctx.lineWidth = 1.2
          ctx.setLineDash([3, 4])
          ctx.beginPath()
          ctx.moveTo(xOf(span), top)
          ctx.lineTo(xOf(waitEnd), top)
          ctx.stroke()
          ctx.setLineDash([])

          // A hollow head where this player hit the end of the month.
          ctx.strokeStyle = withAlpha(colour, 0.95)
          ctx.lineWidth = 1.4
          ctx.beginPath()
          ctx.arc(xOf(span), top, 2.8, 0, Math.PI * 2)
          ctx.stroke()
        }

        // The month is finalised: everyone drops back to day zero together.
        if (progress > RESUME) {
          ctx.strokeStyle = withAlpha(colour, 0.3)
          ctx.lineWidth = 1
          ctx.setLineDash([1, 3])
          ctx.beginPath()
          ctx.moveTo(xOf(RESUME), top)
          ctx.lineTo(xOf(RESUME), base)
          ctx.stroke()
          ctx.setLineDash([])

          // And straight into the next month, at their own speed again.
          ctx.strokeStyle = withAlpha(colour, 0.95)
          ctx.lineWidth = lane.weight
          ctx.beginPath()
          ctx.moveTo(xOf(RESUME), base)
          ctx.lineTo(xOf(progress), yOf(dayOf(lane, progress)))
          ctx.stroke()
        }

        // Live head of the trace.
        if (progress < 1 && (progress <= span || progress > RESUME)) {
          ctx.fillStyle = withAlpha(colour, 1)
          ctx.beginPath()
          ctx.arc(xOf(progress), yOf(dayOf(lane, progress)), 2.6, 0, Math.PI * 2)
          ctx.fill()
        }
      })

      // Clients reporting their month to the host, once everyone is there.
      if (progress > COMMIT - 0.02) {
        const k = Math.min(1, (progress - COMMIT + 0.02) / 0.09)
        const x = xOf(COMMIT)
        const hostY = topOf(0)
        for (let i = 1; i < LANES.length; i += 1) {
          const fromY = topOf(i)
          ctx.strokeStyle = withAlpha(c.gold, 0.35 * k)
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.moveTo(x, fromY)
          ctx.lineTo(x, hostY)
          ctx.stroke()

          ctx.fillStyle = withAlpha(c.gold, k)
          ctx.beginPath()
          ctx.arc(x, fromY + (hostY - fromY) * k, 2.2, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      // The settle: one deterministic pass, identical on every machine.
      if (progress >= SETTLE) {
        ctx.save()
        ctx.globalCompositeOperation = c.glow
        ctx.fillStyle = withAlpha(c.gold, 0.12)
        ctx.fillRect(xOf(SETTLE) - 3, padT, 6, plotH)
        ctx.restore()
      }

      // `waiting` sits on the gap it describes: the stretch the fastest player
      // spends doing nothing. Only when there is width for it to be read.
      if (roomy && steps.wait && progress > BARRIER) {
        const fastest = LANES.reduce((a, b) => (spanOf(a) < spanOf(b) ? a : b))
        const i = LANES.indexOf(fastest)
        ctx.fillStyle = withAlpha(c.muted, 0.75)
        ctx.textAlign = 'center'
        ctx.fillText(steps.wait, xOf((spanOf(fastest) + BARRIER) / 2), topOf(i) - 9)
      }

      // Step labels, staggered over two rows: READY, COMMIT and SETTLE land
      // within a few percent of each other and would otherwise collide.
      // READY, COMMIT and SETTLE land within a few percent of each other, so
      // the labels are packed into two rows by measuring them. On a narrow
      // canvas three of them cannot fit at all: COMMIT is the one to lose,
      // because the dots crossing the lanes already say it.
      const marks = [
        { u: BARRIER, text: steps.ready },
        ...(roomy ? [{ u: COMMIT, text: steps.commit }] : []),
        { u: SETTLE, text: steps.settle },
      ]
      // `free` names a stretch rather than an instant, so it gets no leader.
      if (roomy) marks.unshift({ u: spanOf(LANES[0]) * 0.52, text: steps.free, span: true })

      const rowEnd = [-Infinity, -Infinity]
      marks.forEach(({ u, text, span }) => {
        const x = Math.round(xOf(u)) + 0.5
        const reached = progress >= u
        const half = ctx.measureText(text).width / 2

        // First row this label clears; if neither, the emptier of the two.
        let row = 0
        if (x - half < rowEnd[0] + 6) row = x - half >= rowEnd[1] + 6 ? 1 : +(rowEnd[1] < rowEnd[0])
        rowEnd[row] = x + half

        const labelY = padT + plotH + 16 + row * 14

        if (!span) {
          ctx.strokeStyle = withAlpha(reached ? c.gold : c.line, reached ? 0.5 : 0.7)
          ctx.setLineDash([3, 5])
          ctx.beginPath()
          ctx.moveTo(x, padT + plotH - 6)
          ctx.lineTo(x, labelY - 7)
          ctx.stroke()
          ctx.setLineDash([])
        }
        ctx.fillStyle = withAlpha(reached ? c.text : c.muted, reached ? 0.9 : 0.45)
        ctx.textAlign = 'center'
        ctx.fillText(text, x, labelY)
      })

      ctx.globalAlpha = 1
      ctx.textAlign = 'left'
      if (title) {
        ctx.fillStyle = withAlpha(c.muted, 0.6)
        ctx.font = '500 9px "JetBrains Mono", ui-monospace, monospace'
        ctx.fillText(title.toUpperCase(), 2, 8)
      }
    },
    [lanes, steps, title, reduced]
  )

  const canvasRef = useCanvas(draw, { reduced })

  return <canvas className="diagram__canvas" ref={canvasRef} aria-hidden="true" />
}

export default SyncDiagram
