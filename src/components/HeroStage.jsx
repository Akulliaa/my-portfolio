import { useTranslation } from 'react-i18next'
import RollCanvas from './RollCanvas'

const STAGES = {
  score: RollCanvas,
}

/**
 * The hero's canvas, chosen by architecture.
 *
 * Score gets the piano roll. `travel` is deliberately absent: its world is
 * already behind the whole page, and a second canvas would compete with it.
 */
const HeroStage = ({ variant, reduced }) => {
  const { t } = useTranslation()
  const Stage = STAGES[variant]
  if (!Stage) return null

  return <Stage reduced={reduced} label={t(`hero.stageAlt.${variant}`)} />
}

export default HeroStage
