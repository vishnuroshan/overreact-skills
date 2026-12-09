const REPOSITORY = 'https://github.com/vishnuroshan/overreact-skills'

export const LINKS = {
  repository: REPOSITORY,
  installOptions: `${REPOSITORY}#other-ways-to-install`,
  license: `${REPOSITORY}/blob/main/LICENSE`,
  contributing: `${REPOSITORY}/blob/main/CONTRIBUTING.md`,
  guidelinesSource: `${REPOSITORY}/blob/main/GUIDELINES.md`,
  newIssue: `${REPOSITORY}/issues/new`,
  npm: 'https://www.npmjs.com/package/overreact-skills',
  author: 'https://vishnuroshan.com',
  agentSkills: 'https://agentskills.io',
} as const

/** A skill's folder on GitHub: its SKILL.md plus the examples and reference files beside it. */
export function skillFolderUrl(skillName: string): string {
  return `${REPOSITORY}/tree/main/skills/${skillName}`
}
