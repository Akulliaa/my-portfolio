import { useCallback, useRef } from 'react'
import { useCanvas } from '../hooks/useCanvas'
import { usePointer } from '../hooks/usePointer'
import { readPalette, withAlpha } from '../lib/palette'
import { strike } from '../lib/audio'
import {
  BEATS_PER_BAR,
  HIGH_PITCH,
  LOW_PITCH,
  PITCH_SPAN,
  SECONDS_PER_BEAT,
  isAccidental,
  notesBetween,
} from '../lib/score'

/**
 * Where the keyboard stands, as a fraction of the width. It sits just clear of
 * the headline so the strike — the one moment worth watching — happens in the
 * empty half of the composition rather than behind the type.
 */
const KEY_AT = 0.54
const KEY_AT_COMPACT = 0.3
/** The still frame shown to reduced-motion visitors: a bar with something in it. */
const STATIC_BEAT = 10.5
/** Seconds a decoded label stays on screen after its note lands. */
const LABEL_LIFE = 2.8

const KIND_TONE = { bass: 'violet', comp: 'gold', lead: 'gold', event: 'cinnabar' }
const KIND_ALPHA = { bass: 0.62, comp: 0.5, lead: 1, event: 1 }

const roundRect = (ctx, x, y, w, h, r) => {
  const radius = Math.min(r, h / 2, w / 2)
  ctx.beginPath()
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, radius)
  else ctx.rect(x, y, w, h)
}

/**
 * The hero: a piano roll that is also a packet trace.
 *
 * Notes arrive from the right, strike a vertical keyboard, and vanish into it.
 * The ones carrying an event label arrive as machine vocabulary —
 * `sub_18004B2C0`, `512-byte mask` — and leave through the keys as plain
 * English drifting away behind the headline. That is the argument of the whole
 * page happening roughly once a bar.
 *
 * Plain Canvas 2D on purpose: a few hundred rounded rectangles a frame holds
 * 60fps on a throttled phone and needs no shader, no library, no fallback.
 */
