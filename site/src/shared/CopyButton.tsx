import { useTranslation } from 'react-i18next'

interface CopyButtonProps {
  /** What this button copies, for people who can't see what it sits next to. Starts with "Copy". */
  label: string
}

/**
 * Copies the text marked `data-copy-source` in the nearest `data-copy-group`.
 * Rendered hidden: client/copy.ts shows it, so a page without script never has a dead button.
 */
export function CopyButton({ label }: CopyButtonProps) {
  const { t } = useTranslation()

  return (
    <>
      <button
        type="button"
        hidden
        aria-label={label}
        data-copy
        data-copy-label={t('copy.label')}
        data-copied-label={t('copy.copied')}
        data-failed-label={t('copy.failed')}
        className="shrink-0 cursor-pointer rounded-sm bg-ink px-3.5 py-2 font-sans text-sm font-semibold text-paper"
      >
        {t('copy.label')}
      </button>
      <span role="status" className="sr-only" />
    </>
  )
}
