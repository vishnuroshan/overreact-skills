import { type ReactNode, useId } from 'react'

import { CONTAINER, SIDE_GRID } from './layout'

interface SectionProps {
  heading: string
  /** Set when another part of the page links to this section. */
  id?: string
  children: ReactNode
}

/** A page section: its heading hangs in the left column, its content fills the right. */
export function Section({ heading, id, children }: SectionProps) {
  const headingId = useId()

  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={`${CONTAINER} ${SIDE_GRID} gap-y-5 py-12 lg:py-16`}
    >
      {/* On wide screens the heading holds its place while its section scrolls past. */}
      <h2
        id={headingId}
        className="font-display text-lg font-extrabold text-balance lg:sticky lg:top-8 lg:self-start"
      >
        {heading}
      </h2>
      <div className="min-w-0">{children}</div>
    </section>
  )
}
