import { Trans, useTranslation } from 'react-i18next'

import { CopyButton } from '../../shared/CopyButton'
import { Section } from '../../shared/Section'
import { INSTALL_COMMANDS, PACKAGE_MANAGERS, PLUGIN_COMMANDS } from './commands'

interface InstallProps {
  /** Where the skills can be read and copied, for people who would rather not install. */
  skillsHref: string
}

export function Install({ skillsHref }: InstallProps) {
  const { t } = useTranslation()

  return (
    <Section heading={t('install.heading')}>
      <div className="install max-w-[40rem]" data-copy-group>
        <fieldset className="flex flex-wrap gap-x-6">
          <legend className="sr-only">{t('install.picker')}</legend>
          {PACKAGE_MANAGERS.map((packageManager) => (
            <label key={packageManager} className="cursor-pointer">
              <input
                type="radio"
                name="package-manager"
                value={packageManager}
                defaultChecked={packageManager === 'npm'}
                className="peer sr-only"
              />
              <span className="block border-b-[3px] border-transparent py-2.5 font-semibold text-muted peer-checked:border-ink peer-checked:text-ink peer-focus-visible:outline-3 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-ink">
                {packageManager}
              </span>
            </label>
          ))}
        </fieldset>

        <div className="mt-3 flex items-center justify-between gap-4 rounded-md bg-well py-3 pr-3 pl-5">
          {/* All four commands are in the page; the stylesheet shows the one for the checked radio. */}
          <div className="min-w-0 font-mono text-base sm:text-lg">
            {PACKAGE_MANAGERS.map((packageManager) => (
              <code key={packageManager} data-copy-source={packageManager} className="block break-words">
                {INSTALL_COMMANDS[packageManager]}
              </code>
            ))}
          </div>
          <CopyButton label={t('install.copyCommand')} />
        </div>
      </div>

      <p className="mt-4 max-w-[62ch] text-muted">{t('install.note')}</p>

      <p className="mt-8 max-w-[62ch]">{t('install.plugin')}</p>
      <pre className="mt-3 max-w-[40rem] rounded-md bg-well px-5 py-4 font-mono text-sm break-words whitespace-pre-wrap">
        <code>{PLUGIN_COMMANDS.join('\n')}</code>
      </pre>

      <p className="mt-8 max-w-[62ch]">
        <Trans i18nKey="install.copyInstead" components={{ skills: <a href={skillsHref} /> }} />
      </p>
    </Section>
  )
}
