import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import Chapter from '../components/Chapter'
import { useReveal } from '../hooks/useReveal'
import { ALSO_STUDIED, INSTRUMENTS, LANGUAGES, SOURCE_LABELS } from '../data/portfolio'

const SOURCES = Object.keys(SOURCE_LABELS)

const Group = ({ group, index, filter, usedOn }) => {
  const { t } = useTranslation()
  const ref = useReveal()

  return (
    <section className="inst__group reveal" ref={ref} style={{ '--i': index }}>
      <h3 className="inst__groupName">{t(`instruments.groups.${group.id}`)}</h3>
      <ul className="inst__items">
        {group.items.map((item) => {
          const match = !filter || item.from.includes(filter)
          return (
            <li
              key={item.name}
              className={`inst__item ${match ? '' : 'is-dim'}`}
              title={`${usedOn}: ${item.from.map((id) => SOURCE_LABELS[id]).join(', ')}`}
            >
              {item.name}
              {item.note && (
                <sup className="inst__flag" aria-label={t(`instruments.notes.${item.note}`)}>
                  *
                </sup>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/**
 * Chapter 05 — the stack, with its receipts.
 *
 * Every entry carries the list of projects it was actually used on, and
 * anything without one is not in the list; the things covered in coursework
 * but never shipped are named separately rather than quietly blended in.
 * Picking a project dims everything it did not touch, which turns a wall of
 * logos into an answer to "what did you build that with".
 */
const Instruments = ({ onPick }) => {
  const { t } = useTranslation()
  const [filter, setFilter] = useState(null)
  const pick = (id) => {
    setFilter(id)
    // The shell may have something of its own to show for the project.
    onPick?.(id)
  }
  const alsoRef = useReveal()
  const usedOn = t('instruments.usedOn')

  return (
    <Chapter
      id="instruments"
      num="05"
      tone="violet"
      label={t('instruments.label')}
      title={t('instruments.title')}
      lead={t('instruments.lead')}
      className="inst"
    >
      <div className="inst__filters" role="group" aria-label={t('instruments.lead')}>
        <button
          type="button"
          className={`filter ${filter === null ? 'is-on' : ''}`}
          aria-pressed={filter === null}
          onClick={() => pick(null)}
        >
          {t('instruments.allLabel')}
        </button>
        {SOURCES.map((id) => (
          <button
            key={id}
            type="button"
            className={`filter ${filter === id ? 'is-on' : ''}`}
            aria-pressed={filter === id}
            onClick={() => pick(filter === id ? null : id)}
          >
            {SOURCE_LABELS[id]}
          </button>
        ))}
      </div>

      <div className="inst__groups">
        {INSTRUMENTS.map((group, i) => (
          <Group key={group.id} group={group} index={i} filter={filter} usedOn={usedOn} />
        ))}
      </div>

      <p className="inst__footnote">* {t('instruments.notes.ai')}</p>

      <div className="inst__tail reveal" ref={alsoRef}>
        <section className="inst__also">
          <h3 className="inst__groupName">{t('instruments.alsoTitle')}</h3>
          <ul className="inst__items inst__items--quiet">
            {ALSO_STUDIED.map((name) => (
              <li className="inst__item" key={name}>
                {name}
              </li>
            ))}
          </ul>
        </section>

        <section className="inst__langs">
          <h3 className="inst__groupName">{t('instruments.languagesTitle')}</h3>
          <dl>
            {LANGUAGES.map((id) => (
              <div key={id}>
                <dt>{t(`instruments.languages.${id}.name`)}</dt>
                <dd>{t(`instruments.languages.${id}.level`)}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </Chapter>
  )
}

export default Instruments
