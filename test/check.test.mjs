// The repo checker (`npm run check`) and the version sync script, run against small fixture
// repos. Each case breaks exactly one invariant and expects exactly one matching problem,
// so a rule that stops firing, or starts firing on valid repos, fails here.
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, test } from 'node:test'
import { LIMITS, checkRepo } from '../scripts/check-skills.mjs'
import { MANIFESTS, syncVersion } from '../scripts/sync-version.mjs'
import { REPO_ROOT, tempDirs, writeTree } from './support.mjs'

const makeDir = tempDirs()
const json = (value) => `${JSON.stringify(value, null, 2)}\n`

function skillFile(frontmatter, body) {
  const lines = Object.entries(frontmatter).map(([key, value]) => `${key}: ${value}`)
  return `---\n${lines.join('\n')}\n---\n\n${body}\n`
}

function openaiYaml(userInvoked) {
  const policy = userInvoked ? 'policy:\n  allow_implicit_invocation: false\n' : ''
  return `interface:\n  display_name: "Demo"\n  short_description: "Demo skill"\n${policy}`
}

const ALPHA = {
  'skills/alpha/SKILL.md': skillFile(
    { name: 'alpha', description: 'Alpha conventions. Use when writing alpha code.' },
    'Read [EXAMPLES.md](EXAMPLES.md). When the `tdd` skill is available, call the Skill tool with "tdd".',
  ),
  // Links and skill names inside code blocks are examples, not references.
  'skills/alpha/EXAMPLES.md': '# Examples\n\n```md\n[not a link](missing.md), call the Skill tool with "ghost"\n```\n',
  'skills/alpha/agents/openai.yaml': openaiYaml(false),
}

/** A small repo that passes every check: one model-invoked skill and a review skill. */
function validRepo(extraFiles = {}) {
  const root = makeDir('repo')
  writeTree(root, {
    'package.json': json({ name: 'demo-skills', version: '1.2.3' }),
    '.claude-plugin/plugin.json': json({ name: 'demo', version: '1.2.3', skills: ['./skills/alpha', './skills/react-review'] }),
    '.claude-plugin/marketplace.json': json({ name: 'me', plugins: [{ name: 'demo', source: './' }] }),
    'gemini-extension.json': json({ name: 'demo-skills', version: '1.2.3' }),
    'README.md': '# Demo\n\n- [alpha](skills/alpha/SKILL.md)\n- [react-review](skills/react-review/SKILL.md)\n',
    ...ALPHA,
    'skills/react-review/SKILL.md': skillFile(
      { name: 'react-review', description: 'Review a diff.', 'disable-model-invocation': true },
      'Call the Skill tool once for each reference skill:\n\n- "alpha" for alpha code\n',
    ),
    'skills/react-review/agents/openai.yaml': openaiYaml(true),
    ...extraFiles,
  })
  return root
}

function edit(root, path, change) {
  const file = join(root, path)
  writeFileSync(file, change(readFileSync(file, 'utf8')))
}

const editJson = (root, path, change) => edit(root, path, (text) => json(change(JSON.parse(text))))

