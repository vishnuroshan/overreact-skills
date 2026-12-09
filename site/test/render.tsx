import { render, type RenderResult } from '@testing-library/react'
import type { ReactElement } from 'react'
import { I18nextProvider } from 'react-i18next'

import { createI18n } from '../src/i18n'

/** Renders with the providers the page runs under: a fresh i18n instance per test. */
export function renderWithProviders(ui: ReactElement): RenderResult {
  return render(<I18nextProvider i18n={createI18n()}>{ui}</I18nextProvider>)
}
