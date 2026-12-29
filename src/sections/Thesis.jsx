import { useTranslation } from 'react-i18next'
import Chapter from '../components/Chapter'
import Decoder from '../components/Decoder'
import { useReveal } from '../hooks/useReveal'
import { EVIDENCE, SOURCE_LABELS } from '../data/portfolio'

const Evidence = ({ id, from, index }) => {
  const { t } = useTranslation()
  const ref = useReveal()

  return (
    <article className="evidence reveal" ref={ref} style={{ '--i': index }}>
      <p className="evidence__transform" aria-hidden="true">
        <span className="evidence__opaque">{t(`thesis.evidence.${id}.opaque`)}</span>
        <span className="evidence__arrow">→</span>
        <span className="evidence__legible">{t(`thesis.evidence.${id}.legible`)}</span>
      </p>
      <h3 className="evidence__title">{t(`thesis.evidence.${id}.title`)}</h3>
      <p className="evidence__body">{t(`thesis.evidence.${id}.body`)}</p>
      <p className="evidence__source">{SOURCE_LABELS[from]}</p>
    </article>
  )
}

/**
 * Chapter 02 — the argument, stated once and then evidenced three times.
 *
 * The decoded line is the section doing to the reader what the three projects
 * underneath did to a binary, an alphabet and a recording.
 */
const Thesis = ({ part }) => {
  const { t } = useTranslation()
  const bodyRef = useReveal()

  return (
    <Chapter
      id="thesis"
      num="02"
      tone="violet"
      label={t('thesis.label')}
      title={t('thesis.title')}
      className="thesis"
      bare={part === 'evidence'}
    >
      {part !== 'evidence' && (
      <div className="thesis__body reveal" ref={bodyRef}>
        <p className="thesis__lead">{t('thesis.lead')}</p>
        <p className="thesis__text">{t('thesis.body')}</p>

        <div className="thesis__decoder">
          <Decoder text={t('thesis.decoded')} className="thesis__decoded" />
          <p className="thesis__hint" aria-hidden="true">
            {t('thesis.decoderHint')}
          </p>
        </div>
      </div>
      )}

      {part !== 'lead' && (
      <div className="thesis__evidence">
        {EVIDENCE.map((item, i) => (
          <Evidence key={item.id} id={item.id} from={item.from} index={i} />
        ))}
      </div>
      )}
    </Chapter>
  )
}

export default Thesis
