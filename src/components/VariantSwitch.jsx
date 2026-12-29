import { useTranslation } from 'react-i18next'
import { VARIANTS } from '../data/variants'

/**
 * The art-direction switch.
 *
 * One button per architecture rather than a cycling toggle: the point is that
 * there is more than one, and that they are different enough to be worth
 * comparing. Each one announces its own one-line description, so the choice is
 * legible before you make it rather than after.
 */
const VariantSwitch = ({ variant, onChange }) => {
  const { t } = useTranslation()

  return (
    <div className="variants" role="group" aria-label={t('variants.label')}>
      {VARIANTS.map((item) => (
        <button
          key={item.id}
          type="button"
          className={`variants__item ${variant === item.id ? 'is-on' : ''}`}
          aria-pressed={variant === item.id}
          aria-label={t(`variants.${item.id}.name`)}
          title={t(`variants.${item.id}.tag`)}
          onClick={() => onChange(item.id)}
        >
          <span className="variants__dot" aria-hidden="true" data-variant={item.id} />
          <span className="variants__name">{t(`variants.${item.id}.name`)}</span>
        </button>
      ))}
    </div>
  )
}

export default VariantSwitch
