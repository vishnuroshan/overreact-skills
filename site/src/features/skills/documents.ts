import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { type SkillDocument, SKILLS } from './skills'

/**
 * Reads every skill's SKILL.md from the repo's skills folder. Runs at build time (and in tests),
 * never in the browser: the page ships the text it read, not this code.
 */
export function readSkillDocuments(skillsDir: string): SkillDocument[] {
  return SKILLS.map((skill) => ({
    ...skill,
    source: readFileSync(join(skillsDir, skill.name, 'SKILL.md'), 'utf8'),
  }))
}
