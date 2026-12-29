import { useTranslation } from 'react-i18next'
import Overture from '../components/Overture'
import TopBar from '../components/TopBar'
import Rail from '../components/Rail'
import Footer from '../components/Footer'
import { CHAPTER_VIEWS } from '../sections/chapters'
import { useActiveChapter } from '../hooks/useActiveChapter'
import { CHAPTERS, PROFILE } from '../data/portfolio'

const CHAPTER_IDS = CHAPTERS.map((chapter) => chapter.id)

/**
 * The `score` shell: a document.
 *
 * One continuous vertical column, six chapters, a fixed header and a chapter
 * rail that doubles as a progress indicator. This is the shape a portfolio is
 * normally expected to have, done properly — and the one a recruiter in a
 * hurry can skim without learning anything new.
 */
const ScoreShell = ({ reduced, variant, controls }) => {
  const { t } = useTranslation()
  const active = useActiveChapter(CHAPTER_IDS)

  return (
    <>
      <Overture name={PROFILE.name} reduced={reduced} />

      <a className="skip-link" href="#main">
        {t('nav.skipToContent')}
      </a>

      <TopBar name={PROFILE.name} active={active} {...controls} />
      <Rail active={active} />

      <main id="main">
        {CHAPTERS.map((chapter) => {
          const View = CHAPTER_VIEWS[chapter.id]
          return <View key={chapter.id} reduced={reduced} variant={variant} />
        })}
      </main>

      <Footer />
    </>
  )
}

export default ScoreShell
