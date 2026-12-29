/**
 * Small seeded PRNG (mulberry32).
 *
 * Everything generated on this page — the score, the dust, the fog — is
 * derived from a seed rather than Math.random, so a given bar of music looks
 * and sounds the same on every machine and on every reload. That makes the
 * visuals reproducible when something needs debugging, and lets the audio and
 * the drawing agree without passing note lists between them.
 */

/** Returns a function producing floats in [0, 1) from a 32-bit seed. */
export const mulberry32 = (seed) => {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Deterministic hash of a string, for seeding from a name. */
export const hashString = (str) => {
  let h = 2166136261
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}
