import type { ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { I18nextProvider } from 'react-i18next'

import { GuidelinesPage, readGuidelines } from './features/guidelines'
import { readSkillDocuments } from './features/skills'
import { createI18n } from './i18n'
import { Page } from './Page'

/** The landing page's sections, whose headings are set in the display font. */
const SECTIONS = ['install', 'skills', 'example', 'guidelines', 'platforms', 'about', 'contribute'] as const

const HOME_FILE = 'index.html'
const GUIDELINES_FILE = 'guidelines.html'

/** What the site is built from, as paths in the repo. */
export interface SiteSources {
  skillsDir: string
  guidelinesPath: string
}

export interface RenderedPage {
  /** The file to write, relative to the site's root. Every page sits at the root, so relative links work. */
  file: string
  language: string
  title: string
  description: string
  /** The page's markup, to place inside <body>. */
  body: string
}

export interface RenderedSite {
  pages: RenderedPage[]
  /** Every string set in the display font, so the build can cut the font down to these characters. */
  displayText: string
}

/** Renders every page to static HTML. No React runs in the browser. */
export function renderSite({ skillsDir, guidelinesPath }: SiteSources): RenderedSite {
  const i18n = createI18n()
  const skills = readSkillDocuments(skillsDir)
  const guidelines = readGuidelines(guidelinesPath)
  const render = (page: ReactElement): string =>
    renderToStaticMarkup(<I18nextProvider i18n={i18n}>{page}</I18nextProvider>)

  return {
    pages: [
      {
        file: HOME_FILE,
        language: i18n.language,
        title: i18n.t('meta.title'),
        description: i18n.t('meta.description'),
        body: render(
          <Page skills={skills} guidelineSections={guidelines.sections} guidelinesHref={GUIDELINES_FILE} />,
        ),
      },
      {
        file: GUIDELINES_FILE,
        language: i18n.language,
        title: `${guidelines.title} | ${i18n.t('brand')}`,
        description: i18n.t('guidelines.description'),
        body: render(<GuidelinesPage guidelines={guidelines} homeHref="./" />),
      },
    ],
    displayText: [
      i18n.t('brand'),
      guidelines.title,
      ...SECTIONS.map((section) => i18n.t(`${section}.heading`)),
    ].join(' '),
  }
}
