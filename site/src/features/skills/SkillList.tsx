import { Trans, useTranslation } from 'react-i18next'

import { skillFolderUrl } from '../../links'
import { CopyButton } from '../../shared/CopyButton'
import { Section } from '../../shared/Section'
import type { Invocation, SkillDocument } from './skills'

interface SkillListProps {
  /** The section's id, so the install section can point here. */
  id: string
  skills: readonly SkillDocument[]
}

export function SkillList({ id, skills }: SkillListProps) {
  const { t } = useTranslation()

  return (
    <Section id={id} heading={t('skills.heading')}>
      <div className="max-w-[62ch] space-y-4 text-pretty">
        <p>{t('skills.intro')}</p>
        <p>{t('skills.reading')}</p>
      </div>
      <SkillGroup invocation="model" skills={skills} />
      <SkillGroup invocation="user" skills={skills} />
    </Section>
  )
}

interface SkillGroupProps {
  invocation: Invocation
  skills: readonly SkillDocument[]
}

function SkillGroup({ invocation, skills }: SkillGroupProps) {
  const { t } = useTranslation()
  const invokedThisWay = skills.filter((skill) => skill.invocation === invocation)

  return (
    <div className="mt-10">
      <h3 className="text-lg font-semibold">{t(`skills.${invocation}.heading`)}</h3>
      <p className="mt-1 max-w-[62ch] text-muted">{t(`skills.${invocation}.description`)}</p>
      <dl className="mt-4">
        {invokedThisWay.map((skill) => (
          <SkillRow key={skill.name} skill={skill} />
        ))}
      </dl>
    </div>
  )
}

function SkillRow({ skill }: { skill: SkillDocument }) {
  const { t } = useTranslation()
  const { name } = skill

  return (
    <div className="grid gap-x-8 gap-y-1 border-t border-well py-3.5 sm:grid-cols-[14.5rem_minmax(0,1fr)]">
      <dt className="font-mono text-sm leading-[1.7rem]">
        <a href={skillFolderUrl(name)}>{name}</a>
      </dt>
      <dd className="min-w-0">
        <p className="max-w-[54ch] text-pretty">{t(`skills.summaries.${name}`)}</p>
        <details className="mt-1.5">
          <summary className="w-fit cursor-pointer py-1.5 text-sm font-semibold">
            <Trans
              i18nKey="skills.source.open"
              values={{ name }}
              components={{ hidden: <span className="sr-only" /> }}
            />
          </summary>
          <div className="mt-2 rounded-md bg-well" data-copy-group>
            <div className="flex min-h-13 items-center justify-between gap-4 py-2 pr-2 pl-5">
              <span className="min-w-0 font-mono text-sm break-words">{`skills/${name}/SKILL.md`}</span>
              <CopyButton label={t('skills.source.copy', { name })} />
            </div>
            {/* Focusable, so the keyboard can scroll it. */}
            <pre
              tabIndex={0}
              role="region"
              aria-label={t('skills.source.region', { name })}
              className="max-h-[32rem] overflow-y-auto border-t border-paper px-5 py-4 font-mono text-sm leading-[1.65] break-words whitespace-pre-wrap -outline-offset-3"
            >
              <code data-copy-source>{skill.source}</code>
            </pre>
          </div>
        </details>
      </dd>
    </div>
  )
}
