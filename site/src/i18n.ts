import i18next, { type i18n } from 'i18next'
import { initReactI18next } from 'react-i18next'

import en from './locales/en.json'

export const resources = { en: { translation: en } } as const

declare module 'i18next' {
  interface CustomTypeOptions {
    resources: (typeof resources)['en']
  }
}

/** A fresh i18next instance with every string loaded, ready before the first render. */
export function createI18n(language = 'en'): i18n {
  const instance = i18next.createInstance()
  // The resources are bundled, so init finishes synchronously and the page renders in one pass.
  void instance.use(initReactI18next).init({
    lng: language,
    fallbackLng: 'en',
    resources,
    initAsync: false,
    interpolation: { escapeValue: false },
  })
  return instance
}
