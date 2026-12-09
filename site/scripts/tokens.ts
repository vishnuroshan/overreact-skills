export type Tokens = Record<string, string>

const ROOT_BLOCK = /^:root\s*\{([^}]*)\}/m
const HEX_TOKEN = /--([\w-]+):\s*(#[0-9a-f]{6})\b/gi

/** Reads the colour tokens from the stylesheet, which is their single source of truth. */
export function readTokens(css: string): Tokens {
  const block = css.match(ROOT_BLOCK)?.[1]
  if (!block) throw new Error('Colour tokens not found in the stylesheet')

  const tokens: Tokens = {}
  for (const [, name, value] of block.matchAll(HEX_TOKEN)) {
    if (name && value) tokens[name] = value.toLowerCase()
  }
  return tokens
}

/** WCAG 2 contrast ratio between two #rrggbb colours, from 1 (identical) to 21 (black on white). */
export function contrastRatio(first: string, second: string): number {
  const firstLuminance = luminance(first)
  const secondLuminance = luminance(second)
  return (
    (Math.max(firstLuminance, secondLuminance) + 0.05) / (Math.min(firstLuminance, secondLuminance) + 0.05)
  )
}

function luminance(hex: string): number {
  const channel = (start: number): number => {
    const value = parseInt(hex.slice(start, start + 2), 16) / 255
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5)
}
