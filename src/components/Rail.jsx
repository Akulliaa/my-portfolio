import { useTranslation } from 'react-i18next'
import { CHAPTERS } from '../data/portfolio'

/**
 * The chapter rail, fixed to the right edge on wide screens.
 *
 * It doubles as the page's progress indicator — the tick next to the active
 * chapter extends — so the reader always knows how much score is left. Hidden
 * below 1080px, where the menu in the header takes over.
 */
const Rail = ({ active }) => {
  const { t } = useTranslation()

  return (
    <nav className="rail" aria-label={t('nav.primary')}>
      <ol className="rail__list">
        {CHAPTERS.map((chapter) => (
          <li key={chapter.id} className={active === chapter.id ? 'is-active' : ''}>
            <a href={`#${chapter.id}`} data-tone={chapter.tone}>
              <span className="rail__tick" aria-hidden="true" />
              <span className="rail__num" aria-hidden="true">
                {chapter.num}
              </span>
              <span className="rail__label">{t(`nav.chapters.${chapter.id}`)}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  )
}

export default Rail
