import { useTranslation } from 'react-i18next'
import Icon from './Icon'
import { useReveal } from '../hooks/useReveal'
import { formatPeriod } from '../lib/dates'

/**
 * The earlier projects, at card size.
 *
 * They keep the same grammar as the case studies — index, title, kicker,
 * summary, stack, link — so the page reads as one list at two scales rather
 * than as two different sections.
 */
const ProjectCard = ({ project, index }) => {
  const { t, i18n } = useTranslation()
  const ref = useReveal()

  const id = project.id
  const link = project.links[0]
  const period = formatPeriod(
    project.period.start,
    project.period.end,
    i18n.language,
    t('work.ongoing')
  )

  return (
    <article className="card reveal" data-tone={project.tone} ref={ref} style={{ '--i': index }}>
      <div className="card__media">
        <img
          src={project.image}
          alt=""
          width={project.imageSize.w}
          height={project.imageSize.h}
          loading="lazy"
          decoding="async"
        />
        {project.award && (
          <p className="card__award">
            <Icon name="award" size={14} />
            {t('work.awardLabel')}
          </p>
        )}
      </div>

      <div className="card__body">
        <p className="card__meta">
          <span className="card__index" aria-hidden="true">
            {String(index).padStart(2, '0')}
          </span>
          <span>{period}</span>
        </p>

        <h3 className="card__title">{t(`work.${id}.title`)}</h3>
        <p className="card__kicker">{t(`work.${id}.kicker`)}</p>
        <p className="card__summary">{t(`work.${id}.summary`)}</p>

        {project.context && <p className="card__context">{t(`work.context.${project.context}`)}</p>}

        <ul className="chips chips--tech">
          {project.tech.map((tech) => (
            <li key={tech}>{tech}</li>
          ))}
        </ul>

        {link && (
          <a className="card__link" href={link.href} target="_blank" rel="noreferrer noopener">
            {t(`work.links.${link.id}`)}
            <Icon name="arrow" size={15} />
          </a>
        )}
      </div>
    </article>
  )
}

export default ProjectCard
