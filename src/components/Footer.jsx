import { useTranslation } from 'react-i18next'
import Icon from './Icon'
import { PROFILE } from '../data/portfolio'

/**
 * Colophon rather than a sitemap.
 *
 * How the page is made is part of what it is arguing, so it says so: no
 * animation library, no WebGL, no audio files. Everything moving above was
 * written here.
 */
const Footer = () => {
  const { t } = useTranslation()
  const year = new Date().getFullYear()

  return (
    <footer className="footer">
      <div className="footer__inner">
        <p className="footer__colophon">{t('footer.colophon')}</p>

        <div className="footer__meta">
          <a
            className="footer__source"
            href="https://github.com/Akulliaa/my-portfolio"
            target="_blank"
            rel="noreferrer noopener"
          >
            {t('footer.source')}
            <Icon name="arrow" size={14} />
          </a>
          <p className="footer__rights">
            © {year} {PROFILE.name} · {t('footer.madeIn')}
          </p>
        </div>
      </div>

      <a className="footer__top" href="#hero">
        {t('nav.toTop')}
      </a>
    </footer>
  )
}

export default Footer
