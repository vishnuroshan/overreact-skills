import { useTranslation } from 'react-i18next'

import { LINKS } from '../../links'
import { Section } from '../../shared/Section'

export function About() {
  const { t } = useTranslation()

  return (
    <Section heading={t('about.heading')}>
      <div className="max-w-[62ch] space-y-4 text-pretty">
        <p>{t('about.experience')}</p>
        <p>{t('about.testing')}</p>
        <p>{t('about.judgement')}</p>
        <p>{t('about.claude')}</p>
        <p className="pt-2 font-semibold">
          <a href={LINKS.author}>{t('about.signature')}</a>
        </p>
      </div>
    </Section>
  )
}
