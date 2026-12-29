/**
 * The generative score behind the hero.
 *
 * It is one object read two ways, which is the whole point of the page: a
 * piano roll and a packet trace are the same drawing. Bass notes are the
 * keepalive, the comp chords are state sync, and the sparse lead notes are
 * events — some of them carrying a label taken from the actual vocabulary of
 * the two projects below (month barrier, gzip frame, bit_count, RLS…).
 *
 * Bars are generated on demand from the bar index, so the stream is endless,
 * identical on every machine, and costs nothing to seek. Nothing is stored
 * except a small cache of recently visited bars.
 */

import { mulberry32 } from './rng'

export const TEMPO = 74
export const BEATS_PER_BAR = 4
export const STEPS_PER_BAR = 8
export const SECONDS_PER_BEAT = 60 / TEMPO

/** Lowest and highest key drawn on the roll, as MIDI note numbers. */
export const LOW_PITCH = 36
export const HIGH_PITCH = 88
export const PITCH_SPAN = HIGH_PITCH - LOW_PITCH + 1

/** i – III – VI – V in D minor: one bar each, looping every four bars. */
const PROGRESSION = [
  { root: 38, chord: [0, 3, 7, 10, 14] }, // Dm9
  { root: 41, chord: [0, 4, 7, 11] }, // Fmaj7
  { root: 34, chord: [0, 4, 7, 11] }, // Bbmaj7
  { root: 33, chord: [0, 4, 7, 10] }, // A7
]

/** D minor pentatonic, with a 9th available as a passing tone. */
const PENTATONIC = [0, 3, 5, 7, 10]
const PASSING = 2

/**
 * Labels that ride on event notes. Every one of these is real vocabulary from
 * the Tale of Immortal mod or Noita Kirja — the point is lost if they are
 * invented. `opaque` is what the machine says, `legible` what it means; the
 * renderer resolves one into the other as the note passes the playhead.
 */
export const TOKENS = [
  { opaque: 'sub_18004B2C0', legible: 'StartBattle' },
  { opaque: 'MonthReady', legible: 'month barrier' },
  { opaque: 'MonthCommit', legible: 'host commits' },
  { opaque: 'READY', legible: 'freeze' },
  { opaque: '0x1F8B', legible: 'gzip frame' },
  { opaque: 'chunk[7/19]', legible: 'save transfer' },
  { opaque: 'UDP 0x06', legible: 'keepalive' },
  { opaque: 'HarmonyX', legible: 'runtime patch' },
  { opaque: 'IL2CPP', legible: 'no source' },
  { opaque: 'bit_count()', legible: '% explored' },
  { opaque: '512-byte mask', legible: 'fog chunk' },
  { opaque: '64 × 64', legible: 'map cell' },
  { opaque: 'SECURITY DEFINER', legible: 'server rule' },
  { opaque: 'sha256(key)', legible: 'player auth' },
  { opaque: 'FNV-1a', legible: 'mod version' },
  { opaque: 'ᛗᛇᚱ', legible: 'decoded' },
]

const cache = new Map()
const CACHE_LIMIT = 96

/** Clamp a pitch into a range by folding whole octaves, never semitones. */
const foldInto = (pitch, lo, hi) => {
  let p = pitch
  while (p < lo) p += 12
  while (p > hi) p -= 12
  return p
}

const buildBar = (index) => {
  const rand = mulberry32(0x9e3779b1 ^ (index * 2654435761))
  const bar = PROGRESSION[((index % PROGRESSION.length) + PROGRESSION.length) % PROGRESSION.length]
  const barBeat = index * BEATS_PER_BAR
  const step = BEATS_PER_BAR / STEPS_PER_BAR
  const notes = []

  // Keepalive: a low pulse on the strong beats, with an optional pickup.
  const bassPitch = foldInto(bar.root, 36, 47)
  notes.push({ beat: barBeat, dur: 1.6, pitch: bassPitch, vel: 0.95, kind: 'bass' })
  notes.push({ beat: barBeat + 2 * step, dur: 1.1, pitch: bassPitch + 7, vel: 0.6, kind: 'bass' })
  if (rand() < 0.45) {
    notes.push({ beat: barBeat + 6 * step, dur: 0.6, pitch: bassPitch, vel: 0.5, kind: 'bass' })
  }

  // State sync: the chord, voiced in the middle of the keyboard.
  const compStart = rand() < 0.5 ? 0 : step
  bar.chord.slice(1).forEach((interval, i) => {
    notes.push({
      beat: barBeat + compStart + i * 0.06,
      dur: 2.2 + rand() * 0.8,
      pitch: foldInto(bar.root + interval, 52 + i * 2, 69),
      vel: 0.34 + rand() * 0.12,
      kind: 'comp',
    })
  })
  if (rand() < 0.55) {
    bar.chord.slice(0, 3).forEach((interval, i) => {
      notes.push({
        beat: barBeat + 5 * step,
        dur: 1.1,
        pitch: foldInto(bar.root + interval, 55 + i * 3, 69),
        vel: 0.26,
        kind: 'comp',
      })
    })
  }

  // Events: sparse, high, and the only notes allowed to speak.
  const leads = []
  for (let s = 1; s < STEPS_PER_BAR; s += 1) {
    if (rand() > 0.3) continue
    const degree = rand() < 0.14 ? PASSING : PENTATONIC[Math.floor(rand() * PENTATONIC.length)]
    const octave = 12 * (rand() < 0.4 ? 3 : 2)
    leads.push({
      beat: barBeat + s * step,
      dur: 0.35 + rand() * 0.75,
      pitch: foldInto(38 + degree + octave, 69, 88),
      vel: 0.55 + rand() * 0.4,
      kind: 'lead',
    })
  }

  if (leads.length && rand() < 0.62) {
    const chosen = leads[Math.floor(rand() * leads.length)]
    chosen.kind = 'event'
    chosen.dur = Math.max(chosen.dur, 0.7)
    chosen.vel = 1
    chosen.token = TOKENS[Math.floor(rand() * TOKENS.length)]
  }

  notes.push(...leads)
  notes.sort((a, b) => a.beat - b.beat)
  return notes
}

/** Notes of one bar, absolute-beat timed. Cached; safe to call every frame. */
export const getBar = (index) => {
  const hit = cache.get(index)
  if (hit) return hit

  const notes = buildBar(index)
  cache.set(index, notes)
  if (cache.size > CACHE_LIMIT) cache.delete(cache.keys().next().value)
  return notes
}

/** Every note whose body overlaps the beat window, in order. */
export const notesBetween = (fromBeat, toBeat) => {
  const first = Math.floor(fromBeat / BEATS_PER_BAR) - 1
  const last = Math.ceil(toBeat / BEATS_PER_BAR)
  const out = []
  for (let b = first; b <= last; b += 1) {
    for (const note of getBar(b)) {
      if (note.beat + note.dur >= fromBeat && note.beat <= toBeat) out.push(note)
    }
  }
  return out
}

/** Equal temperament, A4 = 440 Hz. */
export const midiToFreq = (midi) => 440 * 2 ** ((midi - 69) / 12)

/** True for the black keys of the keyboard strip. */
export const isAccidental = (midi) => [1, 3, 6, 8, 10].includes(((midi % 12) + 12) % 12)
