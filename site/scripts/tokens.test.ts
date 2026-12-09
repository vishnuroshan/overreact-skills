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
  test('reads both schemes, and dark keeps a light value it does not override', () => {
    const css = `
:root {
  --paper: #FFFFFF;
  --ink: #111111;
}
@media (prefers-color-scheme: dark) {
  :root {
    --paper: #000000;
  }
}`

    expect(readTokens(css)).toEqual({
      light: { paper: '#ffffff', ink: '#111111' },
      dark: { paper: '#000000', ink: '#111111' },
    })
  })

  test('fails loudly when the stylesheet has no tokens', () => {
    expect(() => readTokens('body { margin: 0 }')).toThrow('Colour tokens not found')
  })
})

describe.each(['light', 'dark'] as const)('%s colours', (scheme) => {
  const tokens = readTokens(readFileSync(join(import.meta.dirname, '../src/styles.css'), 'utf8'))[scheme]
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

  // WCAG AA for large text (the wordmark mid-stretch) and for graphics (the squiggles).
  test.each([
    ['hot', 'paper'],
    ['hot', 'well'],
  ])('%s on %s reaches 3:1', (foreground, background) => {
    expect(ratio(foreground, background)).toBeGreaterThanOrEqual(3)
  })
})
