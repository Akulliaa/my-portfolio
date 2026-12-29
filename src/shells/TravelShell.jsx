import { Suspense, lazy, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import Icon from '../components/Icon'
import VariantSwitch from '../components/VariantSwitch'
import { CHAPTER_VIEWS } from '../sections/chapters'
import { useTravel } from '../hooks/useTravel'
import { PROFILE } from '../data/portfolio'
import { TRAVEL_STOPS } from '../data/stops'

// three, R3F and drei are most of this page's JavaScript, loaded only when
// this shell is on. A visitor who stays on `score` never downloads a renderer.
const TravelWorld = lazy(() => import('../stage/TravelWorld'))

const hasWebGL = () => {
  try {
    const probe = document.createElement('canvas')
    return Boolean(probe.getContext('webgl2') || probe.getContext('webgl'))
  } catch {
    return false
  }
}

/**
 * The `travel` shell: a journey, not a page.
 *
 * There is no document scroll here. The chapters are **stops**, one per project for Work, laid
 * out along a curved line through a white corridor, and the camera flies the
 * leg between them: a wheel notch, an arrow key, a swipe or a click on the
 * line moves you one stop on, and the world swings past on the way. Arriving
 * is what reveals a chapter; leaving packs it away again.
 *
 * This is the one thing `score` cannot do. `score` is a document you read top
 * to bottom; here distance is real, the stops are places, and the space
 * between them is something you cross rather than something you skip.
 *
 * Two rules keep it from becoming the horizontal-scroll mistake:
 *
 *   - **Travel is never the only way to get anywhere.** Every stop is on the
 *     line indicator, one click away, and Home/End jump to the ends. You are
 *     never forced to fly past four chapters to reach the fifth.
 *   - **A long chapter still scrolls.** A panel taller than the window takes
 *     the wheel itself, and reaching its end stops there: leaving takes a
 *     separate, deliberate push, so nobody is thrown out mid-sentence.
 */
const TravelShell = ({ reduced, variant, controls }) => {
  const { t } = useTranslation()
  const [webgl, setWebgl] = useState(false)
  /** Project picked in the Stack chapter; its object stands in for the servers. */
  const [picked, setPicked] = useState(null)
  const { station, targetRef, push, go } = useTravel(TRAVEL_STOPS.length, { reduced })

  // Starting the graphics card takes a moment; let the text appear first.
  useEffect(() => {
    const timer = window.setTimeout(() => setWebgl(hasWebGL()), 60)
    return () => window.clearTimeout(timer)
  }, [])

  const active = TRAVEL_STOPS[station] ?? TRAVEL_STOPS[0]
  const next = TRAVEL_STOPS[station + 1]

  const nameOf = (stop) => stop.short ?? t(`nav.chapters.${stop.chapter}`)

  // Nothing scrolls here, so "#work" and friends have to be flown to.
  const followHash = (event) => {
    const hash = event.target.closest?.('a[href^="#"]')?.getAttribute('href').slice(1)
    const i = TRAVEL_STOPS.findIndex((stop) => stop.chapter === hash)
    if (i < 0) return
    event.preventDefault()
    go(i)
  }

  return (
    <div className="trv" data-tone={active.tone}>
      <div className="trv__world">
        {webgl ? (
          <Suspense fallback={null}>
            <TravelWorld
              targetRef={targetRef}
              theme={controls.theme}
              picked={picked}
              reduced={reduced}
            />
          </Suspense>
        ) : (
          <div className="trv__fallback" aria-hidden="true" />
        )}
        <p className="visually-hidden">{t('hero.stageAlt.travel')}</p>
      </div>

      <a className="skip-link" href="#pane">
        {t('nav.skipToContent')}
      </a>

      <header className="trv__bar">
        <p className="trv__ident">
          <span className="trv__mark" aria-hidden="true">
            LF
          </span>
          <span className="trv__who">{PROFILE.name}</span>
        </p>

        <div className="trv__controls">
          <VariantSwitch variant={variant} onChange={controls.onVariant} />
          <button
            type="button"
            className={`ctrl ${controls.audio ? 'is-on' : ''}`}
            data-audio-toggle=""
            onClick={controls.onToggleAudio}
            aria-pressed={controls.audio}
            title={controls.audio ? t('nav.audioOff') : t('nav.audioOn')}
          >
            <Icon name={controls.audio ? 'soundOn' : 'soundOff'} />
            <span className="visually-hidden">
              {controls.audio ? t('nav.audioOff') : t('nav.audioOn')}
            </span>
          </button>
          <button
            type="button"
            className="ctrl"
            onClick={controls.onToggleTheme}
            title={controls.theme === 'dark' ? t('nav.toLight') : t('nav.toDark')}
          >
            <Icon name={controls.theme === 'dark' ? 'sun' : 'moon'} />
            <span className="visually-hidden">
              {controls.theme === 'dark' ? t('nav.toLight') : t('nav.toDark')}
            </span>
          </button>
          <button
            type="button"
            className="ctrl ctrl--lang"
            onClick={controls.onToggleLanguage}
            title={controls.isFrench ? t('nav.switchToEnglish') : t('nav.switchToFrench')}
          >
            <span aria-hidden="true">
              <b className={!controls.isFrench ? 'is-active' : ''}>EN</b>
              <i>/</i>
              <b className={controls.isFrench ? 'is-active' : ''}>FR</b>
            </span>
            <span className="visually-hidden">
              {controls.isFrench ? t('nav.switchToEnglish') : t('nav.switchToFrench')}
            </span>
          </button>
        </div>
      </header>

      {/* One panel per stop, all mounted so nothing re-mounts mid-flight;
          only the one you are parked at is shown. */}
      <main id="pane" className="trv__stage" onClick={followHash}>
        {TRAVEL_STOPS.map((stop, i) => {
          const View = CHAPTER_VIEWS[stop.chapter]
          const state = i === station ? 'here' : i < station ? 'behind' : 'ahead'
          return (
            <section
              key={stop.key}
              className="trv__stop"
              data-state={state}
              data-side={i % 2 === 0 ? 'left' : 'right'}
              data-tone={stop.tone}
              data-project={stop.part}
              aria-hidden={i === station ? undefined : 'true'}
              inert={i !== station}
            >
              <p className="trv__marker" aria-hidden="true">
                <span className="trv__markerNum">{stop.num}</span>
                <span className="trv__markerName">
                  {stop.part ? t(`work.${stop.part}.title`) : nameOf(stop)}
                </span>
              </p>
              <div className="trv__pane" data-pane="">
                <View reduced={reduced} variant={variant} part={stop.part} onPick={setPicked} />
              </div>
            </section>
          )
        })}
      </main>

      {/* The line: where you are on it, and every stop one click away. */}
      <nav className="line" aria-label={t('nav.primary')}>
        <ol>
          {TRAVEL_STOPS.map((stop, i) => (
            <li
              key={stop.key}
              className={i === station ? 'is-here' : ''}
              data-project={stop.part}
            >
              <button
                type="button"
                onClick={() => go(i)}
                aria-current={i === station ? 'true' : undefined}
              >
                <span className="line__dot" aria-hidden="true" />
                {!stop.part && (
                  <span className="line__num" aria-hidden="true">
                    {stop.num}
                  </span>
                )}
                <span className="line__label">{nameOf(stop)}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>

      {/* Names what is coming, and gets there without finishing this panel. */}
      {next && (
        <button type="button" className="trv__next" style={{ '--push': push }} onClick={() => go(station + 1)}>
          <span className="trv__nextLabel">{t('travel.next')}</span>
          {nameOf(next)}
          <Icon name="arrow" size={14} />
        </button>
      )}
    </div>
  )
}

export default TravelShell
