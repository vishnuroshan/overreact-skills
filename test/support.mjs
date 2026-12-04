// Shared test helpers. Not a test file itself: the test script only runs *.test.mjs.
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { after } from 'node:test'
import { fileURLToPath } from 'node:url'

export const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

/**
 * One temporary root per test file, removed when the file finishes. Each call returns a
 * fresh folder inside it, so tests never share state and cleanup is a single delete.
 */
export function tempDirs() {
  const root = mkdtempSync(join(tmpdir(), 'overreact-test-'))
  after(() => rmSync(root, { recursive: true, force: true }))
  return (name = 'dir') => mkdtempSync(join(root, `${name}-`))
}

/** Writes `{ 'relative/path': content }` under `dir`, creating folders as needed. */
export function writeTree(dir, files) {
  for (const [path, content] of Object.entries(files)) {
    const file = join(dir, path)
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, content)
  }
}

/** Maps every file under `dir` (posix-style relative path) to its SHA-256, skipping `ignore`. */
export function hashTree(dir, { ignore = [] } = {}) {
  const hashes = {}
  const walk = (current) => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const path = join(current, entry.name)
      if (ignore.includes(entry.name)) continue
      if (entry.isDirectory()) walk(path)
      else hashes[relative(dir, path).split(sep).join('/')] = createHash('sha256').update(readFileSync(path)).digest('hex')
    }
  }
  walk(dir)
  return hashes
}

/** Collects what a CLI run prints, for passing as `main`'s io. */
export function captureOutput() {
  const out = []
  const err = []
  return {
    io: { log: (line) => out.push(line), error: (line) => err.push(line) },
    stdout: () => out.join('\n'),
    stderr: () => err.join('\n'),
  }
}
