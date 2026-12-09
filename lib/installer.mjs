// Installs the Overreact skills into the skill folders that coding agents read.
// No dependencies, so it runs the same under npx, pnpm dlx, yarn dlx and bunx.
import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, rmSync, unlinkSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const packageJson = JSON.parse(readFileSync(join(packageRoot, 'package.json'), 'utf8'))

export const PACKAGE_NAME = packageJson.name
export const VERSION = packageJson.version
export const SKILLS_SOURCE = join(packageRoot, 'skills')
export const MARKER = '.installed-by-overreact-skills'

// Where each agent reads skills. Codex, Gemini CLI and Antigravity all read .agents/skills in a project.
export const AGENTS = {
  claude: { label: 'Claude Code', project: '.claude/skills', global: '.claude/skills' },
  codex: { label: 'Codex', project: '.agents/skills', global: '.agents/skills' },
  gemini: { label: 'Gemini CLI', project: '.agents/skills', global: '.agents/skills' },
  antigravity: { label: 'Antigravity', project: '.agents/skills', global: '.gemini/config/skills' },
}

const HELP = `${PACKAGE_NAME} ${VERSION}: React and TypeScript skills for coding agents

Usage
  npx ${PACKAGE_NAME} [install] [options]   Install or update the skills
  npx ${PACKAGE_NAME} uninstall [options]   Remove skills this tool installed
  npx ${PACKAGE_NAME} list [options]        Show the skills and where they are installed

Options
  -a, --agent <name>   ${Object.keys(AGENTS).join(', ')} or all. Repeat or comma-separate.
                       Default: Claude Code plus .agents/skills (read by Codex, Gemini CLI and
                       Antigravity), and globally also any agent found in your home folder.
  -g, --global         Install for every project on this machine instead of the current one
  -s, --skill <name>   Only these skills. Repeat or comma-separate.
      --force          Replace a same-named skill that this tool did not install
      --dry-run        Show what would change without changing anything
  -h, --help           Show this help
  -v, --version        Show the version

Works the same with pnpm dlx, yarn dlx and bunx.
Using Claude Code? The plugin updates itself: see the README.`

/** A mistake in how the command was called. `main` reports it and exits with status 1. */
export class UsageError extends Error {
  constructor(message) {
    super(message)
    this.name = 'UsageError'
  }
}

function splitList(values = []) {
  return values.flatMap((value) => value.split(',')).map((value) => value.trim().toLowerCase()).filter(Boolean)
}

