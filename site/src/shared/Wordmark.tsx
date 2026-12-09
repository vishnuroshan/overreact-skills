import { useTranslation } from 'react-i18next'

interface WordmarkProps {
  /** Where the wordmark leads: the landing page. */
  href: string
  /** True on the landing page itself. */
  isCurrentPage?: boolean
}

/**
 * The product name as a link home. Each letter is its own element, so the one under the pointer
 * can grow on its own (see `.wordmark-letter` in styles.css). Screen readers get the name once,
 * from the link's label, instead of nine separate letters.
 */
export function Wordmark({ href, isCurrentPage = false }: WordmarkProps) {
  const { t } = useTranslation()
  const name = t('brand')

  return (
    <a href={href} aria-label={name} aria-current={isCurrentPage ? 'page' : undefined}>
      <span aria-hidden="true">
        {[...name].map((letter, index) => (
          // The letters of a name never reorder, so their position is a stable key.
          <span key={index} className="wordmark-letter" data-letter={letter}>
            {letter}
          </span>
        ))}
      </span>
    </a>
  )
}
