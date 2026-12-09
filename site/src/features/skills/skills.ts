/** Who starts a skill: the agent on its own ("model"), or a person by name ("user"). */
export type Invocation = 'model' | 'user'

/** Every skill in the repo's skills/ folder, in the order the page lists them (tested). */
export const SKILLS = [
  { name: 'react-components', invocation: 'model' },
  { name: 'typescript-modeling', invocation: 'model' },
  { name: 'nextjs-boundaries', invocation: 'model' },
  { name: 'frontend-data', invocation: 'model' },
  { name: 'accessible-ui', invocation: 'model' },
  { name: 'frontend-testing', invocation: 'model' },
  { name: 'react-review', invocation: 'user' },
  { name: 'setup-react-project', invocation: 'user' },
] as const satisfies readonly { name: string; invocation: Invocation }[]

export type Skill = (typeof SKILLS)[number]

/** A skill together with the full text of its SKILL.md, as an agent would load it. */
export type SkillDocument = Skill & { source: string }
