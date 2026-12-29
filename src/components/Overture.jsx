import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

const SESSION_KEY = 'portfolio-overture'
const DURATION = 2000

const seenThisSession = () => {
  try {
    return sessionStorage.getItem(SESSION_KEY) === '1'
  } catch {
    return false
  }
}

/**
 * The two seconds before the page: the name coming into focus.
 *
 * It exists because the whole site is about something unreadable becoming
 * readable, and the first thing a visitor sees should already be doing that.
 * It is also the one thing on a portfolio that is guaranteed to be in the way,
 * so: skipped entirely on reduced motion, skipped on every visit after the
 * first in a session, and dismissed by any key, click or scroll.
 */
const Overture = ({ name, reduced }) => {
  const { t } = useTranslation()
  const [state, setState] = useState(() => (reduced || seenThisSession() ? 'gone' : 'playing'))

  useEffect(() => {
    if (state !== 'playing') return undefined

    const dismiss = () => setState((current) => (current === 'playing' ? 'leaving' : current))

    const timer = window.setTimeout(dismiss, DURATION)

    window.addEventListener('keydown', dismiss)
    window.addEventListener('pointerdown', dismiss)
    window.addEventListener('wheel', dismiss, { passive: true })
    document.body.classList.add('is-overture')

    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('keydown', dismiss)
      window.removeEventListener('pointerdown', dismiss)
      window.removeEventListener('wheel', dismiss)
    }
  }, [state])

  useEffect(() => {
    if (state === 'playing') return
    document.body.classList.remove('is-overture')
    try {
      sessionStorage.setItem(SESSION_KEY, '1')
    } catch {
      // A visitor blocking storage simply sees it again. No harm done.
    }
    if (state === 'leaving') {
      const timer = window.setTimeout(() => setState('gone'), 900)
      return () => window.clearTimeout(timer)
    }
    return undefined
  }, [state])

  if (state === 'gone') return null

  const letters = Array.from(name)

  return (
    <div className={`overture ${state === 'leaving' ? 'is-leaving' : ''}`}>
      <div className="overture__inner">
        <p className="overture__label" aria-hidden="true">
          {t('overture.label')}
        </p>
        <p className="overture__name">
          {letters.map((char, i) => (
            // Index keys are correct here: the list is positional by nature.
            <span className="overture__letter" style={{ '--i': i }} key={`${char}-${i}`}>
              {char === ' ' ? ' ' : char}
            </span>
          ))}
        </p>
        <span className="overture__bar" aria-hidden="true" />
      </div>
      <button type="button" className="overture__skip" onClick={() => setState('leaving')}>
        {t('overture.skip')}
      </button>
    </div>
  )
}

export default Overture
