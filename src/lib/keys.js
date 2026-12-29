/** White keys of one octave, in semitones above C. */
const WHITE = [0, 2, 4, 5, 7, 9, 11]
const MIDDLE_C = 60

/** MIDI pitch of the nth white key (from 0, starting on middle C). */
export const whitePitch = (n) => MIDDLE_C + 12 * Math.floor(n / 7) + WHITE[n % 7]

/** MIDI pitch of the black key directly after the nth white key. */
export const blackPitch = (n) => whitePitch(n) + 1

/**
 * Pitch of a key in the generated keyboard model, from its part name: whites
 * run "White 1" to "White 14", and "Black n" follows the nth white from 0.
 * The loader turns spaces into underscores. Anything else is not a key.
 */
export const pitchOfPart = (name = '') => {
  const [, kind, n] = name.match(/^(White|Black)[ _](\d+)$/) ?? []
  if (!kind) return null
  return kind === 'White' ? whitePitch(Number(n) - 1) : blackPitch(Number(n))
}
