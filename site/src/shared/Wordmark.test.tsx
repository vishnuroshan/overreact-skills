import { screen } from '@testing-library/react'

import { renderWithProviders } from '../../test/render'
import { Wordmark } from './Wordmark'

describe('Wordmark', () => {
  test('is one link, named after the product, that leads home', () => {
    renderWithProviders(<Wordmark href="./" />)

    const link = screen.getByRole('link', { name: 'Overreact' })

    expect(link).toHaveAttribute('href', './')
    expect(link).not.toHaveAttribute('aria-current')
  })

  test('marks itself as the current page on the landing page', () => {
    renderWithProviders(<Wordmark href="./" isCurrentPage />)

    expect(screen.getByRole('link', { name: 'Overreact' })).toHaveAttribute('aria-current', 'page')
  })

  test('splits the name into letters for the eye only, each carrying its own shadow text', () => {
    renderWithProviders(<Wordmark href="./" />)

    const letters = [...document.querySelectorAll('.wordmark-letter')]

    expect(letters.map((letter) => letter.textContent).join('')).toBe('Overreact')
    expect(letters.map((letter) => letter.getAttribute('data-letter')).join('')).toBe('Overreact')
    expect(letters[0]?.closest('[aria-hidden="true"]')).not.toBeNull()
  })
})
