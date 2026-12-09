import { screen, within } from '@testing-library/react'

import { renderWithProviders } from '../../../test/render'
import { listRepoSkills, readRepoFile, SOURCES } from '../../../test/repo'
import en from '../../locales/en.json'
import { readSkillDocuments } from './documents'
import { SkillList } from './SkillList'
import { SKILLS } from './skills'

function renderSkillList() {
  return renderWithProviders(<SkillList id="skills" skills={readSkillDocuments(SOURCES.skillsDir)} />)
}

/** The skill names listed under a group's heading. */
function skillsUnder(heading: string): (string | null)[] {
  const group = screen.getByRole('heading', { name: heading }).parentElement
  if (!group) throw new Error(`The heading "${heading}" has no group around it`)
  return within(group)
    .getAllByRole('term')
    .map((term) => term.textContent)
}

describe('skills', () => {
  test('are exactly the skills the repo ships, with the same invocation', () => {
    const byName = (first: { name: string }, second: { name: string }) =>
      first.name.localeCompare(second.name)

    expect([...SKILLS].sort(byName)).toEqual(listRepoSkills().sort(byName))
  })

  test('each have a summary, and no summary is left over for a skill that is gone', () => {
    expect(Object.keys(en.skills.summaries).sort()).toEqual(SKILLS.map((skill) => skill.name).sort())
  })

  test('are read with the full text of their SKILL.md', () => {
    const review = readSkillDocuments(SOURCES.skillsDir).find((skill) => skill.name === 'react-review')

    expect(review).toEqual({
      name: 'react-review',
      invocation: 'user',
      source: readRepoFile('skills/react-review/SKILL.md'),
    })
  })
})

describe('SkillList', () => {
  test('lists the skills the agent loads on its own', () => {
    renderSkillList()

    expect(skillsUnder('Loads when the work calls for it')).toEqual([
      'react-components',
      'typescript-modeling',
      'nextjs-boundaries',
      'frontend-data',
      'accessible-ui',
      'frontend-testing',
    ])
  })

  test('lists the skills a person runs by name', () => {
    renderSkillList()

    expect(skillsUnder('Runs when you ask')).toEqual(['react-review', 'setup-react-project'])
  })

  test('links each skill to its folder and says what it covers', () => {
    renderSkillList()

    expect(screen.getByRole('link', { name: 'react-review' })).toHaveAttribute(
      'href',
      'https://github.com/vishnuroshan/overreact-skills/tree/main/skills/react-review',
    )
    expect(screen.getByText(/Reviews a diff against your project's standards/)).toBeInTheDocument()
  })

  test('holds the full text of every skill, word for word, ready to copy', () => {
    renderSkillList()

    for (const skill of SKILLS) {
      const text = screen.getByRole('region', { name: `Full text of the ${skill.name} skill` })

      expect(text.textContent).toBe(readRepoFile(`skills/${skill.name}/SKILL.md`))
      expect(text).toHaveAttribute('tabindex', '0')
    }
  })

  test('gives each skill its own disclosure and copy button, named after the skill', () => {
    renderSkillList()

    const summaries = [...document.querySelectorAll('details > summary')].map(
      (summary) => summary.textContent,
    )
    expect(summaries).toContain('Read the full skill: frontend-data')
    expect(new Set(summaries).size).toBe(8)
    // The buttons stay hidden until the copy script runs, and a hidden element has no computed name.
    const copyLabels = screen
      .getAllByRole('button', { hidden: true })
      .map((button) => button.getAttribute('aria-label'))
    expect(copyLabels).toContain('Copy the frontend-data skill')
    expect(new Set(copyLabels).size).toBe(8)
  })
})
