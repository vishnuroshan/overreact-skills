// @vitest-environment node
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { contrastRatio, readTokens } from './tokens'

describe('contrastRatio', () => {
  test.each([
    ['#000000', '#ffffff', 21],
    ['#ffffff', '#000000', 21],
    ['#777777', '#ffffff', 4.48],
    ['#1c2fc2', '#1c2fc2', 1],
  ])('%s on %s is %d:1', (foreground, background, expected) => {
    expect(contrastRatio(foreground, background)).toBeCloseTo(expected, 2)
  })
})

describe('readTokens', () => {
  test('reads the colours declared on the root, in lower case', () => {
    const css = `
:root {
  color-scheme: light;
  --paper: #FFFFFF;
  --ink: #111111;
}
.other { --paper: #000000; }`

    expect(readTokens(css)).toEqual({ paper: '#ffffff', ink: '#111111' })
  })

  test('fails loudly when the stylesheet has no tokens', () => {
    expect(() => readTokens('body { margin: 0 }')).toThrow('Colour tokens not found')
  })
})

describe('colours', () => {
  const stylesheet = readFileSync(join(import.meta.dirname, '../src/styles.css'), 'utf8')
  const tokens = readTokens(stylesheet)
  const ratio = (foreground: string, background: string): number => {
    const first = tokens[foreground]
    const second = tokens[background]
    if (!first || !second) throw new Error(`Missing token: ${foreground} or ${background}`)
    return contrastRatio(first, second)
  }

  // WCAG AA for text.
  test.each([
    ['ink', 'paper'],
    ['ink', 'well'],
    ['muted', 'paper'],
    ['muted', 'well'],
    ['paper', 'ink'],
  ])('%s text on %s reaches 4.5:1', (foreground, background) => {
    expect(ratio(foreground, background)).toBeGreaterThanOrEqual(4.5)
  })

  // WCAG AA for large text (the wordmark's hovered letter) and for graphics (the squiggles).
  test.each([
    ['hot', 'paper'],
    ['hot', 'well'],
  ])('%s on %s reaches 3:1', (foreground, background) => {
    expect(ratio(foreground, background)).toBeGreaterThanOrEqual(3)
  })

  test('are one light theme that does not follow the system dark mode', () => {
    expect(stylesheet).toContain('color-scheme: light;')
    expect(stylesheet).not.toContain('prefers-color-scheme')
  })
})
