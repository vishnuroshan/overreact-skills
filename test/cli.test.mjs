// The installer CLI, driven through `main` in-process: arguments in, files, output and exit
// code out. Spawning a process per test would cost ~50 ms each; package.test.mjs covers the
// real binary once.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, test } from 'node:test'
import { MARKER, PACKAGE_NAME, SKILLS_SOURCE, VERSION, main, readSkills, resolveTargets } from '../lib/installer.mjs'
import { captureOutput, hashTree, tempDirs, writeTree } from './support.mjs'

const makeDir = tempDirs()
const ALL_SKILLS = readdirSync(SKILLS_SOURCE).sort()
const SOURCE_HASHES = Object.fromEntries(ALL_SKILLS.map((name) => [name, hashTree(join(SKILLS_SOURCE, name))]))

/** Runs the CLI in a fresh project folder and home folder unless given existing ones. */
function run(args, { cwd = makeDir('project'), home = makeDir('home') } = {}) {
  const output = captureOutput()
  const code = main(args, { cwd, home, ...output.io })
  return { code, cwd, home, stdout: output.stdout(), stderr: output.stderr() }
}

const listDir = (dir) => (existsSync(dir) ? readdirSync(dir).sort() : [])
// Printed paths use the platform's separator: `.claude/skills` here, `.claude\skills` on Windows.

function assertInstalledCopy(skillsDir, name) {
  assert.deepEqual(hashTree(join(skillsDir, name), { ignore: [MARKER] }), SOURCE_HASHES[name], `${name} differs from the source`)
}

describe('install', () => {
  test('copies every skill, byte for byte, for Claude Code and the shared .agents folder', () => {
    const { code, cwd } = run([])
    assert.equal(code, 0)
    for (const dir of ['.claude/skills', '.agents/skills']) {
      assert.deepEqual(listDir(join(cwd, dir)), ALL_SKILLS)
      for (const name of ALL_SKILLS) assertInstalledCopy(join(cwd, dir), name)
    }
  })

  test('marks each installed skill with the package name and version', () => {
    const { cwd } = run(['--agent', 'claude', '--skill', 'react-review'])
    assert.equal(readFileSync(join(cwd, '.claude/skills/react-review', MARKER), 'utf8'), `${PACKAGE_NAME}@${VERSION}\n`)
  })

  test('installs only the chosen agents and skills, from repeated or comma-separated flags in any case', () => {
    const { cwd } = run(['-a', 'claude', '-s', 'React-Review, typescript-modeling', '--skill', 'accessible-ui'])
    assert.deepEqual(listDir(join(cwd, '.claude/skills')), ['accessible-ui', 'react-review', 'typescript-modeling'])
    assert.equal(existsSync(join(cwd, '.agents')), false)
  })

  test('writes one shared .agents folder when several agents read it', () => {
    const { stdout, cwd } = run(['--agent', 'codex,gemini,antigravity', '--skill', 'react-review'])
    assert.deepEqual(listDir(cwd), ['.agents'])
    assert.match(stdout, /\.agents[\\/]skills\s+\(Codex, Gemini CLI, Antigravity\)/)
  })

  test('a second run restores edited files and drops files the skill no longer has', () => {
    const cwd = makeDir('project')
    run(['--agent', 'claude'], { cwd })
    const skillDir = join(cwd, '.claude/skills/react-components')
    writeFileSync(join(skillDir, 'SKILL.md'), 'edited')
    writeFileSync(join(skillDir, 'REMOVED-IN-NEW-VERSION.md'), 'stale')

    const { stdout } = run(['--agent', 'claude'], { cwd })

    assertInstalledCopy(join(cwd, '.claude/skills'), 'react-components')
    assert.match(stdout, /updated\s+react-components/)
  })

  test('leaves a same-named skill it did not install, and says so', () => {
    const cwd = makeDir('project')
    writeTree(cwd, { '.claude/skills/react-review/SKILL.md': 'my own skill' })

    const { code, stdout } = run(['--agent', 'claude'], { cwd })

    assert.equal(code, 0)
    assert.equal(readFileSync(join(cwd, '.claude/skills/react-review/SKILL.md'), 'utf8'), 'my own skill')
    assert.match(stdout, /skipped\s+react-review: a skill with this name already exists/)
    assert.match(stdout, /Skipped 1 existing skill/)
    assertInstalledCopy(join(cwd, '.claude/skills'), 'react-components')
  })

  test('--force replaces a same-named skill it did not install', () => {
    const cwd = makeDir('project')
    writeTree(cwd, { '.claude/skills/react-review/SKILL.md': 'my own skill' })

    run(['--agent', 'claude', '--force'], { cwd })

    assertInstalledCopy(join(cwd, '.claude/skills'), 'react-review')
  })

  test('--force replaces a symlinked skill without touching the folder the link points to', () => {
    const cwd = makeDir('project')
    const elsewhere = makeDir('other-repo')
    writeTree(elsewhere, { 'SKILL.md': 'linked skill' })
    mkdirSync(join(cwd, '.claude/skills'), { recursive: true })
    // Junctions need no admin rights on Windows; other platforms ignore the type.
    symlinkSync(elsewhere, join(cwd, '.claude/skills/react-review'), 'junction')

    run(['--agent', 'claude', '--force'], { cwd })

    assert.equal(readFileSync(join(elsewhere, 'SKILL.md'), 'utf8'), 'linked skill')
    assertInstalledCopy(join(cwd, '.claude/skills'), 'react-review')
  })

  test('treats a broken symlink as an existing skill instead of crashing', () => {
    const cwd = makeDir('project')
    mkdirSync(join(cwd, '.claude/skills'), { recursive: true })
    symlinkSync(join(cwd, 'deleted-folder'), join(cwd, '.claude/skills/react-review'), 'junction')

    const { code, stdout } = run(['--agent', 'claude'], { cwd })
    assert.equal(code, 0)
    assert.match(stdout, /skipped\s+react-review/)

    run(['--agent', 'claude', '--force'], { cwd })
    assertInstalledCopy(join(cwd, '.claude/skills'), 'react-review')
  })

  test('works in folders whose path contains spaces', () => {
    const cwd = join(makeDir('project'), 'my react app')
    mkdirSync(cwd)
    run(['--agent', 'claude', '--skill', 'react-review'], { cwd })
    assertInstalledCopy(join(cwd, '.claude/skills'), 'react-review')
  })

  test('--dry-run reports the plan and writes nothing', () => {
    const { code, cwd, stdout } = run(['--dry-run'])
    assert.equal(code, 0)
    assert.deepEqual(listDir(cwd), [])
    assert.match(stdout, /added\s+react-review/)
    assert.match(stdout, /Dry run: nothing was changed/)
  })
})