/** Reads each skill's name, description and invocation mode from its SKILL.md frontmatter. */
export function readSkills(source = SKILLS_SOURCE) {
  return readdirSync(source, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(source, entry.name, 'SKILL.md')))
    .map((entry) => {
      const text = readFileSync(join(source, entry.name, 'SKILL.md'), 'utf8')
      const frontmatter = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? ''
      const description = frontmatter.match(/^description:[ \t]*(.+?)\s*$/m)?.[1]?.replace(/^["']|["']$/g, '') ?? ''
      const userInvoked = /^disable-model-invocation:[ \t]*true\s*$/m.test(frontmatter)
      return { name: entry.name, description, userInvoked }
    })
    .sort((a, b) => a.name.localeCompare(b.name))
}

function detectGlobalAgents(home) {
  const found = ['claude']
  if (existsSync(join(home, '.codex')) || existsSync(join(home, '.agents'))) found.push('codex')
  if (existsSync(join(home, '.gemini'))) found.push('gemini')
  if (existsSync(join(home, '.gemini/config')) || existsSync(join(home, '.gemini/antigravity'))) found.push('antigravity')
  return found
}

/** Resolves agent names into unique skill folders, each listing the agents that read it. */
export function resolveTargets({ agents = [], isGlobal = false, cwd, home }) {
  const base = isGlobal ? home : cwd
  const defaults = isGlobal ? detectGlobalAgents(home) : Object.keys(AGENTS)
  const chosen = agents.length === 0 ? defaults : agents
  const expanded = chosen.includes('all') ? Object.keys(AGENTS) : chosen
  const targets = new Map()
  for (const agent of expanded) {
    const config = AGENTS[agent]
    if (!config) throw new UsageError(`unknown agent "${agent}". Use one of: ${Object.keys(AGENTS).join(', ')}, all`)
    const dir = join(base, isGlobal ? config.global : config.project)
    const target = targets.get(dir) ?? { dir, labels: [] }
    if (!target.labels.includes(config.label)) target.labels.push(config.label)
    targets.set(dir, target)
  }
  return [...targets.values()]
}

function pickSkills(all, requested) {
  if (requested.length === 0) return all
  const unknown = requested.find((name) => !all.some((skill) => skill.name === name))
  if (unknown) throw new UsageError(`unknown skill "${unknown}". Run "npx ${PACKAGE_NAME} list" to see them.`)
  return all.filter((skill) => requested.includes(skill.name))
}

// Copies with plain reads and writes. fs.cpSync copies natively, which can't read inside
// the zip archives Yarn's Plug'n'Play serves packages from under `yarn dlx`.
function copyDir(source, destination) {
  mkdirSync(destination, { recursive: true })
  for (const entry of readdirSync(source, { withFileTypes: true })) {
    const from = join(source, entry.name)
    const to = join(destination, entry.name)
    if (entry.isDirectory()) copyDir(from, to)
    else writeFileSync(to, readFileSync(from))
  }
}

// A link is unlinked, never followed, so the folder it points to is left alone. Unlinked by
// hand because rmSync in some Node versions (24.3 on macOS) quietly skips a dangling link.
// Windows junctions count as links here too.
function removeEntry(path) {
  if (lstatSync(path).isSymbolicLink()) unlinkSync(path)
  else rmSync(path, { recursive: true, force: true })
}

const entryExists = (path) => lstatSync(path, { throwIfNoEntry: false }) !== undefined
const isOurs = (skillDir) => existsSync(join(skillDir, MARKER))

/**
 * Copies skills into each target. A same-named skill this tool didn't install is skipped
 * unless `force` is set. Returns one result per target and skill.
 */
export function install(skills, targets, { force = false, dryRun = false, source = SKILLS_SOURCE } = {}) {
  const results = []
  for (const target of targets) {
    for (const skill of skills) {
      const destination = join(target.dir, skill.name)
      const exists = entryExists(destination)
      if (exists && !isOurs(destination) && !force) {
        results.push({ target, skill, status: 'skipped' })
        continue
      }
      if (!dryRun) {
        if (exists) removeEntry(destination)
        copyDir(join(source, skill.name), destination)
        writeFileSync(join(destination, MARKER), `${PACKAGE_NAME}@${VERSION}\n`)
      }
      results.push({ target, skill, status: exists ? 'updated' : 'added' })
    }
  }
  return results
}

/** Removes the skills this tool installed. Skills it didn't install are left alone. */
export function uninstall(skills, targets, { dryRun = false } = {}) {
  const results = []
  for (const target of targets) {
    for (const skill of skills) {
      const destination = join(target.dir, skill.name)
      if (!isOurs(destination)) continue
      if (!dryRun) removeEntry(destination)
      results.push({ target, skill, status: 'removed' })
    }
  }
  return results
}

/** Lists the skills from `skills` that this tool installed in a target folder. */
export function installedIn(skills, target) {
  return skills.filter((skill) => isOurs(join(target.dir, skill.name))).map((skill) => skill.name)
}

function display(dir, { cwd, home }) {
  const fromCwd = relative(cwd, dir)
  if (fromCwd && !fromCwd.startsWith('..')) return fromCwd
  return dir.startsWith(home) ? `~${dir.slice(home.length)}` : dir
}

function printResults(results, io) {
  for (const [target, rows] of groupByTarget(results)) {
    io.log(`\n${display(target.dir, io)}  (${target.labels.join(', ')})`)
    for (const { skill, status } of rows) {
      const note = status === 'skipped' ? ': a skill with this name already exists (use --force to replace it)' : ''
      io.log(`  ${status.padEnd(8)} ${skill.name}${note}`)
    }
  }
}

// Map.groupBy would do this, but it needs Node 21 and the installer supports Node 20.
function groupByTarget(results) {
  const groups = new Map()
  for (const result of results) groups.set(result.target, [...(groups.get(result.target) ?? []), result])
  return groups
}

function printList(skills, targets, io) {
  for (const userInvoked of [false, true]) {
    io.log(userInvoked ? '\nUser-invoked (run by name)' : 'Model-invoked (the agent loads them when relevant)')
    for (const skill of skills.filter((candidate) => candidate.userInvoked === userInvoked)) {
      io.log(`  ${skill.name.padEnd(22)} ${skill.description.split(/(?<=\.)\s/)[0]}`)
    }
  }
  for (const target of targets) {
    const installed = installedIn(skills, target)
    io.log(`\n${display(target.dir, io)}: ${installed.length > 0 ? installed.join(', ') : 'none installed'}`)
  }
}

function parse(argv) {
  try {
    return parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        agent: { type: 'string', short: 'a', multiple: true },
        global: { type: 'boolean', short: 'g' },
        skill: { type: 'string', short: 's', multiple: true },
        force: { type: 'boolean' },
        'dry-run': { type: 'boolean' },
        help: { type: 'boolean', short: 'h' },
        version: { type: 'boolean', short: 'v' },
      },
    })
  } catch (error) {
    // parseArgs throws a TypeError for unknown options and missing values.
    throw new UsageError(`${error instanceof Error ? error.message : String(error)}\nRun "npx ${PACKAGE_NAME} --help" for usage.`)
  }
}

