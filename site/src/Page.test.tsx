import { screen, within } from '@testing-library/react'
import axe from 'axe-core'

import { renderWithProviders } from '../test/render'
import { SOURCES } from '../test/repo'
import { readGuidelines } from './features/guidelines'
import { readSkillDocuments } from './features/skills'
import { Page } from './Page'

const SECTION_NAMES = [
  'Install',
  'What your agent learns',
  'One rule, before and after',
  'The full guidelines',
  'Works in your agent',
  'Why these rules',
  'Contributions welcome',
]

function renderPage() {
  return renderWithProviders(
    <Page
      skills={readSkillDocuments(SOURCES.skillsDir)}
      guidelineSections={readGuidelines(SOURCES.guidelinesPath).sections}
      guidelinesHref="guidelines.html"
    />,
  )
}

describe('Page', () => {
  test('has one top-level heading, the product name', () => {
    renderPage()

    const headings = screen.getAllByRole('heading', { level: 1 })
    expect(headings).toHaveLength(1)
    expect(headings[0]).toHaveTextContent('Overreact')
  })

  test('has the page landmarks', () => {
    renderPage()

    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('main')).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
  })

  test('names each section after its heading, in reading order', () => {
    renderPage()

    const main = screen.getByRole('main')
    const headings = within(main).getAllByRole('heading', { level: 2 })

    expect(headings.map((heading) => heading.textContent)).toEqual(SECTION_NAMES)
    for (const name of SECTION_NAMES) {
      expect(within(main).getByRole('region', { name })).toBeInTheDocument()
    }
  })

  test('never skips a heading level', () => {
    renderPage()

    const levels = screen.getAllByRole('heading').map((heading) => Number(heading.tagName.slice(1)))
    levels.forEach((level, index) => {
      const previous = levels[index - 1] ?? 0
      expect(level - previous).toBeLessThanOrEqual(1)
    })
  })

  test('points people who would rather not install at the skills they can copy', () => {
    renderPage()

    const link = screen.getByRole('link', { name: 'Open any skill below' })
    const target = document.querySelector(link.getAttribute('href') ?? '')

    expect(target).toBe(screen.getByRole('region', { name: 'What your agent learns' }))
  })

  test('says where the rules come from: nine years of work, a year of use, and who built what', () => {
    renderPage()

    const about = screen.getByRole('region', { name: 'Why these rules' })
    expect(about).toHaveTextContent('nine years')
    expect(about).toHaveTextContent('almost a year')
    expect(about).toHaveTextContent('The package was built with Claude.')
    expect(about).toHaveTextContent('This page was built by a coding agent following the skills.')
    expect(within(about).getByRole('link', { name: 'Vishnu Roshan' })).toHaveAttribute(
      'href',
      'https://vishnuroshan.com',
    )
  })

  test("links to the author's website from the footer", () => {
    renderPage()

    const footer = screen.getByRole('contentinfo')

    expect(within(footer).getByRole('link', { name: 'vishnuroshan.com' })).toHaveAttribute(
      'href',
      'https://vishnuroshan.com',
    )
  })

  test('invites contributions, with a way to open an issue and the contributing guide', () => {
    renderPage()

    const contribute = screen.getByRole('region', { name: 'Contributions welcome' })

    expect(
      within(contribute)
        .getAllByRole('term')
        .map((term) => term.textContent),
    ).toEqual(['Challenge a rule', 'Propose a rule or an example', 'Fix something'])
    expect(within(contribute).getByRole('link', { name: 'Open an issue' })).toHaveAttribute(
      'href',
      'https://github.com/vishnuroshan/overreact-skills/issues/new',
    )
    expect(within(contribute).getByRole('link', { name: 'CONTRIBUTING.md' })).toHaveAttribute(
      'href',
      'https://github.com/vishnuroshan/overreact-skills/blob/main/CONTRIBUTING.md',
    )
  })

  test('gives every link a name and a destination', () => {
    renderPage()

    for (const link of screen.getAllByRole('link')) {
      expect(link).toHaveAccessibleName()
      expect(link.getAttribute('href')).toMatch(/^(https:\/\/|\.\/|#|guidelines\.html)/)
    }
  })

  test('passes axe', async () => {
    const { container } = renderPage()

    // jsdom has no layout or colours, so contrast is checked from the tokens in scripts/tokens.test.ts.
    const results = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })

    expect(results.violations.map((violation) => `${violation.id}: ${violation.help}`)).toEqual([])
  })
})
