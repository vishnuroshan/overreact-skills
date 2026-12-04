// The skills' content: code examples compile, templates hold the rules the skills promise,
// the docs match the package, and the helpers people copy into their apps behave correctly.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { describe, test } from 'node:test'
import { transformSync } from 'esbuild'
import { PACKAGE_NAME, main } from '../lib/installer.mjs'
import { REPO_ROOT, captureOutput } from './support.mjs'

const LOADERS = { ts: 'ts', tsx: 'tsx', js: 'js', jsx: 'jsx', mjs: 'js' }
const read = (path) => readFileSync(join(REPO_ROOT, path), 'utf8')
const readJson = (path) => JSON.parse(read(path))

function markdownFiles(dir) {
  return readdirSync(join(REPO_ROOT, dir), { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
    .map((entry) => relative(REPO_ROOT, join(entry.parentPath ?? entry.path, entry.name)).split(sep).join('/'))
    .sort()
}

/** Fenced code blocks in a markdown file, with the line each starts on. */
function codeBlocks(path) {
  const blocks = []
  const text = read(path)
  for (const match of text.matchAll(/^```(\w*)\n([\s\S]*?)^```/gm)) {
    blocks.push({ lang: match[1], code: match[2], line: text.slice(0, match.index).split('\n').length })
  }
  return blocks
}

let moduleCount = 0
/**
 * Compiles the code block in `path` that contains `marker` and imports it as a module.
 * Each call gets a fresh module, so module-level state (like a cache) starts empty.
 */
async function loadExample(path, marker, { exports = '' } = {}) {
  const block = codeBlocks(path).find((candidate) => candidate.code.includes(marker))
  assert.ok(block, `${path} has no code block containing "${marker}"`)
  const source = `${block.code}\n${exports}\n// module ${(moduleCount += 1)}`
  const { code } = transformSync(source, { loader: LOADERS[block.lang] ?? 'ts', format: 'esm' })
  return import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`)
}

describe('code examples', () => {
  const files = ['README.md', 'CONTRIBUTING.md', ...markdownFiles('skills')]
  for (const path of files) {
    const blocks = codeBlocks(path).filter((block) => block.lang in LOADERS || block.lang === 'json')
    if (blocks.length === 0) continue
    test(`${path}: all ${blocks.length} examples are valid ${[...new Set(blocks.map((block) => block.lang))].join('/')}`, () => {
      const errors = []
      for (const { lang, code, line } of blocks) {
        try {
          if (lang === 'json') JSON.parse(code)
          else transformSync(code, { loader: LOADERS[lang], format: 'esm', logLevel: 'silent' })
        } catch (error) {
          errors.push(`line ${line} (${lang}): ${(error.errors?.[0]?.text ?? error.message).split('\n')[0]}`)
        }
      }
      assert.deepEqual(errors, [])
    })
  }
})

describe('setup templates', () => {
  const assets = 'skills/setup-react-project/assets'

  for (const file of ['eslint.config.vite.js', 'eslint.config.next.mjs']) {
    test(`${file} is a valid module that enables the rules the skills rely on`, () => {
      const source = read(`${assets}/${file}`)
      transformSync(source, { loader: 'js', format: 'esm' })
      for (const rule of ['@typescript-eslint/no-floating-promises', 'no-nested-ternary', 'no-eval', 'no-implied-eval', 'no-new-func']) {
        assert.match(source, new RegExp(`'${rule}': 'error'`), `${file} doesn't enable ${rule}`)
      }
      // no-floating-promises needs type information.
      assert.match(source, /projectService: true/)
    })
  }

  test('the tsconfig template turns on the strictness the TypeScript skill assumes', () => {
    const { compilerOptions } = readJson(`${assets}/tsconfig.compilerOptions.json`)
    for (const flag of ['strict', 'noUncheckedIndexedAccess', 'noUnusedLocals', 'verbatimModuleSyntax']) {
      assert.equal(compilerOptions[flag], true, `${flag} is not on`)
    }
  })
})

