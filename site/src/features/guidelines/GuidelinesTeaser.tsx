import { useTranslation } from 'react-i18next'

import { Section } from '../../shared/Section'
import type { GuidelineSection } from './guidelines'

interface GuidelinesTeaserProps {
  sections: readonly GuidelineSection[]
  /** Where the guidelines page lives, relative to this page. */
  guidelinesHref: string
}

/** The landing page's pointer to the guidelines: what they are, and every section as a way in. */
export function GuidelinesTeaser({ sections, guidelinesHref }: GuidelinesTeaserProps) {
  const { t } = useTranslation()

  return (
    <Section heading={t('guidelines.heading')}>
      <div className="max-w-[62ch] space-y-4 text-pretty">
        <p>{t('guidelines.intro', { count: sections.length })}</p>
        <p>
          <a href={guidelinesHref} className="font-semibold">
            {t('guidelines.read')}
          </a>
        </p>
      </div>
      <nav aria-label={t('guidelines.sections')} className="mt-8">
        <ol className="gap-x-10 sm:columns-2 xl:columns-3">
          {sections.map((section) => (
            <li key={section.id} className="break-inside-avoid border-t border-well py-2">
              <a
                href={`${guidelinesHref}#${section.id}`}
                className="decoration-transparent hover:decoration-current"
              >
                {section.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>
    </Section>
  )
}
