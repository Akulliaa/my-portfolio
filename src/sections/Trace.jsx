import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import Chapter from '../components/Chapter'
import Icon from '../components/Icon'
import { useReveal } from '../hooks/useReveal'
import { EXPERIENCES, TRACE, TRACE_RANGE } from '../data/portfolio'
import { formatPeriod, makeScale, toYear } from '../lib/dates'

const LANES = ['school', 'build', 'work', 'life']
/** Minimum gap between two items before they are pushed onto separate rows. */
const GAP = 0.012
/** What the inspector shows before anything is hovered. */
const DEFAULT_SELECTED = 'toi'

/**
 * Roughly how much of the chart's width one character of a bar label takes,
 * and the padding around it. The chart is between about 700 and 1100px wide,
 * so a single estimate is close enough to pack against — and packing against
 * a slight overestimate only ever costs a row, never a collision.
 */
const CHAR_SPAN = 0.0065
const LABEL_PAD = 0.016
const labelSpan = (text) => text.length * CHAR_SPAN + LABEL_PAD

/**
 * Lays the events out without overlaps — including their labels.
 *
 * Four lanes is the editorial grouping; rows inside a lane are a packing
 * detail. Tale of Immortal is still running while Noita Kirja came and went
 * inside it, and the two have to be visibly concurrent rather than merged.
 *
 * The important part is that packing uses each item's *visible* extent, bar
 * plus label, not just the bar. A three-month internship is thirty pixels
 * wide and its name is not; putting the name outside the bar and reserving
 * room for it is what stops the chart having anonymous blocks in it.
 */
const packLanes = (labelOf) => {
  const at = makeScale(TRACE_RANGE)
  let total = 0

  const lanes = LANES.map((lane) => {
    const items = TRACE.filter((item) => item.lane === lane)
      .map((item) => {
        const from = at(item.start)
        const to = item.point ? from : at(item.end)
        const span = labelSpan(labelOf(item.id))
        const inside = to - from >= span + 0.01

        // Labels that would run off the right edge turn around and sit on the
        // left of their marker instead.
        const align = inside ? 'in' : from > 0.62 ? 'end' : 'start'
        const head = align === 'end' ? from - span : from
        const tail = align === 'start' ? to + span : to

        return { ...item, from, to, inside, align, head, tail }
      })
      .sort((a, b) => a.head - b.head)

    const rowEnds = []
    for (const item of items) {
      let row = 0
      while (rowEnds[row] !== undefined && rowEnds[row] > item.head - GAP) row += 1
      rowEnds[row] = item.tail
      item.row = row
    }

    const rows = Math.max(1, rowEnds.length)
    const lanePack = { id: lane, items, rows, offset: total }
    total += rows
    return lanePack
  })

  return { lanes, rows: total }
}