describe('docs match the package', () => {
  const readme = read('README.md')

  test('install commands use the real package, plugin and marketplace names', () => {
    const plugin = readJson('.claude-plugin/plugin.json')
    const marketplace = readJson('.claude-plugin/marketplace.json')
    const installs = [...readme.matchAll(/(?:claude|codex) plugin (?:install|add) (\S+)@(\S+)/g)]
    assert.ok(installs.length >= 2, 'README should show the Claude Code and Codex install commands')
    for (const [, pluginName, marketplaceName] of installs) {
      assert.equal(pluginName, plugin.name)
      assert.equal(marketplaceName, marketplace.name)
    }
    for (const [, name] of readme.matchAll(/(?:npx|pnpm dlx|yarn dlx|bunx) ([a-z][\w-]*)(?:\s|$)/g)) {
      assert.equal(name, PACKAGE_NAME)
    }
  })

  test('the README documents exactly the options the CLI accepts', () => {
    const output = captureOutput()
    main(['--help'], output.io)
    const flags = (text) => [...new Set(text.match(/--[a-z][a-z-]+/g))].sort()
    const section = readme.split('## Installer options')[1]?.split('\n## ')[0] ?? ''
    assert.deepEqual(flags(section), flags(output.stdout()).filter((flag) => !['--help', '--version'].includes(flag)))
  })
})

describe('frontend-data security helpers', () => {
  const securityDoc = 'skills/frontend-data/SECURITY.md'

  describe('toSafeUrl', () => {
    const allowed = [
      ['https://example.com/profile', 'https://example.com/profile'],
      ['http://example.com', 'http://example.com/'],
      ['HTTPS://Example.com/Path', 'https://example.com/Path'],
    ]
    for (const [input, expected] of allowed) {
      test(`allows ${JSON.stringify(input)}`, async () => {
        const { toSafeUrl } = await loadExample(securityDoc, 'export function toSafeUrl')
        assert.equal(toSafeUrl(input), expected)
      })
    }

    const blocked = [
      'javascript:alert(1)',
      'JavaScript:alert(1)',
      ' javascript:alert(1)',
      'java\tscript:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'vbscript:msgbox(1)',
      'file:///etc/passwd',
      '/relative/path',
      'example.com',
      '',
    ]
    test(`blocks ${blocked.length} unsafe or non-absolute values`, async () => {
      const { toSafeUrl } = await loadExample(securityDoc, 'export function toSafeUrl')
      for (const input of blocked) assert.equal(toSafeUrl(input), undefined, `allowed ${JSON.stringify(input)}`)
    })
  })

  describe('safeRedirectPath', () => {
    const kept = ['/dashboard', '/settings?tab=2#billing', '/a//b']
    test('keeps paths on this site', async () => {
      const { safeRedirectPath } = await loadExample(securityDoc, 'export function safeRedirectPath')
      for (const input of kept) assert.equal(safeRedirectPath(input), input)
    })

    const offSite = {
      'a full URL': 'https://evil.com',
      'a protocol-relative URL': '//evil.com',
      'a backslash, which browsers read as a slash': '/\\evil.com',
      'a tab, which browsers strip': '/\t/evil.com',
      'a newline, which browsers strip': '/\n/evil.com',
      'a javascript: URL': 'javascript:alert(1)',
      'an empty value': '',
      'no value': null,
    }
    for (const [label, input] of Object.entries(offSite)) {
      test(`sends ${label} to / (${JSON.stringify(input)})`, async () => {
        const { safeRedirectPath } = await loadExample(securityDoc, 'export function safeRedirectPath')
        assert.equal(safeRedirectPath(input), '/')
      })
    }
  })
})

describe('frontend-data bounded cache', () => {
  const loadCache = () =>
    loadExample('skills/frontend-data/EXAMPLES.md', 'export function cacheThumbnail', {
      exports: 'export { thumbnailCache, MAX_THUMBNAILS }',
    })

  test('keeps at most MAX_THUMBNAILS entries, dropping the oldest', async () => {
    const { cacheThumbnail, thumbnailCache, MAX_THUMBNAILS } = await loadCache()
    for (let index = 0; index <= MAX_THUMBNAILS; index += 1) cacheThumbnail(`key-${index}`, `url-${index}`)
    assert.equal(thumbnailCache.size, MAX_THUMBNAILS)
    assert.equal(thumbnailCache.has('key-0'), false)
    assert.equal(thumbnailCache.get(`key-${MAX_THUMBNAILS}`), `url-${MAX_THUMBNAILS}`)
  })

  test('updating a cached key evicts nothing else', async () => {
    const { cacheThumbnail, thumbnailCache, MAX_THUMBNAILS } = await loadCache()
    for (let index = 0; index < MAX_THUMBNAILS; index += 1) cacheThumbnail(`key-${index}`, `url-${index}`)
    cacheThumbnail('key-50', 'new-url')
    assert.equal(thumbnailCache.size, MAX_THUMBNAILS)
    assert.equal(thumbnailCache.has('key-0'), true)
    assert.equal(thumbnailCache.get('key-50'), 'new-url')
  })
})