describe('global install', () => {
  test('writes to the home folder and leaves the project alone', () => {
    const { cwd, home } = run(['--global', '--agent', 'claude'])
    assert.deepEqual(listDir(join(home, '.claude/skills')), ALL_SKILLS)
    assert.deepEqual(listDir(cwd), [])
  })

  const detection = [
    { has: [], expect: ['.claude/skills'] },
    { has: ['.codex'], expect: ['.claude/skills', '.agents/skills'] },
    { has: ['.agents'], expect: ['.claude/skills', '.agents/skills'] },
    { has: ['.gemini'], expect: ['.claude/skills', '.agents/skills'] },
    { has: ['.gemini/config'], expect: ['.claude/skills', '.agents/skills', '.gemini/config/skills'] },
    { has: ['.gemini/antigravity'], expect: ['.claude/skills', '.agents/skills', '.gemini/config/skills'] },
  ]
  for (const { has, expect } of detection) {
    test(`targets ${expect.join(' + ')} when home has ${has.join(', ') || 'no other agent folders'}`, () => {
      const home = makeDir('home')
      for (const dir of has) mkdirSync(join(home, dir), { recursive: true })
      const targets = resolveTargets({ isGlobal: true, cwd: makeDir('project'), home })
      assert.deepEqual(targets.map((target) => target.dir), expect.map((dir) => join(home, dir)))
    })
  }

  test('--agent all targets every agent folder regardless of what is installed', () => {
    const home = makeDir('home')
    const dirs = resolveTargets({ agents: ['all'], isGlobal: true, cwd: makeDir('project'), home }).map((target) => target.dir)
    assert.deepEqual(dirs, ['.claude/skills', '.agents/skills', '.gemini/config/skills'].map((dir) => join(home, dir)))
  })
})

