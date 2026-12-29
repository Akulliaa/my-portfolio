import { useEffect, useRef } from 'react'
import { subscribe } from '../lib/ticker'
import { mulberry32, hashString } from '../lib/rng'

/**
 * Block and geometric glyphs, deliberately not characters from a real writing
 * system: a decorative script that pretends to mean something is exactly the
 * kind of claim this site refuses to make. These stand for a cipher, which is
 * what they are — and unlike runes they render in the fallback font on every
 * platform instead of coming out as empty boxes.
 */
const GLYPHS = '▚▞▟▙▛▜▖▗▘▝░▒▓◣◢◤◥◧◨◩◪▤▥▦▧▨▩╳╱╲┼╬╪╫'

/** Seconds a character spends scrambling before it settles. */
const SETTLE = 0.42
/** How far from the pointer, in pixels, the decoding lens reaches. */
const LENS = 110
/** Nobody should be forced to wave a mouse to read a sentence. */
const AUTO_DELAY = 2.6
const AUTO_SPEED = 0.55

/**
 * A line of text that starts unreadable and resolves under the pointer.
 *
 * Reading it is never a requirement: the line decodes itself a couple of
 * seconds after it comes into view, the real sentence is always in the DOM for
 * assistive technology and for search engines, and reduced-motion visitors are
 * given it outright.
 *
 * Each character is a real glyph with the cipher glyph layered over it, so the
 * line keeps its final width from the first frame and nothing reflows while it
 * decodes.
 */
const Decoder = ({ text, className = '' }) => {
  const hostRef = useRef(null)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return undefined

    const chars = Array.from(host.querySelectorAll('[data-char]'))
    if (!chars.length) return undefined

    const settle = (el) => el.classList.add('is-clear')

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      chars.forEach(settle)
      return undefined
    }

    const rand = mulberry32(hashString(text))
    const masks = chars.map((el) => el.querySelector('.decoder__mask'))
    /** -1 = untouched, otherwise seconds since the lens reached it. */
    const state = chars.map((el) => (el.dataset.char === ' ' ? SETTLE : -1))
    const centres = []

    let visible = false
    let elapsed = 0
    let pointerX = null
    let pointerY = null
    let scrambleTick = 0
    let unsubscribe = null

    const stop = () => {
      if (unsubscribe) {
        unsubscribe()
        unsubscribe = null
      }
    }

    const measure = () => {
      const base = host.getBoundingClientRect()
      centres.length = 0
      chars.forEach((el) => {
        const rect = el.getBoundingClientRect()
        centres.push({
          x: rect.left - base.left + rect.width / 2,
          y: rect.top - base.top + rect.height / 2,
        })
      })
    }

    const frame = (dt) => {
      if (!visible) return
      // Hidden `travel` panels still intersect; wait until this one is shown.
      if (host.checkVisibility?.({ visibilityProperty: true }) === false) return
      elapsed += dt
      scrambleTick += dt

      const autoEdge = (elapsed - AUTO_DELAY) * AUTO_SPEED * chars.length
      const rescramble = scrambleTick > 0.055
      if (rescramble) scrambleTick = 0

      let settled = 0

      for (let i = 0; i < chars.length; i += 1) {
        if (state[i] >= SETTLE) {
          settled += 1
          continue
        }

        if (state[i] < 0) {
          const inLens =
            pointerX !== null &&
            centres[i] &&
            Math.hypot(centres[i].x - pointerX, centres[i].y - pointerY) < LENS
          if (inLens || i < autoEdge) state[i] = 0
        }

        if (state[i] >= 0) {
          state[i] += dt
          if (state[i] >= SETTLE) {
            settle(chars[i])
            settled += 1
            continue
          }
        }

        if (rescramble) masks[i].textContent = GLYPHS[Math.floor(rand() * GLYPHS.length)]
      }

      if (settled === chars.length) stop()
    }

    const onMove = (event) => {
      const rect = host.getBoundingClientRect()
      pointerX = event.clientX - rect.left
      pointerY = event.clientY - rect.top
    }
    const onLeave = () => {
      pointerX = null
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
        if (visible) {
          measure()
          if (!unsubscribe) unsubscribe = subscribe(frame)
        } else {
          stop()
        }
      },
      { threshold: 0.4 }
    )

    // Start scrambled rather than showing the answer for one frame.
    chars.forEach((el, i) => {
      if (state[i] < SETTLE) masks[i].textContent = GLYPHS[Math.floor(rand() * GLYPHS.length)]
      else settle(el)
    })

    observer.observe(host)
    host.addEventListener('pointermove', onMove, { passive: true })
    host.addEventListener('pointerleave', onLeave, { passive: true })
    window.addEventListener('resize', measure)

    return () => {
      observer.disconnect()
      host.removeEventListener('pointermove', onMove)
      host.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('resize', measure)
      stop()
    }
  }, [text])

  return (
    <p className={`decoder ${className}`.trim()} ref={hostRef}>
      <span className="visually-hidden">{text}</span>
      <span aria-hidden="true">
        {/* Grouped by word, or a line could break between any two letters.
            Index keys are correct here: the list is positional by nature. */}
        {text.split(/( )/).map((word, w) => (
          <span className={word === ' ' ? undefined : 'decoder__word'} key={w}>
            {Array.from(word).map((char, i) => (
              <span className="decoder__char" data-char={char} key={i}>
                <span className="decoder__real">{char}</span>
                <span className="decoder__mask" />
              </span>
            ))}
          </span>
        ))}
      </span>
    </p>
  )
}

export default Decoder