function run(argv, io) {
  const { values, positionals } = parse(argv)
  if (values.help) {
    io.log(HELP)
    return 0
  }
  if (values.version) {
    io.log(VERSION)
    return 0
  }

  const command = positionals[0] ?? 'install'
  if (!['install', 'uninstall', 'list'].includes(command) || positionals.length > 1) {
    throw new UsageError(`unknown command "${positionals.join(' ')}". Run "npx ${PACKAGE_NAME} --help" for usage.`)
  }

  const skills = pickSkills(readSkills(io.source), splitList(values.skill))
  const targets = resolveTargets({ agents: splitList(values.agent), isGlobal: values.global === true, cwd: io.cwd, home: io.home })
  const dryRun = values['dry-run'] === true

  if (command === 'list') {
    printList(skills, targets, io)
    return 0
  }
  if (command === 'uninstall') {
    printResults(uninstall(skills, targets, { dryRun }), io)
    io.log(dryRun ? '\nDry run: nothing was removed.' : '\nDone.')
    return 0
  }

  const results = install(skills, targets, { force: values.force === true, dryRun, source: io.source })
  printResults(results, io)
  const skipped = results.filter((result) => result.status === 'skipped').length
  if (dryRun) io.log('\nDry run: nothing was changed.')
  else io.log(`\nInstalled ${PACKAGE_NAME} ${VERSION}.${skipped > 0 ? ` Skipped ${skipped} existing skill(s).` : ''} Start a new agent session to load them.`)
  return 0
}

/**
 * Runs the CLI and returns its exit code. `io` replaces the process's working folder, home
 * folder, skills source and output streams, so tests can run it without spawning a process.
 */
export function main(argv, io = {}) {
  const context = {
    cwd: io.cwd ?? process.cwd(),
    home: io.home ?? homedir(),
    source: io.source ?? SKILLS_SOURCE,
    log: io.log ?? console.log,
    error: io.error ?? console.error,
  }
  try {
    return run(argv, context)
  } catch (error) {
    if (!(error instanceof UsageError)) throw error
    context.error(`${PACKAGE_NAME}: ${error.message}`)
    return 1
  }
}