const ExperienceCard = ({ id, index }) => {
  const { t } = useTranslation()
  const ref = useReveal()
  const bullets = t(`trace.experience.${id}.bullets`, { returnObjects: true })

  return (
    <article className="xp reveal" ref={ref} style={{ '--i': index }}>
      <header className="xp__head">
        <h4 className="xp__role">{t(`trace.experience.${id}.role`)}</h4>
        <p className="xp__company">
          {t(`trace.experience.${id}.company`)}
          <span className="xp__dot" aria-hidden="true" />
          {t(`trace.experience.${id}.location`)}
        </p>
        <p className="xp__period">
          {t(`trace.experience.${id}.period`)} · {t(`trace.experience.${id}.type`)}
        </p>
      </header>
      <p className="xp__summary">{t(`trace.experience.${id}.summary`)}</p>
      <ul className="xp__bullets">
        {(Array.isArray(bullets) ? bullets : []).map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <ul className="chips chips--tech">
        {EXPERIENCES.find((xp) => xp.id === id)?.tech.map((tech) => <li key={tech}>{tech}</li>)}
      </ul>
    </article>
  )
}

/**
 * Chapter 04 — the whole run, prépa to now, on one axis.
 *
 * It exists mostly to answer the question an eight-month gap always provokes.
 * The answer is in the chart: the diploma lands in March 2026 and the two
 * biggest projects on the page start after it.
 *
 * Below $bp-md the markup stays what it is — a list with every detail in it.
 * Above it, CSS positions the same elements into lanes and the inspector panel
 * underneath carries the detail, so a three-month internship can stay a
 * three-month sliver instead of being widened into a lie to fit its name.
 */
const Trace = ({ part }) => {
  const { t, i18n } = useTranslation()
  const chartRef = useReveal({ threshold: 0.1 })
  const { lanes, rows } = useMemo(
    () => packLanes((id) => t(`trace.items.${id}.short`)),
    [t]
  )
  const [selected, setSelected] = useState(DEFAULT_SELECTED)

  const years = useMemo(() => {
    const at = makeScale(TRACE_RANGE)
    const first = Math.ceil(toYear(TRACE_RANGE.start))
    const last = Math.floor(toYear(TRACE_RANGE.end))
    const out = []
    for (let year = first; year <= last; year += 1) {
      out.push({ year, at: at(`${year}-01`) })
    }
    return out
  }, [])

  const current = TRACE.find((item) => item.id === selected) ?? TRACE[0]
  const currentPeriod = formatPeriod(
    current.start,
    current.point ? current.start : current.end,
    i18n.language,
    t('trace.present')
  )

  return (
    <Chapter
      id="trace"
      num="04"
      tone="cinnabar"
      label={t('trace.label')}
      title={t('trace.title')}
      lead={t('trace.lead')}
      className="trace"
      bare={part === 'xp'}
    >
      {part !== 'xp' && (
      <>
      <div className="trace__chart reveal" ref={chartRef} style={{ '--rows': rows }}>
        <div className="trace__grid" aria-hidden="true">
          {years.map(({ year, at }) => (
            <span className="trace__year" key={year} style={{ '--at': at }}>
              <span className="trace__yearLine" />
              <span className="trace__yearLabel">{year}</span>
            </span>
          ))}
        </div>

        {lanes.map((lane) => (
          <section
            className="trace__lane"
            key={lane.id}
            style={{ '--rows': lane.rows, '--offset': lane.offset }}
          >
            <h3 className="trace__laneName">{t(`trace.lanes.${lane.id}`)}</h3>
            <ol className="trace__items">
              {lane.items.map((item) => {
                const period = formatPeriod(
                  item.start,
                  item.point ? item.start : item.end,
                  i18n.language,
                  t('trace.present')
                )
                const title = t(`trace.items.${item.id}.title`)
                const classes = [
                  'trace__item',
                  item.point ? 'is-point' : '',
                  item.inside ? '' : 'is-narrow',
                  selected === item.id ? 'is-selected' : '',
                ]

                return (
                  <li
                    className={classes.filter(Boolean).join(' ')}
                    key={item.id}
                    style={{ '--from': item.from, '--to': item.to, '--row': item.row }}
                    data-align={item.align}
                  >
                    <button
                      type="button"
                      className="trace__bar"
                      aria-label={`${title}, ${period}`}
                      aria-pressed={selected === item.id}
                      onPointerEnter={() => setSelected(item.id)}
                      onFocus={() => setSelected(item.id)}
                      onClick={() => setSelected(item.id)}
                    >
                      <span className="trace__barLabel">
                        {item.award && <Icon name="award" size={12} />}
                        {t(`trace.items.${item.id}.short`)}
                      </span>
                      {/* Visible as the list on narrow screens; the inspector
                          takes over once the chart layout kicks in. */}
                      <span className="trace__detail">
                        <span className="trace__detailTitle">{title}</span>
                        <span className="trace__detailOrg">{t(`trace.items.${item.id}.org`)}</span>
                        <span className="trace__detailMeta">
                          {period}
                          {item.place ? ` · ${item.place}` : ''}
                        </span>
                        <span className="trace__detailText">
                          {t(`trace.items.${item.id}.detail`)}
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ol>
          </section>
        ))}
      </div>

      <div className="trace__inspector" aria-live="polite">
        <p className="trace__inspectorLabel">
          <span className="trace__inspectorDot" aria-hidden="true" />
          {t('trace.inspector')}
        </p>
        <div className="trace__inspectorBody">
          <h3 className="trace__inspectorTitle">{t(`trace.items.${current.id}.title`)}</h3>
          <p className="trace__inspectorOrg">
            {t(`trace.items.${current.id}.org`)}
            <span className="trace__inspectorMeta">
              {currentPeriod}
              {current.place ? ` · ${current.place}` : ''}
            </span>
          </p>
          <p className="trace__inspectorText">{t(`trace.items.${current.id}.detail`)}</p>
        </div>
      </div>

      <p className="trace__note">{t('trace.note')}</p>
      </>
      )}

      {part !== 'chart' && (
      <>
      <h3 className="trace__xpTitle">{t('trace.experienceTitle')}</h3>
      <div className="trace__xp">
        {EXPERIENCES.map((xp, i) => (
          <ExperienceCard key={xp.id} id={xp.id} index={i} />
        ))}
      </div>
      </>
      )}
    </Chapter>
  )
}

export default Trace
