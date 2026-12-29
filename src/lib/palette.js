/**
 * Canvas colours, read from CSS rather than duplicated in JS.
 *
 * The two themes are defined once in `_tokens.scss`. Everything drawn on a
 * canvas reads the same custom properties, so switching to the paper theme
 * repaints the roll, the fog and the timeline without a second palette
 * existing anywhere in the code.
 */

const KEYS = [
  'mode',
  'ink',
  'ink-soft',
  'line',
  'line-strong',
  'key',
  'key-dark',
  'gold',
  'violet',
  'cinnabar',
  'text',
  'muted',
]

let cache = null
let cachedFor = null

/** Current canvas palette. Cheap after the first call per theme and variant. */
export const readPalette = () => {
  const theme = `${document.body.className}|${document.body.dataset.variant || ''}`
  if (cache && cachedFor === theme) return cache

  const style = getComputedStyle(document.body)
  const next = {}
  for (const key of KEYS) {
    next[key] = style.getPropertyValue(`--canvas-${key}`).trim() || '#888888'
  }

  // Glow has to add light on ink and subtract it on paper, or the paper theme
  // ends up with washed-out beige smears where the dark theme has bloom.
  next.glow = next.mode === 'light' ? 'multiply' : 'lighter'

  cache = next
  cachedFor = theme
  return next
}

/** Drops the cache, so the next frame picks the new theme up. */
export const invalidatePalette = () => {
  cache = null
  cachedFor = null
}

/**
 * `rgba()` from one of the palette's hex colours.
 * Canvas has no equivalent of `color-mix`, and parsing a short hex every frame
 * is wasteful, so results are memoised on the string pair.
 */
const alphaCache = new Map()

export const withAlpha = (hex, alpha) => {
  const key = `${hex}|${alpha}`
  const hit = alphaCache.get(key)
  if (hit) return hit

  let r = 136
  let g = 136
  let b = 136

  if (hex.startsWith('#')) {
    const body = hex.length === 4 ? hex.slice(1).replace(/./g, (c) => c + c) : hex.slice(1, 7)
    const int = parseInt(body, 16)
    if (!Number.isNaN(int)) {
      r = (int >> 16) & 255
      g = (int >> 8) & 255
      b = int & 255
    }
  }

  const out = `rgba(${r}, ${g}, ${b}, ${alpha})`
  if (alphaCache.size > 400) alphaCache.clear()
  alphaCache.set(key, out)
  return out
}
