// Builds the landing page into dist/: one HTML file with its CSS and script inlined, plus the font.
// React renders the page here, at build time. The browser gets no React.
import { execFileSync } from 'node:child_process'
import { copyFileSync, cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'

import { build } from 'esbuild'
import subsetFont from 'subset-font'

import type { RenderedPage, RenderedSite, SiteSources } from '../src/render.tsx'
import { readTokens } from './tokens.ts'

const root = join(import.meta.dirname, '..')
const dist = join(root, 'dist')
const require = createRequire(import.meta.url)

// Where the site is served from. Only the canonical and social-card URLs need it: every link
// and asset in the pages is relative, so the site works unchanged under any address.
const SITE_URL = 'https://vishnuroshan.github.io/overreact-skills/'
const FONT_PATH = 'fonts/anybody.woff2'
// The ranges the page uses: bold to black, and from the narrow wordmark to the normal-width headings.
const FONT_AXES = { wght: { min: 600, max: 900 }, wdth: { min: 75, max: 100 } }

// React's production build: no development warnings in the rendered output.
process.env.NODE_ENV ??= 'production'

rmSync(dist, { recursive: true, force: true })
mkdirSync(join(dist, 'fonts'), { recursive: true })

const site = await renderSite()
const css = buildCss()
const script = await buildScript()
await buildFont(site.displayText)
cpSync(join(root, 'public'), dist, { recursive: true })

for (const page of site.pages) {
  writeFileSync(join(dist, page.file), document(page, css, script))
  console.log(`Built dist/${page.file}`)
}

/** Bundles the pages for Node and runs them. Node can't import .tsx on its own. */
async function renderSite(): Promise<RenderedSite> {
  const bundle = join(dist, 'render.mjs')
  await build({
    entryPoints: [join(root, 'src/render.tsx')],
    outfile: bundle,
    bundle: true,
    // Leave React and the Markdown tooling to Node: bundling CommonJS into an ES module breaks it.
    packages: 'external',
    platform: 'node',
    format: 'esm',
    jsx: 'automatic',
    logLevel: 'warning',
  })
  const module: unknown = await import(pathToFileURL(bundle).href)
  rmSync(bundle)
  if (!isRecord(module) || typeof module.renderSite !== 'function') {
    throw new Error('src/render.tsx no longer exports renderSite')
  }

  // Safe: the module was bundled a few lines up from src/render.tsx, whose renderSite has this type.
  const render = module.renderSite as (sources: SiteSources) => RenderedSite
  return render({
    skillsDir: join(root, '../skills'),
    guidelinesPath: join(root, '../GUIDELINES.md'),
  })
}

/** Tailwind scans the source for the classes in use and emits only those. */
function buildCss(): string {
  // The package exports only its package.json, so find the CLI through its "bin" entry.
  const manifestPath = require.resolve('@tailwindcss/cli/package.json')
  const manifest: unknown = JSON.parse(readFileSync(manifestPath, 'utf8'))
  const bin = isRecord(manifest) && isRecord(manifest.bin) ? manifest.bin.tailwindcss : undefined
  if (typeof bin !== 'string') throw new Error('@tailwindcss/cli no longer declares a "tailwindcss" command')
  const cli = join(dirname(manifestPath), bin)
  const output = join(dist, 'styles.css')
  execFileSync(process.execPath, [cli, '--input', 'src/styles.css', '--output', output, '--minify'], {
    cwd: root,
    stdio: ['ignore', 'ignore', 'inherit'],
  })
  const css = readFileSync(output, 'utf8')
  rmSync(output)
  return css
}

async function buildScript(): Promise<string> {
  const result = await build({
    entryPoints: [join(root, 'src/client/main.ts')],
    bundle: true,
    minify: true,
    format: 'esm',
    target: 'es2022',
    write: false,
    logLevel: 'warning',
  })
  const output = result.outputFiles[0]
  if (!output) throw new Error('esbuild produced no script')
  return output.text.trim()
}

/** Cuts the display font down to the characters the page sets in it. */
async function buildFont(text: string): Promise<void> {
  const packageDir = dirname(require.resolve('@fontsource-variable/anybody/package.json'))
  const source = readFileSync(join(packageDir, 'files/anybody-latin-standard-normal.woff2'))
  const subset = await subsetFont(source, text, { targetFormat: 'woff2', variationAxes: FONT_AXES })
  writeFileSync(join(dist, FONT_PATH), subset)
  // The SIL Open Font License asks that the licence travels with the font.
  copyFileSync(join(packageDir, 'LICENSE'), join(dist, 'fonts/OFL.txt'))
}

function document(page: RenderedPage, css: string, script: string): string {
  // Inline code can't contain its own closing tag. Neither file should, so fail loudly if one does.
  if (/<\/style/i.test(css)) throw new Error('The CSS contains "</style", which would end the inline <style>')
  if (/<\/script/i.test(script))
    throw new Error('The script contains "</script", which would end the inline <script>')

  const tokens = readTokens(readFileSync(join(root, 'src/styles.css'), 'utf8'))
  const title = escapeHtml(page.title)
  const description = escapeHtml(page.description)
  const url = SITE_URL + (page.file === 'index.html' ? '' : page.file)

  return `<!doctype html>
<html lang="${escapeHtml(page.language)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="${tokens.light.paper}" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="${tokens.dark.paper}" media="(prefers-color-scheme: dark)">
<link rel="canonical" href="${url}">
<link rel="icon" href="favicon.ico" sizes="32x32">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:image" content="${SITE_URL}og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="${FONT_PATH}" as="font" type="font/woff2" crossorigin>
<style>${css}</style>
</head>
<body class="font-sans text-base antialiased">
${page.body}
<script type="module">${script}</script>
</body>
</html>
`
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}
