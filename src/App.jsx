import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import ScoreShell from './shells/ScoreShell'
import TravelShell from './shells/TravelShell'

import { useTheme } from './hooks/useTheme'
import { useDocumentLanguage } from './hooks/useDocumentLanguage'
import { useReducedMotion } from './hooks/useReducedMotion'
import { useVariant } from './hooks/useVariant'

import { invalidatePalette } from './lib/palette'
import { isEnabled, onChange, setEnabled, wasEnabled } from './lib/audio'

/**
 * Two shells, one set of facts.
 *
 * App owns everything the shells share — theme, language, sound, which
 * architecture is on — and then gets out of the way. The shells are free to
 * disagree completely about what a page is.
 */
const SHELLS = {
  score: ScoreShell,
  travel: TravelShell,
}

const App = () => {
  const { i18n } = useTranslation()
  const { theme, toggleTheme, setTheme } = useTheme()
  const { variant, setVariant } = useVariant(setTheme)
  const reduced = useReducedMotion()
  const [audio, setAudio] = useState(isEnabled)

  useDocumentLanguage()

  // Canvases read their colours from CSS, so a change of theme or of art
  // direction has to drop the cached palette before the next frame is drawn.
  useEffect(() => {
    invalidatePalette()
  }, [theme, variant])

  useEffect(() => onChange(setAudio), [])

  // A visitor who left the sound on last time still has to click once: a page
  // cannot start an AudioContext on its own, and should not try.
  useEffect(() => {
    if (!wasEnabled() || reduced) return undefined
    // The sound button is left to its own click: arming here as well would turn
    // the sound on at the press and straight back off at the release.
    const arm = (event) => {
      if (!event.target.closest?.('[data-audio-toggle]')) setEnabled(true)
    }
    window.addEventListener('pointerdown', arm, { once: true })
    window.addEventListener('keydown', arm, { once: true })
    return () => {
      window.removeEventListener('pointerdown', arm)
      window.removeEventListener('keydown', arm)
    }
  }, [reduced])

  const toggleAudio = useCallback(() => setEnabled(!isEnabled()), [])
  const isFrench = i18n.language === 'fr'

  const controls = useMemo(
    () => ({
      theme,
      onToggleTheme: toggleTheme,
      onTheme: setTheme,
      audio,
      onToggleAudio: toggleAudio,
      variant,
      onVariant: setVariant,
      isFrench,
      onToggleLanguage: () => i18n.changeLanguage(isFrench ? 'en' : 'fr'),
    }),
    [theme, toggleTheme, setTheme, audio, toggleAudio, variant, setVariant, isFrench, i18n]
  )

  const Shell = SHELLS[variant] ?? TravelShell

  return <Shell reduced={reduced} variant={variant} controls={controls} />
}

export default App
