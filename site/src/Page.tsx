import { About } from './features/about'
import { Contribute } from './features/contribute'
import { Example } from './features/example'
import { type GuidelineSection, GuidelinesTeaser } from './features/guidelines'
import { Hero } from './features/hero'
import { Install } from './features/install'
import { Platforms } from './features/platforms'
import { type SkillDocument, SkillList } from './features/skills'
import { Footer } from './shared/Footer'

const SKILLS_ID = 'skills'

interface PageProps {
  /** Every skill with the text of its SKILL.md, read from the repo when the page is built. */
  skills: readonly SkillDocument[]
  guidelineSections: readonly GuidelineSection[]
  /** Where the guidelines page lives, relative to this page. */
  guidelinesHref: string
}

/** The landing page. */
export function Page({ skills, guidelineSections, guidelinesHref }: PageProps) {
  return (
    <>
      <Hero />
      <main>
        <Install skillsHref={`#${SKILLS_ID}`} />
        <SkillList id={SKILLS_ID} skills={skills} />
        <Example />
        <GuidelinesTeaser sections={guidelineSections} guidelinesHref={guidelinesHref} />
        <Platforms />
        <About />
        <Contribute />
      </main>
      <Footer />
    </>
  )
}
