import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import Chapter from '../components/Chapter'
import Icon from '../components/Icon'
import ContactForm from '../components/ContactForm'
import { useReveal } from '../hooks/useReveal'
import { PROFILE, STATUS } from '../data/portfolio'
import cvEN from '../assets/lou_fugier_en.pdf'
import cvFR from '../assets/lou_fugier_fr.pdf'

const CopyEmail = () => {
  const { t } = useTranslation()
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // Clipboard access can be refused; the mailto link next to it still works.
    }
  }

  return (
    <button type="button" className="copy" onClick={copy}>
      <Icon name={copied ? 'check' : 'copy'} size={15} />
      <span>{copied ? t('signal.copied') : t('signal.copy')}</span>
    </button>
  )
}

/**
 * Chapter 06 — availability stated plainly, then the channels.
 *
 * The availability block says what is true today: open to permanent roles,
 * V.I.E. and freelance, with a registered micro-entreprise meaning an invoice
 * is possible immediately. It does not imply client work that has not happened.
 */
const Signal = ({ part }) => {
  const { t, i18n } = useTranslation()
  const gridRef = useReveal()
  const isFrench = i18n.language === 'fr'

  const channels = [
    {
      id: 'email',
      icon: 'mail',
      value: PROFILE.email,
      href: `mailto:${PROFILE.email}`,
      action: <CopyEmail />,
    },
    { id: 'phone', icon: 'phone', value: PROFILE.phone, href: `tel:${PROFILE.phoneHref}` },
    { id: 'linkedin', icon: 'linkedin', value: PROFILE.linkedinLabel, href: PROFILE.linkedin },
    { id: 'github', icon: 'github', value: PROFILE.githubLabel, href: PROFILE.github },
    { id: 'location', icon: 'pin', value: PROFILE.location },
  ]

  return (
    <Chapter
      id="signal"
      num="06"
      tone="gold"
      label={t('signal.label')}
      title={t('signal.title')}
      lead={t('signal.lead')}
      className="signal"
      bare={part === 'form'}
    >
      {part !== 'form' && (
      <div className="signal__grid reveal" ref={gridRef}>
        <section className="signal__availability">
          <h3 className="signal__h3">{t('signal.availabilityTitle')}</h3>

          <ul className="signal__open">
            {STATUS.open.map((id) => (
              <li key={id}>
                <span className="pulse" aria-hidden="true" />
                {t(`signal.open.${id}`)}
              </li>
            ))}
          </ul>

          <p className="signal__micro">
            {t('signal.microLabel')}
            <span className="signal__siret">SIRET {PROFILE.siret}</span>
          </p>

          <p className="signal__regions">
            <span className="signal__regionsLabel">{t('signal.regionsLabel')}</span>
            {STATUS.regions.map((id) => t(`signal.regions.${id}`)).join(' · ')}
          </p>

          <div className="signal__cv">
            <p className="signal__h3">{t('signal.cvTitle')}</p>
            <p className="signal__cvIntro">{t('signal.cvIntro')}</p>
            <div className="signal__cvLinks">
              <a
                className="btn btn--primary"
                href={isFrench ? cvFR : cvEN}
                download={isFrench ? 'lou_fugier_fr.pdf' : 'lou_fugier_en.pdf'}
              >
                <Icon name="download" size={16} />
                {isFrench ? t('signal.cvFr') : t('signal.cvEn')}
              </a>
              <a
                className="btn"
                href={isFrench ? cvEN : cvFR}
                download={isFrench ? 'lou_fugier_en.pdf' : 'lou_fugier_fr.pdf'}
              >
                {isFrench ? t('signal.cvEn') : t('signal.cvFr')}
              </a>
            </div>
          </div>
        </section>

        <section className="signal__channels">
          <h3 className="visually-hidden">{t('signal.label')}</h3>
          <ul>
            {channels.map((channel) => (
              <li key={channel.id}>
                <span className="signal__channelIcon" aria-hidden="true">
                  <Icon name={channel.icon} size={17} />
                </span>
                <span className="signal__channelLabel">{t(`signal.${channel.id}`)}</span>
                {channel.href ? (
                  <a
                    className="signal__channelValue"
                    href={channel.href}
                    {...(channel.href.startsWith('http')
                      ? { target: '_blank', rel: 'noreferrer noopener' }
                      : {})}
                  >
                    {channel.value}
                  </a>
                ) : (
                  <span className="signal__channelValue">{channel.value}</span>
                )}
                {channel.action}
              </li>
            ))}
          </ul>
        </section>
      </div>
      )}

      {part !== 'reach' && <ContactForm />}
    </Chapter>
  )
}

export default Signal
