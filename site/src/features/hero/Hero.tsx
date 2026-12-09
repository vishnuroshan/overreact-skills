import { useTranslation } from 'react-i18next'

import { CONTAINER } from '../../shared/layout'
import { Wordmark } from '../../shared/Wordmark'

export function Hero() {
  const { t } = useTranslation()

  return (
    <header className="text-center">
      <div className="wordmark-stage pt-10 lg:pt-16">
        <div className={CONTAINER}>
          <div className="wordmark-layer">
            <h1 className="wordmark">
              <Wordmark href="./" isCurrentPage />
            </h1>
          </div>
        </div>
      </div>
      <div className={`${CONTAINER} pt-5 lg:pt-9`}>
        <p className="mx-auto max-w-[22ch] text-xl font-semibold text-balance sm:text-2xl lg:text-3xl">
          {t('hero.tagline')}
        </p>
        <p className="mx-auto mt-8 max-w-[44ch] text-lg leading-[1.55] text-pretty">{t('hero.outcomes')}</p>
        <p className="mx-auto mt-5 max-w-[62ch] text-pretty">{t('hero.description')}</p>
      </div>
    </header>
  )
}