describe('checkRepo', () => {
  test('passes the real repo', () => {
    assert.deepEqual(checkRepo(REPO_ROOT), [])
  })

  test('passes a valid fixture repo, ignoring links and skill names inside code blocks', () => {
    assert.deepEqual(checkRepo(validRepo()), [])
  })

  const cases = [
    {
      name: 'a skill missing from plugin.json',
      change: (root) => editJson(root, '.claude-plugin/plugin.json', (plugin) => ({ ...plugin, skills: ['./skills/alpha'] })),
      expect: /plugin\.json: skills array is missing \.\/skills\/react-review/,
    },
    {
      name: 'plugin.json listing a skill that does not exist',
      change: (root) => editJson(root, '.claude-plugin/plugin.json', (plugin) => ({ ...plugin, skills: [...plugin.skills, './skills/ghost'] })),
      expect: /lists \.\/skills\/ghost, which does not exist/,
    },
    {
      name: 'a skill the README does not link',
      change: (root) => edit(root, 'README.md', (text) => text.replace('- [alpha](skills/alpha/SKILL.md)\n', '')),
      expect: /README\.md: no link to skills\/alpha\/SKILL\.md/,
    },
    {
      name: 'a manifest version drifting from package.json',
      change: (root) => editJson(root, 'gemini-extension.json', (manifest) => ({ ...manifest, version: '1.2.4' })),
      expect: /version mismatch: gemini-extension\.json has 1\.2\.4, package\.json has 1\.2\.3/,
    },
    {
      name: 'a Gemini extension named differently from the package',
      change: (root) => editJson(root, 'gemini-extension.json', (manifest) => ({ ...manifest, name: 'other' })),
      expect: /gemini-extension\.json: name "other" does not match package\.json "demo-skills"/,
    },
    {
      name: 'a marketplace with no entry for the plugin',
      change: (root) => editJson(root, '.claude-plugin/marketplace.json', (market) => ({ ...market, plugins: [{ name: 'other', source: './' }] })),
      expect: /no plugin entry named "demo" with source "\.\/"/,
    },
    {
      name: 'a skill name that does not match its folder',
      change: (root) => edit(root, 'skills/alpha/SKILL.md', (text) => text.replace('name: alpha', 'name: alpha-two')),
      expect: /skills\/alpha\/SKILL\.md: name "alpha-two" does not match folder "alpha"/,
    },
    {
      name: 'frontmatter that is not valid YAML',
      change: (root) => edit(root, 'skills/alpha/SKILL.md', (text) => text.replace('name: alpha\n', 'name: alpha\nname: again\n')),
      expect: /skills\/alpha\/SKILL\.md: Map keys must be unique/,
    },
    {
      name: 'a SKILL.md without frontmatter',
      change: (root) => writeFileSync(join(root, 'skills/alpha/SKILL.md'), '# Alpha\n\nRead [EXAMPLES.md](EXAMPLES.md).\n'),
      expect: /skills\/alpha\/SKILL\.md: no frontmatter block/,
    },
    {
      name: 'a missing description',
      change: (root) => edit(root, 'skills/alpha/SKILL.md', (text) => text.replace(/description: .*\n/, '')),
      expect: /skills\/alpha\/SKILL\.md: missing description/,
    },
    {
      name: 'a description containing angle brackets',
      change: (root) => edit(root, 'skills/alpha/SKILL.md', (text) => text.replace('Alpha conventions.', 'Alpha <Button> conventions.')),
      expect: /description contains angle brackets/,
    },
    {
      name: 'a description over 1024 characters',
      change: (root) => edit(root, 'skills/alpha/SKILL.md', (text) => text.replace('Alpha conventions.', `Alpha ${'x'.repeat(1030)}.`)),
      expect: /description is over 1024 characters/,
    },
    {
      name: 'a model-invoked description that never says when to use it',
      change: (root) => edit(root, 'skills/alpha/SKILL.md', (text) => text.replace(' Use when writing alpha code.', '')),
      expect: /model-invoked description should say "Use when"/,
    },
    {
      name: 'a user-invoked description longer than a one-line label',
      change: (root) => edit(root, 'skills/react-review/SKILL.md', (text) => text.replace('Review a diff.', `Review ${'a'.repeat(LIMITS.userDescription)}.`)),
      expect: new RegExp(`user-invoked description is over ${LIMITS.userDescription} characters`),
    },
    {
      name: 'a SKILL.md over the line limit',
      change: (root) => edit(root, 'skills/alpha/SKILL.md', (text) => text + '- rule\n'.repeat(LIMITS.skillLines)),
      expect: new RegExp(`skills/alpha/SKILL\\.md: \\d+ lines, over the ${LIMITS.skillLines}-line limit`),
    },
    {
      name: 'model-invoked descriptions over the always-loaded budget',
      limits: { ...LIMITS, modelDescriptionBudget: 20 },
      change: () => {},
      expect: /model-invoked descriptions total \d+ characters, over the 20 budget/,
    },
    {
      name: 'Codex metadata that disagrees about invocation',
      change: (root) => writeFileSync(join(root, 'skills/react-review/agents/openai.yaml'), openaiYaml(false)),
      expect: /skills\/react-review: disable-model-invocation and agents\/openai\.yaml policy disagree/,
    },
    {
      name: 'missing Codex metadata',
      change: (root) => rmSync(join(root, 'skills/alpha/agents'), { recursive: true }),
      expect: /skills\/alpha: no agents\/openai\.yaml/,
    },
    {
      name: 'an em-dash in prose',
      change: (root) => edit(root, 'README.md', (text) => `${text}\nFast \u2014 and readable.\n`),
      expect: /README\.md: contains an em-dash/,
    },
    {
      name: 'a broken relative link',
      change: (root) => edit(root, 'skills/alpha/SKILL.md', (text) => `${text}\nSee [the guide](GUIDE.md).\n`),
      expect: /skills\/alpha\/SKILL\.md: broken link to GUIDE\.md/,
    },
    {
      name: 'a link into another skill folder',
      change: (root) => edit(root, 'skills/alpha/SKILL.md', (text) => `${text}\nSee [review](../react-review/SKILL.md).\n`),
      expect: /skills\/alpha\/SKILL\.md: links into skills\/react-review; call the Skill tool instead/,
    },
    {
      name: 'a reference file nothing links to',
      change: (root) => writeTree(root, { 'skills/alpha/UNUSED.md': '# Never loaded\n' }),
      expect: /skills\/alpha\/UNUSED\.md: not linked from SKILL\.md/,
    },
    {
      name: 'an asset nothing links to',
      change: (root) => writeTree(root, { 'skills/alpha/assets/config.json': '{}\n' }),
      expect: /skills\/alpha\/assets\/config\.json: not linked from SKILL\.md/,
    },
    {
      name: 'a reference to a user-invoked skill',
      change: (root) => edit(root, 'skills/alpha/SKILL.md', (text) => `${text}\nThen call the Skill tool with "react-review".\n`),
      expect: /skills\/alpha: calls "react-review", which is user-invoked/,
    },
    {
      name: 'a reference to a skill that does not exist',
      change: (root) => edit(root, 'skills/alpha/SKILL.md', (text) => `${text}\nThen call the Skill tool with "ghost-skill".\n`),
      expect: /skills\/alpha: calls "ghost-skill", which is not a skill here or a known external skill/,
    },
    {
      name: 'a reference skill the review skill does not load',
      change: (root) => {
        writeTree(root, {
          'skills/beta/SKILL.md': skillFile({ name: 'beta', description: 'Beta conventions. Use when writing beta code.' }, 'Beta rules.'),
          'skills/beta/agents/openai.yaml': openaiYaml(false),
        })
        editJson(root, '.claude-plugin/plugin.json', (plugin) => ({ ...plugin, skills: [...plugin.skills, './skills/beta'] }))
        edit(root, 'README.md', (text) => `${text}- [beta](skills/beta/SKILL.md)\n`)
      },
      expect: /skills\/react-review: does not load "beta", so reviews skip its rules/,
    },
  ]

  for (const { name, change, expect, limits } of cases) {
    test(`reports ${name}, and nothing else`, () => {
      const root = validRepo()
      change(root)
      const failures = checkRepo(root, { limits })
      assert.equal(failures.length, 1, `expected one problem, got:\n${failures.join('\n')}`)
      assert.match(failures[0], expect)
    })
  }

  test('reports a malformed manifest instead of crashing', () => {
    const root = validRepo()
    writeFileSync(join(root, 'gemini-extension.json'), '{ "name": ')
    const failures = checkRepo(root)
    assert.ok(failures.some((failure) => /^gemini-extension\.json: .*JSON/.test(failure)), failures.join('\n'))
  })

  test('reports a skill folder without a SKILL.md, without inventing orphan files', () => {
    const root = validRepo({ 'skills/gamma/agents/openai.yaml': openaiYaml(false) })
    editJson(root, '.claude-plugin/plugin.json', (plugin) => ({ ...plugin, skills: [...plugin.skills, './skills/gamma'] }))
    edit(root, 'README.md', (text) => `${text}- gamma (skills/gamma/SKILL.md)\n`)
    assert.deepEqual(checkRepo(root), ['skills/gamma: no SKILL.md'])
  })
})

