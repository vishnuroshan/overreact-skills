import { screen, within } from '@testing-library/react'

import { renderWithProviders } from '../../../test/render'
import { Example } from './Example'

/** The figure a caption belongs to. Browsers name a figure by its caption; jsdom's role query doesn't. */
function figureCaptioned(caption: string): HTMLElement {
  const figure = screen.getByText(caption).closest('figure')
  if (!figure) throw new Error(`No figure is captioned "${caption}"`)
  return figure
}

describe('Example', () => {
  test('marks the guards and the catch in the "before" code as the overreaction', () => {
    renderWithProviders(<Example />)

    const marked = within(figureCaptioned('What agents often write'))
      .getAllByRole('mark')
      .map((mark) => mark.textContent)

    expect(marked).toEqual([
      'try {',
      "const name = user?.profile?.name ?? 'Guest'",
      '} catch (error) {',
      'console.error(error)',
      'return null',
      '}',
    ])
  })

  test('leaves the "after" code unmarked and keeps its indentation', () => {
    renderWithProviders(<Example />)

    const after = figureCaptioned('What Overreact asks for')

    expect(within(after).queryByRole('mark')).not.toBeInTheDocument()
    expect(within(after).getByRole('code')).toHaveTextContent(/^function Welcome/)
    expect(within(after).getByRole('code').textContent).toContain(
      '\n  return <h1>Hello, {user.profile.name}</h1>\n',
    )
  })
})
