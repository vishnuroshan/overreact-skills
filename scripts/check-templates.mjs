// Checks the setup-react-project templates against the latest releases of ESLint, its
// plugins, TypeScript and Next.js, so an upstream rename or removal is caught here before
// users hit it. Lints one clean file (no problems allowed) and one that breaks every rule the
// templates promise (each rule must fire), and type-checks the Next.js React Compiler option.
// Needs network access. Usage: node scripts/check-templates.mjs
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const ASSETS = join(ROOT, 'skills/setup-react-project/assets')

const SETUPS = [
  {
    name: 'Vite',
    template: 'eslint.config.vite.js',
    configFile: 'eslint.config.js',
    sourceDir: 'src',
    packages: ['eslint', '@eslint/js', 'typescript-eslint', 'eslint-plugin-react-hooks', 'eslint-plugin-react-refresh', 'eslint-plugin-simple-import-sort', 'globals', 'typescript', 'react', '@types/react'],
  },
  {
    name: 'Next.js',
    template: 'eslint.config.next.mjs',
    configFile: 'eslint.config.mjs',
    sourceDir: 'app',
    packages: ['eslint', 'eslint-config-next', 'eslint-plugin-simple-import-sort', 'typescript', 'next', 'react', 'react-dom', '@types/react'],
    checkNextConfig: true,
  },
]

// Every rule the templates and skills promise, each broken once in BAD_FILE.
const EXPECTED_RULES = [
  'react-hooks/rules-of-hooks',
  '@typescript-eslint/no-floating-promises',
  '@typescript-eslint/no-explicit-any',
  '@typescript-eslint/consistent-type-imports',
  'no-nested-ternary',
  'no-eval',
  'no-implied-eval',
  'no-new-func',
  'simple-import-sort/imports',
]

const GOOD_FILE = `import { useState } from 'react'

export function Counter() {
  const [count, setCount] = useState(0)
  return (
    <button type="button" onClick={() => setCount((previous) => previous + 1)}>
      {count}
    </button>
  )
}
`

const BAD_FILE = `import { helper } from './helper'
import { ReactNode, useState } from 'react'

async function save(): Promise<void> {}

export function Bad({ flag, other, children }: { flag: boolean; other: boolean; children: ReactNode }) {
  if (flag) {
    const [value] = useState(0)
    console.log(value)
  }
  save()
  setTimeout('save()', 10)
  const make = new Function('return 1')
  const data: any = eval('1')
  const label = flag ? 'a' : other ? 'b' : 'c'
  return <p>{label}{data}{children}{helper}{String(make)}</p>
}
`

const NEXT_CONFIG = `import type { NextConfig } from 'next'

const config: NextConfig = { reactCompiler: true }

export default config
`

// Runs a command through npm's own resolution (npx), so this works on every OS.
function run(command, args, cwd) {
  const result = spawnSync(command, args, { cwd, encoding: 'utf8', shell: process.platform === 'win32' })
  return { status: result.status, stdout: result.stdout ?? '', stderr: result.stderr ?? '' }
}

function checkSetup(setup, failures) {
  const dir = mkdtempSync(join(tmpdir(), `overreact-templates-${setup.name.replace(/\W/g, '')}-`))
  const fail = (message) => failures.push(`${setup.name}: ${message}`)
  try {
    writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: 'template-check', private: true, type: 'module' }))
    const install = run('npm', ['install', '--no-audit', '--no-fund', '--loglevel=error', ...setup.packages], dir)
    if (install.status !== 0) {
      fail(`npm could not install the latest ${setup.packages.join(', ')}:\n${install.stderr.trim()}`)
      return
    }

    const versions = Object.fromEntries(
      setup.packages.map((name) => [name, JSON.parse(readFileSync(join(dir, 'node_modules', name, 'package.json'), 'utf8')).version]),
    )
    console.log(`${setup.name}: ${Object.entries(versions).map(([name, version]) => `${name}@${version}`).join(', ')}`)

    const { compilerOptions } = JSON.parse(readFileSync(join(ASSETS, 'tsconfig.compilerOptions.json'), 'utf8'))
    writeFileSync(
      join(dir, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: { ...compilerOptions, target: 'ES2022', module: 'ESNext', moduleResolution: 'bundler', jsx: 'react-jsx', noEmit: true, skipLibCheck: true },
        include: [setup.sourceDir, ...(setup.checkNextConfig ? ['next.config.ts'] : [])],
      }),
    )
    writeFileSync(join(dir, setup.configFile), readFileSync(join(ASSETS, setup.template)))
    mkdirSync(join(dir, setup.sourceDir))
    writeFileSync(join(dir, setup.sourceDir, 'Good.tsx'), GOOD_FILE)
    writeFileSync(join(dir, setup.sourceDir, 'Bad.tsx'), BAD_FILE)
    writeFileSync(join(dir, setup.sourceDir, 'helper.ts'), 'export const helper = 1\n')

    const lint = run('npx', ['--no-install', 'eslint', '--format', 'json', setup.sourceDir], dir)
    let results
    try {
      results = JSON.parse(lint.stdout)
    } catch {
      // ESLint prints JSON for lint findings; anything else means the config itself failed to load.
      fail(`ESLint could not run the template:\n${(lint.stderr || lint.stdout).trim().split('\n').slice(0, 8).join('\n')}`)
      return
    }
    const messages = (file) => results.find((result) => result.filePath.endsWith(file))?.messages ?? []

    for (const message of messages('Good.tsx')) fail(`clean code got "${message.ruleId}": ${message.message}`)
    const fired = new Set(messages('Bad.tsx').map((message) => message.ruleId))
    for (const rule of EXPECTED_RULES) if (!fired.has(rule)) fail(`"${rule}" did not fire on code that breaks it`)

    if (setup.checkNextConfig) {
      writeFileSync(join(dir, 'next.config.ts'), NEXT_CONFIG)
      const typecheck = run('npx', ['--no-install', 'tsc', '--noEmit', '-p', '.'], dir)
      const configErrors = typecheck.stdout.split('\n').filter((line) => line.startsWith('next.config.ts'))
      if (configErrors.length > 0) fail(`next.config.ts with \`reactCompiler: true\` doesn't type-check:\n${configErrors.join('\n')}`)
    }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

const failures = []
for (const setup of SETUPS) checkSetup(setup, failures)

if (failures.length > 0) {
  console.error(`\n${failures.join('\n\n')}\n\n${failures.length} problem(s) with the setup templates.`)
  process.exitCode = 1
} else {
  console.log('\nBoth templates work with the latest releases.')
}
