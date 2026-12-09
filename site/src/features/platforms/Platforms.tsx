import { Trans, useTranslation } from 'react-i18next'

import { LINKS } from '../../links'
import { Section } from '../../shared/Section'

/** The agents the installer and plugins support. Names are product names, so they stay untranslated. */
const AGENTS = [
  { id: 'claude', name: 'Claude Code' },
  { id: 'codex', name: 'Codex' },
  { id: 'gemini', name: 'Gemini CLI' },
  { id: 'antigravity', name: 'Antigravity' },
] as const

export function Platforms() {
  const { t } = useTranslation()

  return (
    <Section heading={t('platforms.heading')}>
      <p className="max-w-[62ch] text-pretty">
        <Trans i18nKey="platforms.intro" components={{ format: <a href={LINKS.agentSkills} /> }} />
      </p>
      <dl className="mt-6 max-w-[40rem]">
        {AGENTS.map((agent) => (
          <div
            key={agent.id}
            className="grid gap-x-8 border-t border-well py-3.5 sm:grid-cols-[14.5rem_minmax(0,1fr)]"
          >
            <dt className="font-semibold">{agent.name}</dt>
            <dd>{t(`platforms.${agent.id}`)}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-6 max-w-[62ch]">
        <Trans i18nKey="platforms.more" components={{ docs: <a href={LINKS.installOptions} /> }} />
      </p>
    </Section>
  )
}
