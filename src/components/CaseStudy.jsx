import { useTranslation } from 'react-i18next'
import Icon from './Icon'
import SpecRow from './SpecRow'
import { useReveal } from '../hooks/useReveal'
import { formatPeriod } from '../lib/dates'
import { TOI_LANGUAGES } from '../data/portfolio'

/**
 * A full-width case study: what it is, the one thing that was hard, how it was
 * built, the numbers, the stack, the link.
 *
 * "The hard part" is the section a recruiter actually reads, so it gets its
 * own heading and its own rule rather than being the third paragraph of a
 * description. Where a project needs a disclosure — the Tale of Immortal C#
 * was written by an AI agent — it sits in the body at full size, not in a
 * footnote.
 */
const CaseStudy = ({ project, index, visual, extra }) => {
  const { t, i18n } = useTranslation()
  // Any part of it: on a short window, a fixed share of something this tall may
  // never fit on screen, and the text would stay hidden.
  const ref = useReveal({ threshold: 0 })

  const id = project.id
  const period = formatPeriod(
    project.period.start,
    project.period.end,
    i18n.language,
    t('work.ongoing')
  )

  return (
    <article className="case reveal" data-tone={project.tone} ref={ref}>
      <header className="case__head">
        <p className="case__index" aria-hidden="true">
          {String(index).padStart(2, '0')}
        </p>
        <div className="case__headText">
          <h3 className="case__title">{t(`work.${id}.title`)}</h3>
          <p className="case__kicker">{t(`work.${id}.kicker`)}</p>
        </div>
        <p className="case__meta">
          <span>{period}</span>
          <span className="case__dot" aria-hidden="true" />
          <span>{t(`work.roles.${project.role}`)}</span>
        </p>
      </header>

      <div className="case__grid">
        <div className="case__visual">{visual}</div>

        <div className="case__text">
          <p className="case__summary">{t(`work.${id}.summary`)}</p>

          {id === 'toi' && (
            <ul className="case__langs">
              {TOI_LANGUAGES.map(({ lang, text }) => (
                <li key={lang} lang={lang}>
                  {text}
                </li>
              ))}
            </ul>
          )}

          <section className="case__hard">
            <h4 className="case__h4">{t('work.theHardPart')}</h4>
            <p>{t(`work.${id}.hard`)}</p>
          </section>

          {extra}

          {project.disclosure && (
            <aside className="case__disclosure">
              <h4 className="case__h4">{t('work.disclosureLabel')}</h4>
              <p>{t(`work.${id}.disclosure`)}</p>
            </aside>
          )}

          <SpecRow projectId={id} specs={project.specs} label={t('work.specsLabel')} />

          <div className="case__role">
            <span className="case__roleLabel">{t('work.roleLabel')}</span>
            <span>{t(`work.${id}.role`)}</span>
          </div>

          <ul className="chips chips--tech">
            {project.tech.map((tech) => (
              <li key={tech}>{tech}</li>
            ))}
          </ul>

          <div className="case__links">
            {project.links.map((link) => (
              <a
                key={link.id}
                className="btn btn--primary"
                href={link.href}
                target="_blank"
                rel="noreferrer noopener"
              >
                {t(`work.links.${link.id}`)}
                <Icon name="arrow" size={16} />
              </a>
            ))}
          </div>
        </div>
      </div>
    </article>
  )
}

export default CaseStudy
