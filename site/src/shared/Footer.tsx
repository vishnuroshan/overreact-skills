import { useTranslation } from 'react-i18next'

import { LINKS } from '../links'
import { CONTAINER, SIDE_GRID } from './layout'

export function Footer() {
  const { t } = useTranslation()

  return (
    <footer className={`${CONTAINER} ${SIDE_GRID} pt-8 pb-16`}>
      <ul className="flex flex-wrap gap-x-8 gap-y-2 lg:col-start-2">
        <li>
          <a href={LINKS.repository}>{t('footer.github')}</a>
        </li>
        <li>
          <a href={LINKS.npm}>{t('footer.npm')}</a>
        </li>
        <li>
          <a href={LINKS.license}>{t('footer.license')}</a>
        </li>
        <li>
          <a href={LINKS.author}>{t('footer.author')}</a>
        </li>
      </ul>
    </footer>
  )
}
