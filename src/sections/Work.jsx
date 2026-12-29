import { useTranslation } from 'react-i18next'
import Chapter from '../components/Chapter'
import CaseStudy from '../components/CaseStudy'
import ProjectCard from '../components/ProjectCard'
import FogPanel from '../components/FogPanel'
import SyncDiagram from '../components/SyncDiagram'
import { PROJECTS } from '../data/portfolio'

/** Bespoke visuals, one per featured project. Neither is decoration. */
const featuredVisual = (project, t, reduced) => {
  if (project.id === 'toi') {
    return (
      <>
        <figure className="poster">
          <img
            src={project.image}
            alt={t('work.toi.title')}
            width={project.imageSize.w}
            height={project.imageSize.h}
            loading="lazy"
            decoding="async"
          />
        </figure>
        <figure className="diagram">
          <SyncDiagram
            reduced={reduced}
            title={t('work.toi.diagram.title')}
            lanes={t('work.toi.diagram.lanes', { returnObjects: true })}
            steps={t('work.toi.diagram.steps', { returnObjects: true })}
          />
          <figcaption>{t('work.toi.diagram.caption')}</figcaption>
        </figure>
      </>
    )
  }

  return (
    <FogPanel
      src={project.image}
      size={project.imageSize}
      alt={t('work.noita.title')}
      hint={t('work.noita.fogHint')}
      reduced={reduced}
      tone={project.tone}
    />
  )
}

/**
 * Chapter 03 — two projects at full depth, then the earlier ones as cards.
 *
 * The order is deliberate: the newest and hardest work first, because it is
 * the work that answers "what can this person actually do".
 */
const Work = ({ reduced, part }) => {
  const { t } = useTranslation()

  const featured = PROJECTS.filter((project) => project.feature)
  const earlier = PROJECTS.filter((project) => !project.feature)

  // A shell made of separate places asks for one project per place.
  const wanted = (project) => !part || project.id === part
  const shown = featured.filter(wanted)
  const rest = earlier.filter(wanted)

  return (
    <Chapter
      id="work"
      num="03"
      tone="gold"
      label={t('work.label')}
      title={t('work.title')}
      lead={t('work.lead')}
      className="work"
      bare={Boolean(part)}
    >
      {shown.length > 0 && (
      <div className="work__cases">
        {shown.map((project) => {
          const i = featured.indexOf(project)
          return (
            <CaseStudy
              key={project.id}
              project={project}
              index={i + 1}
              visual={featuredVisual(project, t, reduced)}
              extra={
                project.id === 'noita' ? (
                  <p className="case__constraint">{t('work.noita.constraint')}</p>
                ) : null
              }
            />
          )
        })}
      </div>
      )}

      {rest.length > 0 && (
      <div className="work__grid">
        {rest.map((project) => (
          <ProjectCard
            key={project.id}
            project={project}
            index={PROJECTS.indexOf(project) + 1}
          />
        ))}
      </div>
      )}
    </Chapter>
  )
}

export default Work
