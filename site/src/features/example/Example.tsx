import { Fragment } from 'react'
import { useTranslation } from 'react-i18next'

import { Section } from '../../shared/Section'
import { CODE_AFTER, CODE_BEFORE, type CodeLine } from './code'

export function Example() {
  const { t } = useTranslation()

  return (
    <Section heading={t('example.heading')}>
      <p className="max-w-[62ch] text-pretty">{t('example.intro')}</p>
      <div className="mt-8 grid items-start gap-x-8 gap-y-8 xl:grid-cols-2">
        <CodeFigure caption={t('example.before')} lines={CODE_BEFORE} note={t('example.flagged')} />
        <CodeFigure caption={t('example.after')} lines={CODE_AFTER} note={t('example.outcome')} />
      </div>
    </Section>
  )
}

interface CodeFigureProps {
  caption: string
  lines: readonly CodeLine[]
  note: string
}

function CodeFigure({ caption, lines, note }: CodeFigureProps) {
  return (
    <figure>
      <figcaption className="font-semibold">{caption}</figcaption>
      <pre className="mt-3 rounded-md bg-well px-5 py-4 font-mono text-[0.75rem] leading-[1.75] whitespace-pre-wrap sm:text-sm">
        <code>
          {lines.map((line, index) => (
            // The lines are fixed, so their position is a stable key.
            <Fragment key={index}>
              <CodeLineText line={line} />
              {'\n'}
            </Fragment>
          ))}
        </code>
      </pre>
      <p className="mt-3 max-w-[46ch] text-muted">{note}</p>
    </figure>
  )
}

function CodeLineText({ line }: { line: CodeLine }) {
  if (!line.isOverreaction) return line.text

  // Keep the indentation outside the mark, so the squiggle starts where the code does.
  const code = line.text.trimStart()
  const indentation = line.text.slice(0, line.text.length - code.length)

  return (
    <>
      {indentation}
      <mark className="squiggle">{code}</mark>
    </>
  )
}
