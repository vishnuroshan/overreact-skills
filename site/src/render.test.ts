import { SOURCES } from '../test/repo'
import { renderSite } from './render'

describe('renderSite', () => {
  const site = renderSite(SOURCES)
  const documents = new Map(
    site.pages.map((page) => [page.file, new DOMParser().parseFromString(page.body, 'text/html')]),
  )

  test('renders the landing page and the guidelines page, each with its own title and description', () => {
    expect(site.pages.map((page) => page.file)).toEqual(['index.html', 'guidelines.html'])
    expect(site.pages.map((page) => page.title)).toEqual([
      'Overreact: React judgement for coding agents',
      'React and TypeScript Guidelines | Overreact',
    ])
    for (const page of site.pages) {
      expect(page.language).toBe('en')
      expect(page.description.length).toBeGreaterThan(50)
    }
  })

  test('lists every character set in the display font, so the font subset has it', () => {
    for (const document of documents.values()) {
      const displayed = [...document.querySelectorAll('.wordmark, .font-display, .document h1')]
      expect(displayed.length).toBeGreaterThan(0)

      for (const element of displayed) {
        for (const character of element.textContent ?? '') {
          expect(site.displayText, `"${character}" in "${element.textContent}"`).toContain(character)
        }
      }
    }
  })

  test('links between the pages only to files and headings that exist', () => {
    for (const document of documents.values()) {
      for (const link of document.querySelectorAll('a[href]')) {
        const href = link.getAttribute('href') ?? ''
        if (href.startsWith('https://') || href === './') continue

        const [file, id] = href.split('#')
        const target = file ? documents.get(file) : document
        expect(target, `"${href}" points at a page that is not built`).toBeDefined()
        if (id) expect(target?.getElementById(id), `"${href}" points at a missing id`).not.toBeNull()
      }
    }
  })

  test('renders no script and no inline event handlers: the pages are static markup', () => {
    for (const document of documents.values()) {
      expect(document.querySelectorAll('script')).toHaveLength(0)

      for (const element of document.querySelectorAll('*')) {
        const handlers = element.getAttributeNames().filter((name) => name.startsWith('on'))
        expect(handlers).toEqual([])
      }
    }
  })
})
