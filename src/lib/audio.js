/**
 * The page's instrument: a small Web Audio synth, no samples.
 *
 * Noita Kirja synthesises its ambience in the browser rather than shipping
 * audio files, and this page does the same, for the same reason — it costs
 * nothing to download and it cannot be out of tune with what is on screen.
 *
 * Sound is off until someone asks for it. The AudioContext is created inside
 * that click, which is also the gesture browsers require, and it is suspended
 * again the moment the sound is turned back off.
 */

import { midiToFreq } from './score'

const STORAGE_KEY = 'portfolio-audio'
const MAX_VOICES = 12

let ctx = null
let master = null
let delaySend = null
let enabled = false
let voices = 0

const listeners = new Set()

const notify = () => {
  for (const fn of listeners) fn(enabled)
}

const build = () => {
  const Ctx = window.AudioContext || window.webkitAudioContext
  if (!Ctx) return false

  ctx = new Ctx()

  master = ctx.createGain()
  master.gain.value = 0

  // Gentle bus compression: the comp chords and a struck lead can otherwise
  // stack into something harsh on the strong beats.
  const bus = ctx.createDynamicsCompressor()
  bus.threshold.value = -24
  bus.ratio.value = 4
  bus.attack.value = 0.005
  bus.release.value = 0.25

  // A quarter-note echo, filtered dark, to give the roll some room.
  const delay = ctx.createDelay(1)
  delay.delayTime.value = 0.405
  const feedback = ctx.createGain()
  feedback.gain.value = 0.32
  const damp = ctx.createBiquadFilter()
  damp.type = 'lowpass'
  damp.frequency.value = 1800
  delaySend = ctx.createGain()
  delaySend.gain.value = 1

  delaySend.connect(delay)
  delay.connect(damp)
  damp.connect(feedback)
  feedback.connect(delay)
  damp.connect(master)

  master.connect(bus)
  bus.connect(ctx.destination)
  return true
}

const ramp = (target, rise = 0.6) => {
  if (!ctx || !master) return
  const t = ctx.currentTime
  master.gain.cancelScheduledValues(t)
  master.gain.setValueAtTime(master.gain.value, t)
  master.gain.linearRampToValueAtTime(target, t + (target > 0 ? rise : 0.25))
}

/** Timbre per note kind. Kept small: four voices is already a quartet. */
const VOICES = {
  bass: { type: 'triangle', gain: 0.26, decay: 1.4, cutoff: 420, send: 0.1 },
  comp: { type: 'sine', gain: 0.1, decay: 2.6, cutoff: 1500, send: 0.35 },
  lead: { type: 'sine', gain: 0.17, decay: 1.5, cutoff: 3600, send: 0.5 },
  event: { type: 'triangle', gain: 0.2, decay: 2, cutoff: 4800, send: 0.6 },
}

/** Play one note. Silently does nothing while the sound is off. */
export const strike = (pitch, velocity = 1, kind = 'lead') => {
  if (!enabled || !ctx || ctx.state !== 'running' || voices >= MAX_VOICES) return

  const spec = VOICES[kind] || VOICES.lead
  const t = ctx.currentTime
  const freq = midiToFreq(pitch)
  const peak = spec.gain * (0.35 + 0.65 * velocity)

  const env = ctx.createGain()
  env.gain.setValueAtTime(0, t)
  env.gain.linearRampToValueAtTime(peak, t + (kind === 'comp' ? 0.09 : 0.006))
  env.gain.exponentialRampToValueAtTime(0.0001, t + spec.decay)

  const tone = ctx.createBiquadFilter()
  tone.type = 'lowpass'
  tone.frequency.setValueAtTime(spec.cutoff, t)
  tone.frequency.exponentialRampToValueAtTime(Math.max(180, spec.cutoff * 0.3), t + spec.decay)

  const osc = ctx.createOscillator()
  osc.type = spec.type
  osc.frequency.value = freq

  osc.connect(tone)
  tone.connect(env)
  env.connect(master)

  const send = ctx.createGain()
  send.gain.value = spec.send
  env.connect(send)
  send.connect(delaySend)

  // The bell partial is what makes a lead read as a struck string rather than
  // a test tone. Only the top voices get it; on the bass it just muddies.
  let partial = null
  if (kind === 'lead' || kind === 'event') {
    partial = ctx.createOscillator()
    partial.type = 'sine'
    partial.frequency.value = freq * 2.01
    const partialGain = ctx.createGain()
    partialGain.gain.setValueAtTime(0, t)
    partialGain.gain.linearRampToValueAtTime(peak * 0.3, t + 0.004)
    partialGain.gain.exponentialRampToValueAtTime(0.0001, t + spec.decay * 0.5)
    partial.connect(partialGain)
    partialGain.connect(master)
    partial.start(t)
    partial.stop(t + spec.decay)
  }

  voices += 1
  osc.onended = () => {
    voices -= 1
    env.disconnect()
    send.disconnect()
  }

  osc.start(t)
  osc.stop(t + spec.decay)
}

/**
 * Play a key somebody pressed. Pressing a piano key is asking to hear it, so
 * this turns the sound on if it was off; the header button shows that and
 * still turns it back off. Must be called from a user gesture.
 */
export const press = (pitch) => {
  if (!enabled) {
    setEnabled(true)
    // The usual slow fade-in would swallow the first note.
    ramp(0.55, 0.02)
  }
  if (!ctx) return
  if (ctx.state === 'running') strike(pitch, 1)
  else ctx.resume().then(() => strike(pitch, 1))
}

/** Turn the sound on or off. Must be called from a user gesture the first time. */
export const setEnabled = (next) => {
  if (next === enabled) return enabled

  if (next) {
    if (!ctx && !build()) return false
    if (ctx.state === 'suspended') ctx.resume()
    enabled = true
    ramp(0.55)
  } else {
    enabled = false
    ramp(0)
    // Let the tail finish before parking the context.
    const parked = ctx
    window.setTimeout(() => {
      if (!enabled && parked && parked.state === 'running') parked.suspend()
    }, 600)
  }

  try {
    localStorage.setItem(STORAGE_KEY, next ? 'on' : 'off')
  } catch {
    // Persisting the preference is best effort only.
  }

  notify()
  return enabled
}

export const isEnabled = () => enabled

/** Was the sound left on at the end of the last visit? */
export const wasEnabled = () => {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'on'
  } catch {
    return false
  }
}

export const onChange = (fn) => {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
