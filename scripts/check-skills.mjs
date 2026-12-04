// Checks the repo invariants in CONTRIBUTING.md. Run with `npm run check`.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parse, parseDocument } from 'yaml'

export const LIMITS = {
  // Lines in one SKILL.md. Longer skills move detail into linked reference files.
  skillLines: 120,
  // Characters across all model-invoked descriptions, which every agent session loads.
  modelDescriptionBudget: 2400,
  // Characters in a user-invoked description, which is a one-line label for people.
  userDescription: 200,
}

// Skills from other repos that ours may call when they are installed.
export const EXTERNAL_SKILLS = ['codebase-design', 'tdd']

// The review skill must load every reference skill, or it silently stops checking that area.
const REVIEW_SKILL = 'react-review'

const stripCode = (text) => text.replace(/```[\s\S]*?```/g, '')
const toPosix = (path) => path.split(sep).join('/')

function* markdownFiles(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules' && !entry.name.startsWith('.')) yield* markdownFiles(path)
    } else if (entry.name.endsWith('.md')) {
      yield path
    }
  }
}

function* filesIn(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) yield* filesIn(path)
    else yield path
  }
}

// Relative link targets in a markdown file's prose, resolved to absolute paths.
function linkTargets(file, text) {
  const targets = []
  for (const [, target] of stripCode(text).matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)) {
    if (!/^[a-z]+:/i.test(target)) targets.push({ raw: target, path: resolve(dirname(file), target) })
  }
  return targets
}

