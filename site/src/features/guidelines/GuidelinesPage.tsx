import type { ComponentProps } from 'react'
import { useTranslation } from 'react-i18next'
import Markdown from 'react-markdown'
import rehypeSlug from 'rehype-slug'
import remarkGfm from 'remark-gfm'

import { LINKS } from '../../links'
import { Footer } from '../../shared/Footer'
import { CONTAINER, SIDE_GRID } from '../../shared/layout'
import { Wordmark } from '../../shared/Wordmark'
import type { Guidelines } from './guidelines'

interface GuidelinesPageProps {
  guidelines: Guidelines
  /** Where the landing page lives, relative to this page. */
  homeHref: string
}

/** The full guidelines as a page of their own: the document, with its sections listed alongside. */
export function GuidelinesPage({ guidelines, homeHref }: GuidelinesPageProps) {
  const { t } = useTranslation()

  return (
    <>
      <header className={`${CONTAINER} pt-6 lg:pt-8`}>
        <p className="wordmark wordmark-small">
          <Wordmark href={homeHref} />
        </p>
      </header>
      <main className={`${CONTAINER} ${SIDE_GRID} pt-10 pb-12 lg:pt-14`}>
        <div className="document min-w-0 lg:col-start-2">
          <GuidelinesMarkdown>{guidelines.intro}</GuidelinesMarkdown>
          <p>
            <a href={LINKS.guidelinesSource}>{t('guidelines.source')}</a>
          </p>
        </div>

        {/* After the introduction on small screens; beside the document, and staying put, on wide ones. */}
        <nav
          aria-label={t('guidelines.sections')}
          className="mt-10 border-t border-well pt-6 text-sm lg:sticky lg:top-8 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:mt-0 lg:max-h-[calc(100vh-4rem)] lg:self-start lg:overflow-y-auto lg:border-0 lg:pt-2"
        >
          <ol className="space-y-1.5">
            {guidelines.sections.map((section) => (
              <li key={section.id}>
                <a href={`#${section.id}`} className="decoration-transparent hover:decoration-current">
                  {section.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="document min-w-0 lg:col-start-2">
          <GuidelinesMarkdown>{guidelines.body}</GuidelinesMarkdown>
        </div>
      </main>
      <Footer />
    </>
  )
}

/** Renders the document's Markdown. Headings get the ids GitHub gives them, so its cross-references work. */
function GuidelinesMarkdown({ children }: { children: string }) {
  return (
    <Markdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSlug]} components={{ input: ChecklistBox }}>
      {children}
    </Markdown>
  )
}

/**
 * The box in front of a "- [ ]" checklist item. On a page nobody can tick it, so it is drawn
 * for the eye only: to a screen reader the checklist is a plain list, not unlabelled controls.
 */
function ChecklistBox({ checked }: ComponentProps<'input'>) {
  return <input type="checkbox" checked={checked ?? false} disabled readOnly aria-hidden="true" />
}
