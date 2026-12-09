import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

/** The repository root, one level above site/. */
const REPO_ROOT = join(import.meta.dirname, '../..')

/** The repo files the site is built from. */
export const SOURCES = {
  skillsDir: join(REPO_ROOT, 'skills'),
  guidelinesPath: join(REPO_ROOT, 'GUIDELINES.md'),
}

export function readRepoFile(path: string): string {
  return readFileSync(join(REPO_ROOT, path), 'utf8')
}

/** The skills the repo ships, found by listing skills/ instead of trusting the site's own list. */
export function listRepoSkills(): { name: string; invocation: 'model' | 'user' }[] {
  return readdirSync(SOURCES.skillsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => {
      const skill = readRepoFile(`skills/${entry.name}/SKILL.md`)
      const isUserInvoked = /^disable-model-invocation:\s*true\s*$/m.test(skill)
      return { name: entry.name, invocation: isUserInvoked ? ('user' as const) : ('model' as const) }
    })
}
