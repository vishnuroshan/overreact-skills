// The published package: exactly what `npm pack` ships, and that the packed CLI runs.
// This is the only test file that starts processes. It runs in parallel with the others,
// and its CLI runs start concurrently.
import assert from 'node:assert/strict'
import { execFile, execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { before, describe, test } from 'node:test'
import { promisify } from 'node:util'
import { REPO_ROOT, hashTree, tempDirs } from './support.mjs'

const makeDir = tempDirs()
const execFileAsync = promisify(execFile)
const pkg = JSON.parse(readFileSync(join(REPO_ROOT, 'package.json'), 'utf8'))
const SKILL_NAMES = readdirSync(join(REPO_ROOT, 'skills')).sort()

// Bytes in the packed tarball. A jump past this usually means files that shouldn't ship.
const PACKED_SIZE_BUDGET = 80_000

function npm(args, options) {
  // Under `npm test`, npm_execpath is npm's own CLI script. Running it with this Node works
  // on every OS, where spawning `npm` directly needs a shell on Windows.
  const npmCli = process.env.npm_execpath
  if (npmCli && /npm-cli\.c?js$/.test(npmCli)) return execFileSync(process.execPath, [npmCli, ...args], options)
  return execFileSync('npm', args, { ...options, shell: process.platform === 'win32' })
}

let packed
before(() => {
  const destination = makeDir('pack')
  const [result] = JSON.parse(npm(['pack', '--json', '--pack-destination', destination], { cwd: REPO_ROOT, encoding: 'utf8' }))
  const extracted = makeDir('extracted')
  // A relative archive path keeps both GNU tar and Windows tar away from drive-letter parsing.
  execFileSync('tar', ['-xzf', relative(extracted, join(destination, result.filename))], { cwd: extracted })
  packed = { files: result.files.map((file) => file.path).sort(), size: result.size, root: join(extracted, 'package') }
})

describe('npm package', () => {
  test('ships the CLI, every skill file and the manifests, and nothing else', () => {
    const expected = [
      '.claude-plugin/icon.png',
      '.claude-plugin/marketplace.json',
      '.claude-plugin/plugin.json',
      'LICENSE',
      'README.md',
      'cli/overreact-skills.mjs',
      'gemini-extension.json',
      'lib/installer.mjs',
      'package.json',
      ...Object.keys(hashTree(join(REPO_ROOT, 'skills'))).map((path) => `skills/${path}`),
    ].sort()
    assert.deepEqual(packed.files, expected)
  })

  test(`stays under ${PACKED_SIZE_BUDGET / 1000} kB packed`, () => {
    assert.ok(packed.size < PACKED_SIZE_BUDGET, `packed size is ${packed.size} bytes`)
  })

  test('ships the skills byte for byte', () => {
    assert.deepEqual(hashTree(join(packed.root, 'skills')), hashTree(join(REPO_ROOT, 'skills')))
  })

  test('the CLI starts with a Node shebang, so npx and friends can run it', () => {
    const cli = readFileSync(join(packed.root, pkg.bin[pkg.name]), 'utf8')
    assert.equal(cli.split('\n')[0], '#!/usr/bin/env node')
  })
})

describe('packed CLI', { concurrency: true }, () => {
  const runPacked = (args, cwd) => {
    const home = makeDir('home')
    return execFileAsync(process.execPath, [join(packed.root, pkg.bin[pkg.name]), ...args], {
      cwd,
      env: { ...process.env, HOME: home, USERPROFILE: home },
      encoding: 'utf8',
    })
  }

  test('installs every skill into a project', async () => {
    const project = makeDir('project')
    const { stdout } = await runPacked([], project)
    assert.match(stdout, new RegExp(`Installed ${pkg.name} ${pkg.version.replaceAll('.', '\\.')}`))
    assert.deepEqual(readdirSync(join(project, '.claude/skills')).sort(), SKILL_NAMES)
    assert.deepEqual(readdirSync(join(project, '.agents/skills')).sort(), SKILL_NAMES)
  })

  test('prints its version', async () => {
    const { stdout } = await runPacked(['--version'], makeDir('project'))
    assert.equal(stdout.trim(), pkg.version)
  })

  test('exits with status 1 and a message on a bad argument', async () => {
    const failure = await runPacked(['--agent', 'notepad'], makeDir('project')).then(
      () => assert.fail('expected the CLI to fail'),
      (error) => error,
    )
    assert.equal(failure.code, 1)
    assert.match(failure.stderr, new RegExp(`^${pkg.name}: unknown agent "notepad"`))
    assert.equal(failure.stdout, '')
  })
})
