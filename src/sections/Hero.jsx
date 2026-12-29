import { useTranslation } from 'react-i18next'
import HeroStage from '../components/HeroStage'
import { PROFILE } from '../data/portfolio'

/** One span per letter, so the name can be dealt out like cards. */
const Letters = ({ word }) => (
  <span className="hero__word">
    {Array.from(word).map((char, i) => (
      // Index keys are correct here: the list is positional by nature.
      <span className="hero__letter" style={{ '--i': i }} key={`${char}-${i}`}>
        {char}
      </span>
    ))}
  </span>
)

/**
 * Chapter 01.
 *
 * The roll runs behind everything, the name sits over it hard against the left
 * edge, and the first two sentences say what the rest of the page is going to
 * prove. Nothing here moves when the visitor asks for stillness.
 */
const Hero = ({ reduced, variant }) => {
  const { t } = useTranslation()
  const [first, last] = PROFILE.name.split(' ')

  return (
    <section id="hero" className="hero" data-tone="gold">
      <HeroStage variant={variant} reduced={reduced} />

      <div className="hero__veil" aria-hidden="true" />

      <div className="hero__content">
        <p className="hero__eyebrow">{t('hero.eyebrow')}</p>

        <h1 className="hero__name">
          <Letters word={first} />
          <Letters word={last} />
        </h1>

        <p className="hero__thesis">{t('hero.thesis')}</p>
        <p className="hero__intro">{t('hero.intro')}</p>

        <p className="hero__status">
          <span className="pulse" aria-hidden="true" />
          {t('hero.status')}
        </p>

        <div className="hero__cta">
          <a className="btn btn--primary" href="#work">
            {t('hero.ctaWork')}
          </a>
          <a className="btn" href="#signal">
            {t('hero.ctaContact')}
          </a>
        </div>
      </div>

      <a className="hero__scroll" href="#thesis">
        <span>{t('hero.scroll')}</span>
        <span className="hero__scrollLine" aria-hidden="true" />
      </a>
    </section>
  )
}

export default Hero