// Skill names a skill tells the agent to load: quoted names on a line that mentions the
// Skill tool, or quoted names opening a bullet (the list form react-review uses).
function skillReferences(text) {
  const names = new Set()
  for (const line of stripCode(text).split('\n')) {
    const quoted = [...line.matchAll(/"([a-z][a-z0-9]*(?:-[a-z0-9]+)*)"/g)].map((match) => match[1])
    if (line.includes('Skill tool')) quoted.forEach((name) => names.add(name))
    else if (/^\s*[-*] "/.test(line) && quoted[0]) names.add(quoted[0])
  }
  return names
}

/** Checks a repo against the invariants and returns one message per problem. */
export function checkRepo(root, { limits = LIMITS } = {}) {
  const failures = []
  const fail = (message) => failures.push(message)

  function readJson(file) {
    try {
      return JSON.parse(readFileSync(join(root, file), 'utf8'))
    } catch (error) {
      fail(`${file}: ${error instanceof Error ? error.message.split('\n')[0] : String(error)}`)
      return {}
    }
  }

  const pkg = readJson('package.json')
  const plugin = readJson('.claude-plugin/plugin.json')
  const marketplace = readJson('.claude-plugin/marketplace.json')
  const gemini = readJson('gemini-extension.json')
  const readme = existsSync(join(root, 'README.md')) ? readFileSync(join(root, 'README.md'), 'utf8') : ''

  // Manifests agree with each other.
  for (const [file, manifestVersion] of [['.claude-plugin/plugin.json', plugin.version], ['gemini-extension.json', gemini.version]]) {
    if (manifestVersion !== pkg.version) fail(`version mismatch: ${file} has ${manifestVersion}, package.json has ${pkg.version}`)
  }
  if (gemini.name !== pkg.name) fail(`gemini-extension.json: name "${gemini.name}" does not match package.json "${pkg.name}"`)
  if (!(marketplace.plugins ?? []).some((entry) => entry.name === plugin.name && entry.source === './')) {
    fail(`.claude-plugin/marketplace.json: no plugin entry named "${plugin.name}" with source "./"`)
  }

  // Every skill is shipped and documented.
  const skillsDir = join(root, 'skills')
  const skillNames = readdirSync(skillsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()
  const listed = new Set((plugin.skills ?? []).map((path) => path.replace(/^\.\/skills\//, '').replace(/\/$/, '')))
  for (const name of skillNames) {
    if (!listed.has(name)) fail(`plugin.json: skills array is missing ./skills/${name}`)
    if (!readme.includes(`(skills/${name}/SKILL.md)`)) fail(`README.md: no link to skills/${name}/SKILL.md`)
  }
  for (const name of listed) {
    if (!skillNames.includes(name)) fail(`plugin.json: lists ./skills/${name}, which does not exist`)
  }

  // Each skill's frontmatter, size and Codex metadata. A skill whose SKILL.md can't be read
  // is still recorded (as broken), so one mistake doesn't cascade into others.
  const skills = new Map()
  for (const name of skillNames) {
    const where = `skills/${name}`
    const skillPath = join(skillsDir, name, 'SKILL.md')
    skills.set(name, { broken: true })
    if (!existsSync(skillPath)) {
      fail(`${where}: no SKILL.md`)
      continue
    }
    const text = readFileSync(skillPath, 'utf8')
    const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)
    if (!match) {
      fail(`${where}/SKILL.md: no frontmatter block`)
      continue
    }
    const doc = parseDocument(match[1], { strict: true, uniqueKeys: true })
    if (doc.errors.length > 0) {
      fail(`${where}/SKILL.md: ${doc.errors[0].message.split('\n')[0]}`)
      continue
    }
    const data = doc.toJS() ?? {}
    const userInvoked = data['disable-model-invocation'] === true
    const description = typeof data.description === 'string' ? data.description.trim() : ''
    skills.set(name, { userInvoked, description })

    if (data.name !== name) fail(`${where}/SKILL.md: name "${data.name}" does not match folder "${name}"`)
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name) || name.length > 64) fail(`${where}: name must be lowercase-hyphenated, at most 64 characters`)
    if (description === '') fail(`${where}/SKILL.md: missing description`)
    if (description.length > 1024) fail(`${where}/SKILL.md: description is over 1024 characters`)
    if (/[<>]/.test(description)) fail(`${where}/SKILL.md: description contains angle brackets`)
    if (userInvoked && description.length > limits.userDescription) {
      fail(`${where}/SKILL.md: user-invoked description is over ${limits.userDescription} characters`)
    }
    if (!userInvoked && description && !description.includes('Use when')) {
      fail(`${where}/SKILL.md: model-invoked description should say "Use when" so agents know when to load it`)
    }
    const lines = text.split('\n').length
    if (lines > limits.skillLines) fail(`${where}/SKILL.md: ${lines} lines, over the ${limits.skillLines}-line limit`)

    const yamlPath = join(skillsDir, name, 'agents/openai.yaml')
    if (!existsSync(yamlPath)) {
      fail(`${where}: no agents/openai.yaml`)
    } else {
      const openai = parse(readFileSync(yamlPath, 'utf8')) ?? {}
      const implicitOff = openai.policy?.allow_implicit_invocation === false
      if (userInvoked !== implicitOff) fail(`${where}: disable-model-invocation and agents/openai.yaml policy disagree`)
      if (!openai.interface?.display_name || !openai.interface?.short_description) fail(`${where}/agents/openai.yaml: missing interface fields`)
    }
  }

  const modelDescriptionChars = [...skills.values()]
    .filter((skill) => !skill.broken && !skill.userInvoked)
    .reduce((sum, skill) => sum + skill.description.length, 0)
  if (modelDescriptionChars > limits.modelDescriptionBudget) {
    fail(`model-invoked descriptions total ${modelDescriptionChars} characters, over the ${limits.modelDescriptionBudget} budget every session loads`)
  }

  // Prose rules and links in every markdown file.
  for (const file of markdownFiles(root)) {
    const text = readFileSync(file, 'utf8')
    const relativePath = toPosix(relative(root, file))
    if (text.includes('\u2014')) fail(`${relativePath}: contains an em-dash`)
    for (const { raw, path } of linkTargets(file, text)) {
      if (!existsSync(path)) fail(`${relativePath}: broken link to ${raw}`)
      if (relativePath.startsWith('skills/')) {
        const owner = relativePath.split('/')[1]
        const linkedSkill = path.startsWith(skillsDir + sep) ? relative(skillsDir, path).split(sep)[0] : owner
        if (linkedSkill !== owner) fail(`${relativePath}: links into skills/${linkedSkill}; call the Skill tool instead`)
      }
    }
  }

  for (const name of skills.keys()) {
    const skillDir = join(skillsDir, name)
    if (!existsSync(join(skillDir, 'SKILL.md'))) continue

    // Every file in a skill is reachable from SKILL.md, or no agent will ever load it.
    const reached = new Set()
    const queue = [join(skillDir, 'SKILL.md')]
    while (queue.length > 0) {
      const file = queue.pop()
      if (reached.has(file) || !existsSync(file)) continue
      reached.add(file)
      if (file.endsWith('.md')) queue.push(...linkTargets(file, readFileSync(file, 'utf8')).map((target) => target.path))
    }
    for (const file of filesIn(skillDir)) {
      const local = toPosix(relative(skillDir, file))
      if (local !== 'agents/openai.yaml' && !reached.has(file)) fail(`skills/${name}/${local}: not linked from SKILL.md, so agents never load it`)
    }

    // Skill references point at skills an agent can actually load.
    const references = new Set()
    for (const file of reached) {
      if (file.endsWith('.md')) for (const reference of skillReferences(readFileSync(file, 'utf8'))) references.add(reference)
    }
    for (const reference of references) {
      const target = skills.get(reference)
      if (target?.broken) continue
      if (target?.userInvoked) fail(`skills/${name}: calls "${reference}", which is user-invoked and can't be loaded by the agent`)
      else if (!target && !EXTERNAL_SKILLS.includes(reference)) fail(`skills/${name}: calls "${reference}", which is not a skill here or a known external skill`)
    }
    if (name === REVIEW_SKILL) {
      for (const [other, skill] of skills) {
        if (!skill.broken && !skill.userInvoked && !references.has(other)) fail(`skills/${REVIEW_SKILL}: does not load "${other}", so reviews skip its rules`)
      }
    }
  }

  return failures
}

// Usage: node scripts/check-skills.mjs [repo folder, default: this repo]
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const root = resolve(process.argv[2] ?? join(dirname(fileURLToPath(import.meta.url)), '..'))
  const failures = checkRepo(root)
  if (failures.length > 0) {
    console.error(failures.join('\n'))
    console.error(`\n${failures.length} problem(s).`)
    process.exitCode = 1
  } else {
    console.log(`All ${readdirSync(join(root, 'skills')).length} skills pass.`)
  }
}
