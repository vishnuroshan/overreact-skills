import { Trans, useTranslation } from 'react-i18next'

import { LINKS } from '../../links'
import { Section } from '../../shared/Section'

/** The kinds of contribution the page asks for, in the order it lists them. */
const WAYS = ['challenge', 'propose', 'fix'] as const

export function Contribute() {
  const { t } = useTranslation()

  return (
    <Section heading={t('contribute.heading')}>
      <p className="max-w-[62ch] text-pretty">{t('contribute.intro')}</p>
      <dl className="mt-6 max-w-[46rem]">
        {WAYS.map((way) => (
          <div
            key={way}
            className="grid gap-x-8 border-t border-well py-3.5 sm:grid-cols-[14.5rem_minmax(0,1fr)]"
          >
            <dt className="font-semibold">{t(`contribute.ways.${way}.title`)}</dt>
            <dd className="text-pretty">{t(`contribute.ways.${way}.description`)}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-6 max-w-[62ch] text-pretty">
        <Trans
          i18nKey="contribute.actions"
          components={{ issue: <a href={LINKS.newIssue} />, guide: <a href={LINKS.contributing} /> }}
        />
      </p>
    </Section>
  )
}
