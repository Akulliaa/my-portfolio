import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import Icon from './Icon'
import VariantSwitch from './VariantSwitch'
import { CHAPTERS } from '../data/portfolio'

/**
 * The fixed header: identity on the left, the three switches on the right.
 *
 * Sound, theme and language are the only global controls, and they are the
 * only things up here. The chapter list lives in the rail on wide screens and
 * behind the menu button on narrow ones, so the header never becomes a
 * navigation bar competing with the page.
 */
const TopBar = ({
  name,
  active,
  theme,
  onToggleTheme,
  audio,
  onToggleAudio,
  variant,
  onVariant,
  isFrench,
  onToggleLanguage,
}) => {
  const { t } = useTranslation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [lifted, setLifted] = useState(false)

  useEffect(() => {
    const onScroll = () => setLifted(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!menuOpen) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    document.body.classList.add('is-locked')
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.classList.remove('is-locked')
      window.removeEventListener('keydown', onKey)
    }
  }, [menuOpen])

  return (
    <>
      <header className={`topbar ${lifted ? 'is-lifted' : ''}`}>
        <a className="topbar__mark" href="#hero">
          <span className="topbar__monogram" aria-hidden="true">
            LF
          </span>
          <span className="topbar__name">{name}</span>
        </a>

        <div className="topbar__controls">
          <VariantSwitch variant={variant} onChange={onVariant} />

          <button
            type="button"
            className={`ctrl ${audio ? 'is-on' : ''}`}
            data-audio-toggle=""
            onClick={onToggleAudio}
            aria-pressed={audio}
            title={audio ? t('nav.audioOff') : t('nav.audioOn')}
          >
            <Icon name={audio ? 'soundOn' : 'soundOff'} />
            <span className="visually-hidden">{audio ? t('nav.audioOff') : t('nav.audioOn')}</span>
          </button>

          <button
            type="button"
            className="ctrl"
            onClick={onToggleTheme}
            title={theme === 'dark' ? t('nav.toLight') : t('nav.toDark')}
          >
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
            <span className="visually-hidden">
              {theme === 'dark' ? t('nav.toLight') : t('nav.toDark')}
            </span>
          </button>

          <button
            type="button"
            className="ctrl ctrl--lang"
            onClick={onToggleLanguage}
            title={isFrench ? t('nav.switchToEnglish') : t('nav.switchToFrench')}
          >
            <span aria-hidden="true">
              <b className={!isFrench ? 'is-active' : ''}>EN</b>
              <i>/</i>
              <b className={isFrench ? 'is-active' : ''}>FR</b>
            </span>
            <span className="visually-hidden">
              {isFrench ? t('nav.switchToEnglish') : t('nav.switchToFrench')}
            </span>
          </button>

          <button
            type="button"
            className="ctrl ctrl--menu"
            onClick={() => setMenuOpen(true)}
            aria-expanded={menuOpen}
          >
            <Icon name="menu" />
            <span className="visually-hidden">{t('nav.openMenu')}</span>
          </button>
        </div>
      </header>

      {menuOpen && (
        <div className="sheet" role="dialog" aria-modal="true" aria-label={t('nav.primary')}>
          <button type="button" className="sheet__close" onClick={() => setMenuOpen(false)}>
            <Icon name="close" size={22} />
            <span className="visually-hidden">{t('nav.closeMenu')}</span>
          </button>
          <div className="sheet__variants">
            <p className="sheet__variantsLabel">{t('variants.label')}</p>
            <VariantSwitch variant={variant} onChange={onVariant} />
          </div>
          <nav className="sheet__nav">
            {CHAPTERS.map((chapter) => (
              <a
                key={chapter.id}
                href={`#${chapter.id}`}
                className={active === chapter.id ? 'is-active' : ''}
                onClick={() => setMenuOpen(false)}
              >
                <span className="sheet__num">{chapter.num}</span>
                {t(`nav.chapters.${chapter.id}`)}
              </a>
            ))}
          </nav>
        </div>
      )}
    </>
  )
}

export default TopBar
