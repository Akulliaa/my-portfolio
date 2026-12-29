import { useCallback, useEffect, useState } from 'react'
import { DEFAULT_VARIANT, VARIANTS, VARIANT_IDS } from '../data/variants'

// Not `portfolio-variant`: that key was written on every visit, chosen or not,
// and would pin returning visitors to the old default.
const STORAGE_KEY = 'portfolio-variant-choice'

const detectVariant = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (VARIANT_IDS.includes(stored)) return stored
  } catch {
    // localStorage can be unavailable (private mode, blocked cookies).
  }
  return DEFAULT_VARIANT
}

/**
 * Which art direction the page is wearing.
 *
 * Written to `<body data-variant>` so the whole stylesheet can respond, and
 * persisted, because a visitor who picked one should not have to pick again.
 * Choosing a variant also moves to the light or dark setting it was designed
 * in — the paper variant in ink mode is a different, worse drawing — but the
 * day/night toggle keeps working from there.
 */
export const useVariant = (setTheme) => {
  const [variant, setVariantState] = useState(detectVariant)

  useEffect(() => {
    document.body.dataset.variant = variant
  }, [variant])

  const setVariant = useCallback(
    (next) => {
      if (!VARIANT_IDS.includes(next)) return
      try {
        localStorage.setItem(STORAGE_KEY, next)
      } catch {
        // Persisting the preference is best effort only.
      }
      setVariantState((current) => {
        if (current === next) return current
        const spec = VARIANTS.find((item) => item.id === next)
        if (spec && setTheme) setTheme(spec.defaultTheme)
        return next
      })
    },
    [setTheme]
  )

  return { variant, setVariant }
}