describe('check-skills script', () => {
  // These guard the "run when executed directly" check. If it broke, the script would print
  // nothing and exit 0, and CI would pass without checking anything.
  const runScript = (root) => {
    const result = spawnSync(process.execPath, [join(REPO_ROOT, 'scripts/check-skills.mjs'), root], { encoding: 'utf8' })
    return { status: result.status, stdout: result.stdout, stderr: result.stderr }
  }

  test('exits 0 and says so for a valid repo', () => {
    const { status, stdout } = runScript(validRepo())
    assert.equal(status, 0)
    assert.match(stdout, /^All 2 skills pass\.$/m)
  })

  test('exits 1 and lists every problem for a broken repo', () => {
    const root = validRepo()
    edit(root, 'README.md', (text) => `${text}\nFast \u2014 and readable. See [the guide](GUIDE.md).\n`)
    const { status, stderr } = runScript(root)
    assert.equal(status, 1)
    assert.match(stderr, /README\.md: contains an em-dash/)
    assert.match(stderr, /README\.md: broken link to GUIDE\.md/)
    assert.match(stderr, /2 problem\(s\)\./)
  })
})

describe('syncVersion', () => {
  test('copies package.json\'s version into every manifest and keeps their other fields', () => {
    const root = validRepo()
    editJson(root, 'package.json', (pkg) => ({ ...pkg, version: '2.0.0' }))
    const before = Object.fromEntries(MANIFESTS.map((file) => [file, JSON.parse(readFileSync(join(root, file), 'utf8'))]))

    assert.equal(syncVersion(root), '2.0.0')

    for (const file of MANIFESTS) {
      const text = readFileSync(join(root, file), 'utf8')
      assert.deepEqual(JSON.parse(text), { ...before[file], version: '2.0.0' })
      assert.ok(text.endsWith('}\n'), `${file} should end with a newline`)
    }
    assert.deepEqual(checkRepo(root), [])
  })

  test('runs as a script, as `npm version` does', () => {
    const root = validRepo()
    editJson(root, 'package.json', (pkg) => ({ ...pkg, version: '3.0.0' }))
    const output = execFileSync(process.execPath, [join(REPO_ROOT, 'scripts/sync-version.mjs'), root], { encoding: 'utf8' })
    assert.equal(output.trim(), 'Manifests set to 3.0.0')
    assert.equal(JSON.parse(readFileSync(join(root, 'gemini-extension.json'), 'utf8')).version, '3.0.0')
  })
})
