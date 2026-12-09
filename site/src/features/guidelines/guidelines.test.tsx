import { screen, within } from '@testing-library/react'
import axe from 'axe-core'

import { renderWithProviders } from '../../../test/render'
import { SOURCES } from '../../../test/repo'
import { parseGuidelines, readGuidelines } from './guidelines'
import { GuidelinesPage } from './GuidelinesPage'
import { GuidelinesTeaser } from './GuidelinesTeaser'

const SAMPLE = `# Sample Guidelines

An introduction.

## Contents

1. [State](#1-state)
2. [Next.js](#2-nextjs)

---

## 1. State

Keep it low. See [Next.js](#2-nextjs).

### 1.1 Derive values

\`\`\`md
## Not a section: this heading is inside a code block
\`\`\`

## 2. Next.js

Server first.
`

describe('parseGuidelines', () => {
  test('takes the title from the top heading', () => {
    expect(parseGuidelines(SAMPLE).title).toBe('Sample Guidelines')
  })

  test('lists the sections with the ids GitHub gives their headings', () => {
    expect(parseGuidelines(SAMPLE).sections).toEqual([
      { id: '1-state', title: '1. State' },
      { id: '2-nextjs', title: '2. Next.js' },
    ])
  })

  test('splits the introduction from the sections', () => {
    const { intro, body } = parseGuidelines(SAMPLE)

    expect(intro.trim()).toBe('# Sample Guidelines\n\nAn introduction.')
    expect(body.startsWith('## 1. State')).toBe(true)
    expect(body.trimEnd().endsWith('Server first.')).toBe(true)
  })

  test("drops the document's own table of contents, which the page replaces", () => {
    const { intro, body } = parseGuidelines(SAMPLE)

    expect(intro + body).not.toContain('## Contents')
    expect(intro + body).not.toContain('[State](#1-state)')
  })

  test('refuses a document without a title or sections', () => {
    expect(() => parseGuidelines('Just a paragraph.')).toThrow('The guidelines need a "# Title"')
  })
})

describe('GuidelinesPage', () => {
  const guidelines = readGuidelines(SOURCES.guidelinesPath)

  function renderGuidelinesPage() {
    return renderWithProviders(<GuidelinesPage guidelines={guidelines} homeHref="./" />)
  }

  test('is titled by the document and links home through the wordmark', () => {
    renderGuidelinesPage()

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('React and TypeScript Guidelines')
    expect(screen.getByRole('link', { name: 'Overreact' })).toHaveAttribute('href', './')
  })

  test('lists every section, each linking to its heading', () => {
    renderGuidelinesPage()

    const links = within(screen.getByRole('navigation', { name: 'Guideline sections' })).getAllByRole('link')

    expect(links).toHaveLength(24)
    expect(links[0]).toHaveTextContent('1. Design principles')
    for (const link of links) {
      const heading = document.getElementById((link.getAttribute('href') ?? '').slice(1))
      expect(heading?.tagName).toBe('H2')
      expect(heading).toHaveTextContent(link.textContent ?? '')
    }
  })

  test("keeps every one of the document's cross-references working", () => {
    renderGuidelinesPage()

    const targets = screen
      .getAllByRole('link')
      .map((link) => link.getAttribute('href') ?? '')
      .filter((href) => href.startsWith('#'))

    expect(targets.length).toBeGreaterThan(24)
    for (const target of targets) {
      expect(document.getElementById(target.slice(1)), `nothing has the id "${target}"`).not.toBeNull()
    }
  })

  test('shows the review checklist as a plain list, without unlabelled form controls', () => {
    renderGuidelinesPage()

    expect(screen.queryAllByRole('checkbox')).toEqual([])
    expect(document.querySelectorAll('input[type="checkbox"][aria-hidden="true"]').length).toBeGreaterThan(5)
  })

  test('passes axe', async () => {
    const { container } = renderGuidelinesPage()

    const results = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })

    expect(results.violations.map((violation) => `${violation.id}: ${violation.help}`)).toEqual([])
  })
})

describe('GuidelinesTeaser', () => {
  test('says how many sections there are and links to each one on the guidelines page', () => {
    const { sections } = parseGuidelines(SAMPLE)
    renderWithProviders(<GuidelinesTeaser sections={sections} guidelinesHref="guidelines.html" />)

    expect(screen.getByText(/2 sections/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Read the guidelines' })).toHaveAttribute(
      'href',
      'guidelines.html',
    )
    expect(screen.getByRole('link', { name: '2. Next.js' })).toHaveAttribute(
      'href',
      'guidelines.html#2-nextjs',
    )
  })
})
