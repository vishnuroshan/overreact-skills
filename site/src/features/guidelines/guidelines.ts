import { readFileSync } from 'node:fs'

import GithubSlugger from 'github-slugger'
import type { Heading, Root } from 'mdast'
import { toString } from 'mdast-util-to-string'
import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import { unified } from 'unified'

/** A top-level section of the guidelines, with the id its heading gets on the page. */
export interface GuidelineSection {
  id: string
  title: string
}

/** The guidelines document, split for the page: Markdown to render and its sections to link to. */
export interface Guidelines {
  title: string
  /** Everything before the first section: the title and the introduction. */
  intro: string
  /** The sections themselves. */
  body: string
  sections: GuidelineSection[]
}

/** The document's own table of contents. The page builds its navigation from the headings instead. */
const CONTENTS_HEADING = 'Contents'

/** Reads the guidelines from the repo. Runs at build time (and in tests), never in the browser. */
export function readGuidelines(path: string): Guidelines {
  return parseGuidelines(readFileSync(path, 'utf8'))
}

export function parseGuidelines(source: string): Guidelines {
  const markdown = withoutSection(source, CONTENTS_HEADING)
  const headings = topLevelHeadings(parse(markdown))

  // Ids match GitHub's, which the document's own cross-references use. Every heading takes a
  // turn with the slugger, as it does when the page renders, so repeated titles number the same way.
  const slugger = new GithubSlugger()
  const slugged = headings.map((heading) => ({
    heading,
    title: toString(heading),
    id: slugger.slug(toString(heading)),
  }))

  const title = slugged.find(({ heading }) => heading.depth === 1)?.title
  const sections = slugged.filter(({ heading }) => heading.depth === 2)
  const firstSectionStart = sections[0]?.heading.position?.start.offset
  if (!title || firstSectionStart === undefined) {
    throw new Error('The guidelines need a "# Title" and at least one "## Section"')
  }

  return {
    title,
    intro: markdown.slice(0, firstSectionStart),
    body: markdown.slice(firstSectionStart),
    sections: sections.map(({ id, title: sectionTitle }) => ({ id, title: sectionTitle })),
  }
}

/** Cuts a "## heading" section out of the Markdown, up to the next section. */
function withoutSection(markdown: string, title: string): string {
  const headings = topLevelHeadings(parse(markdown)).filter((heading) => heading.depth <= 2)
  const index = headings.findIndex((heading) => heading.depth === 2 && toString(heading) === title)
  const start = headings[index]?.position?.start.offset
  if (start === undefined) return markdown

  const end = headings[index + 1]?.position?.start.offset ?? markdown.length
  return markdown.slice(0, start) + markdown.slice(end)
}

function parse(markdown: string): Root {
  return unified().use(remarkParse).use(remarkGfm).parse(markdown)
}

function topLevelHeadings(tree: Root): Heading[] {
  return tree.children.filter((node) => node.type === 'heading')
}