describe('uninstall', () => {
  test('removes only the skills it installed', () => {
    const cwd = makeDir('project')
    run(['--agent', 'claude'], { cwd })
    writeTree(cwd, { '.claude/skills/my-own-skill/SKILL.md': 'mine' })

    const { code } = run(['uninstall', '--agent', 'claude'], { cwd })

    assert.equal(code, 0)
    assert.deepEqual(listDir(join(cwd, '.claude/skills')), ['my-own-skill'])
  })

  test('leaves a same-named skill it did not install', () => {
    const cwd = makeDir('project')
    writeTree(cwd, { '.claude/skills/react-review/SKILL.md': 'mine' })
    run(['uninstall', '--agent', 'claude'], { cwd })
    assert.equal(readFileSync(join(cwd, '.claude/skills/react-review/SKILL.md'), 'utf8'), 'mine')
  })

  test('succeeds when nothing is installed', () => {
    const { code, stderr } = run(['uninstall'])
    assert.equal(code, 0)
    assert.equal(stderr, '')
  })

  test('--dry-run removes nothing', () => {
    const cwd = makeDir('project')
    run(['--agent', 'claude'], { cwd })
    const { stdout } = run(['uninstall', '--agent', 'claude', '--dry-run'], { cwd })
    assert.deepEqual(listDir(join(cwd, '.claude/skills')), ALL_SKILLS)
    assert.match(stdout, /removed\s+react-review/)
    assert.match(stdout, /Dry run: nothing was removed/)
  })
})

describe('list', () => {
  test('groups skills by how they are invoked and shows what each folder has', () => {
    const cwd = makeDir('project')
    run(['--agent', 'claude', '--skill', 'react-review'], { cwd })

    const { code, stdout } = run(['list'], { cwd })

    assert.equal(code, 0)
    const [modelInvoked, userInvoked] = stdout.split('User-invoked')
    assert.match(modelInvoked, /react-components/)
    assert.doesNotMatch(modelInvoked, /react-review/)
    assert.match(userInvoked, /react-review/)
    assert.match(stdout, /\.claude[\\/]skills: react-review\n/)
    assert.match(stdout, /\.agents[\\/]skills: none installed/)
  })
})

describe('arguments', () => {
  test('--help prints usage for every command and agent', () => {
    const { code, stdout } = run(['--help'])
    assert.equal(code, 0)
    for (const word of ['install', 'uninstall', 'list', 'claude', 'codex', 'gemini', 'antigravity', '--global', '--force']) {
      assert.ok(stdout.includes(word), `help is missing "${word}"`)
    }
  })

  test('--version prints the package version', () => {
    const { code, stdout } = run(['-v'])
    assert.equal(code, 0)
    assert.equal(stdout, VERSION)
  })

  const mistakes = [
    { args: ['--agent', 'notepad'], message: /unknown agent "notepad"/ },
    { args: ['--skill', 'nope'], message: /unknown skill "nope"/ },
    { args: ['upgrade'], message: /unknown command "upgrade"/ },
    { args: ['install', 'list'], message: /unknown command "install list"/ },
    { args: ['--frobnicate'], message: /Unknown option '--frobnicate'[\s\S]*--help/ },
    { args: ['--agent'], message: /argument missing/ },
  ]
  for (const { args, message } of mistakes) {
    test(`rejects "${args.join(' ')}" with exit code 1 and changes nothing`, () => {
      const { code, cwd, stdout, stderr } = run(args)
      assert.equal(code, 1)
      assert.match(stderr, new RegExp(`^${PACKAGE_NAME}: `))
      assert.match(stderr, message)
      assert.equal(stdout, '')
      assert.deepEqual(listDir(cwd), [])
    })
  }
})

describe('reading skills', () => {
  test('reads descriptions and invocation mode from LF, CRLF and quoted frontmatter, and skips folders without SKILL.md', () => {
    const source = makeDir('skills')
    writeTree(source, {
      'plain/SKILL.md': '---\nname: plain\ndescription: Plain one. Use when testing.\n---\nBody',
      'windows/SKILL.md': '---\r\nname: windows\r\ndescription: Written on Windows.\r\ndisable-model-invocation: true\r\n---\r\nBody',
      'quoted/SKILL.md': "---\nname: quoted\ndescription: 'Quoted: with a colon.'\n---\n",
      'notes/README.md': 'not a skill',
    })

    assert.deepEqual(readSkills(source), [
      { name: 'plain', description: 'Plain one. Use when testing.', userInvoked: false },
      { name: 'quoted', description: 'Quoted: with a colon.', userInvoked: false },
      { name: 'windows', description: 'Written on Windows.', userInvoked: true },
    ])
  })

  test('reads every shipped skill with a description', () => {
    const skills = readSkills()
    assert.deepEqual(skills.map((skill) => skill.name), ALL_SKILLS)
    for (const skill of skills) assert.ok(skill.description.length > 20, `${skill.name} has no usable description`)
    assert.deepEqual(skills.filter((skill) => skill.userInvoked).map((skill) => skill.name), ['react-review', 'setup-react-project'])
  })
})
