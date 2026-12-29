import { useTranslation } from 'react-i18next'

/**
 * The only place on this page where figures are allowed to gather.
 *
 * Lou's previous CV put two to four numbers in every sentence and became
 * unreadable. Keeping them in one block means the prose can stay prose, and a
 * reader who wants the scale can find it in one glance instead of mining for
 * it.
 */
const SpecRow = ({ projectId, specs, label }) => {
  const { t } = useTranslation()
  if (!specs?.length) return null

  return (
    <div className="specs">
      <p className="specs__label">{label}</p>
      <dl className="specs__list">
        {specs.map((spec) => (
          // Unit is the term and value the description; the stack is reversed
          // in CSS so the number still reads first.
          <div className="specs__item" key={spec.id}>
            <dt className="specs__unit">{t(`work.${projectId}.specs.${spec.id}`)}</dt>
            <dd className="specs__value">{spec.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

export default SpecRow
