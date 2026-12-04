// Copies package.json's version into the Claude Code and Gemini CLI manifests.
// Runs automatically during `npm version <patch|minor|major>`.
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

export const MANIFESTS = ['.claude-plugin/plugin.json', 'gemini-extension.json']

/** Sets each manifest's version to package.json's and returns that version. */
export function syncVersion(root) {
  const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
  for (const file of MANIFESTS) {
    const path = join(root, file)
    const manifest = JSON.parse(readFileSync(path, 'utf8'))
    manifest.version = version
    writeFileSync(path, `${JSON.stringify(manifest, null, 2)}\n`)
  }
  return version
}

// Usage: node scripts/sync-version.mjs [repo folder, default: this repo]
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const version = syncVersion(resolve(process.argv[2] ?? join(dirname(fileURLToPath(import.meta.url)), '..')))
  console.log(`Manifests set to ${version}`)
}