const RollCanvas = ({ reduced = false, label }) => {
  const wrapRef = useRef(null)
  const pointer = usePointer(wrapRef)

  // Kept in refs: these change every frame and must not re-render React.
  const beatRef = useRef(0)
  const keysRef = useRef(new Map())
  const labelsRef = useRef([])

  const draw = useCallback(
    (ctx, { w, h, dt }) => {
      const c = readPalette()
      const compact = w < 760

      const keyW = compact ? 20 : 46
      const keyX = Math.max(compact ? 76 : 180, w * (compact ? KEY_AT_COMPACT : KEY_AT))
      const padTop = compact ? 34 : 40
      const padBottom = compact ? 18 : 40
      const laneH = Math.max(3, (h - padTop - padBottom) / PITCH_SPAN)
      const pxPerBeat = compact ? 58 : Math.max(74, Math.min(118, (w - keyX) / 7))

      const prevBeat = beatRef.current
      const beat = reduced ? STATIC_BEAT : prevBeat + dt / SECONDS_PER_BEAT
      beatRef.current = beat

      const yOf = (pitch) => padTop + (HIGH_PITCH - pitch) * laneH
      const xOf = (noteBeat) => keyX + (noteBeat - beat) * pxPerBeat

      const toBeat = beat + (w - keyX) / pxPerBeat + 1
      const notes = notesBetween(beat - 0.2, toBeat)

      // ---- strikes -------------------------------------------------------
      const keys = keysRef.current
      const labels = labelsRef.current

      if (!reduced && dt > 0) {
        for (const note of notesBetween(prevBeat, beat)) {
          if (note.beat <= prevBeat || note.beat > beat) continue
          keys.set(note.pitch, 1)
          strike(note.pitch, note.vel, note.kind)
          if (note.token && labels.length < 6) {
            labels.push({ text: note.token.legible, y: yOf(note.pitch), x: keyX - keyW - 14, life: 1 })
          }
        }
        for (const [pitch, energy] of keys) {
          const next = energy - dt * 1.7
          if (next <= 0) keys.delete(pitch)
          else keys.set(pitch, next)
        }
        for (let i = labels.length - 1; i >= 0; i -= 1) {
          labels[i].x -= dt * 26
          labels[i].life -= dt / LABEL_LIFE
          if (labels[i].life <= 0) labels.splice(i, 1)
        }
      } else if (reduced) {
        keys.clear()
        labels.length = 0
      }

      // ---- the roll, to the right of the keyboard only -------------------
      ctx.save()
      ctx.beginPath()
      ctx.rect(keyX, 0, w - keyX, h)
      ctx.clip()

      ctx.lineWidth = 1
      ctx.strokeStyle = withAlpha(c.line, 0.75)
      for (let pitch = LOW_PITCH; pitch <= HIGH_PITCH; pitch += 12) {
        const y = Math.round(yOf(pitch)) + 0.5
        ctx.beginPath()
        ctx.moveTo(keyX, y)
        ctx.lineTo(w, y)
        ctx.stroke()
      }

      const firstBar = Math.floor(beat / BEATS_PER_BAR)
      const lastBar = Math.ceil(toBeat / BEATS_PER_BAR)
      for (let bar = firstBar; bar <= lastBar; bar += 1) {
        const x = Math.round(xOf(bar * BEATS_PER_BAR)) + 0.5
        ctx.strokeStyle = withAlpha(c.line, 1)
        ctx.beginPath()
        ctx.moveTo(x, padTop * 0.5)
        ctx.lineTo(x, h - padBottom * 0.5)
        ctx.stroke()
      }

      const p = pointer.current
      const pointerBeat = p.active && p.x > keyX ? beat + (p.x - keyX) / pxPerBeat : null
      const tokenLabels = []

      for (const note of notes) {
        const rawX = xOf(note.beat)
        const rawW = Math.max(3, note.dur * pxPerBeat - 2)
        // Notes slide into the keys and are consumed by them.
        const x = Math.max(rawX, keyX)
        const noteW = rawX + rawW - x
        if (noteW <= 0 || x > w) continue

        const y = yOf(note.pitch)
        const barH = Math.max(2.5, laneH * 0.66)
        const tone = c[KIND_TONE[note.kind]]

        // Far notes are quieter, so the roll has depth instead of a flat wall.
        const approach = Math.max(0.42, 1 - (note.beat - beat) / 10)
        let alpha = KIND_ALPHA[note.kind] * approach
        let lift = 0

        if (pointerBeat !== null) {
          const dBeat = (note.beat + note.dur / 2 - pointerBeat) * pxPerBeat
          const dY = y + barH / 2 - p.y
          const dist = Math.hypot(dBeat, dY)
          if (dist < 180) {
            const pull = (1 - dist / 180) ** 2
            alpha = Math.min(1, alpha + pull * 0.8)
            lift = -pull * 8
          }
        }

        const landing = rawX < keyX + 26 ? 1 - Math.max(0, rawX - keyX) / 26 : 0

        ctx.fillStyle = withAlpha(tone, alpha)
        roundRect(ctx, x, y + lift, noteW, barH, barH / 2)
        ctx.fill()

        if (landing > 0 || note.kind === 'event' || lift < -1) {
          ctx.save()
          ctx.globalCompositeOperation = c.glow
          const bloom = Math.max(landing, note.kind === 'event' ? 0.45 : 0, -lift / 10)
          ctx.fillStyle = withAlpha(tone, 0.2 * bloom)
          roundRect(ctx, x - 9, y + lift - 9, noteW + 18, barH + 18, (barH + 18) / 2)
          ctx.fill()
          ctx.restore()
        }

        if (note.token && !compact) {
          tokenLabels.push({ text: note.token.opaque, x: x + noteW + 12, y: y + barH / 2, alpha })
        }
      }

      // Machine vocabulary riding in with its note.
      if (tokenLabels.length) {
        ctx.font = '500 12px "JetBrains Mono", ui-monospace, monospace'
        ctx.textBaseline = 'middle'
        ctx.textAlign = 'left'
        for (const item of tokenLabels) {
          ctx.fillStyle = withAlpha(c.muted, Math.min(0.95, item.alpha))
          ctx.fillText(item.text, item.x, item.y)
        }
      }

      ctx.restore()

      // ---- keyboard ------------------------------------------------------
      const keyLeft = keyX - keyW

      ctx.fillStyle = withAlpha(c['ink-soft'], 0.92)
      ctx.fillRect(keyLeft, 0, keyW, h)

      for (let pitch = LOW_PITCH; pitch <= HIGH_PITCH; pitch += 1) {
        const y = yOf(pitch)
        const black = isAccidental(pitch)
        const kw = black ? keyW * 0.58 : keyW
        const energy = keys.get(pitch) || 0

        ctx.fillStyle = black ? c['key-dark'] : c.key
        ctx.fillRect(keyX - kw, y, kw, Math.max(1, laneH - 1))

        if (energy > 0) {
          ctx.fillStyle = withAlpha(c.gold, energy * 0.95)
          ctx.fillRect(keyX - kw, y, kw, Math.max(1, laneH - 1))

          // The key's light spills into the empty half of the page. Radial,
          // not a band: a rectangle of gradient shows its own hard edges.
          ctx.save()
          ctx.globalCompositeOperation = c.glow
          const cy = y + laneH / 2
          const reach = 150
          const spill = ctx.createRadialGradient(keyLeft, cy, 0, keyLeft, cy, reach)
          spill.addColorStop(0, withAlpha(c.gold, energy * 0.34))
          spill.addColorStop(0.45, withAlpha(c.gold, energy * 0.1))
          spill.addColorStop(1, withAlpha(c.gold, 0))
          ctx.fillStyle = spill
          ctx.fillRect(keyLeft - reach, cy - reach, reach, reach * 2)
          ctx.restore()
        }
      }

      // The strike line itself.
      ctx.fillStyle = withAlpha(c.gold, 0.85)
      ctx.fillRect(Math.round(keyX) - 1, 0, 1.5, h)
      ctx.fillStyle = withAlpha(c.line, 1)
      ctx.fillRect(Math.round(keyLeft), 0, 1, h)

      // ---- decoded labels leaving through the keys -----------------------
      if (labels.length && !compact) {
        ctx.font = '500 12px "JetBrains Mono", ui-monospace, monospace'
        ctx.textBaseline = 'middle'
        ctx.textAlign = 'right'
        for (const item of labels) {
          const fade = Math.min(1, item.life * 1.6)
          ctx.fillStyle = withAlpha(c.gold, fade)
          ctx.fillText(item.text, item.x, item.y)
          const width = ctx.measureText(item.text).width
          ctx.strokeStyle = withAlpha(c.gold, fade * 0.3)
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.moveTo(item.x - width, item.y + 9.5)
          ctx.lineTo(item.x, item.y + 9.5)
          ctx.stroke()
        }
        ctx.textAlign = 'left'
      }

      // ---- edge fades ----------------------------------------------------
      const top = ctx.createLinearGradient(0, 0, 0, padTop + 24)
      top.addColorStop(0, withAlpha(c.ink, 1))
      top.addColorStop(1, withAlpha(c.ink, 0))
      ctx.fillStyle = top
      ctx.fillRect(keyLeft, 0, w - keyLeft, padTop + 24)

      const bottom = ctx.createLinearGradient(0, h - padBottom - 24, 0, h)
      bottom.addColorStop(0, withAlpha(c.ink, 0))
      bottom.addColorStop(1, withAlpha(c.ink, 1))
      ctx.fillStyle = bottom
      ctx.fillRect(keyLeft, h - padBottom - 24, w - keyLeft, padBottom + 24)

      const right = ctx.createLinearGradient(w - 140, 0, w, 0)
      right.addColorStop(0, withAlpha(c.ink, 0))
      right.addColorStop(1, withAlpha(c.ink, 0.92))
      ctx.fillStyle = right
      ctx.fillRect(w - 140, 0, 140, h)
    },
    [pointer, reduced]
  )

  const canvasRef = useCanvas(draw, { reduced })

  return (
    <div className="roll" ref={wrapRef}>
      <canvas className="roll__canvas" ref={canvasRef} role="img" aria-label={label} />
    </div>
  )
}

export default RollCanvas
