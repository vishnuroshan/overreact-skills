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
  test('marks the hand-written caching in the "before" code as the overreaction', () => {
    renderWithProviders(<Example />)

    const marked = within(figureCaptioned('What agents often write'))
      .getAllByRole('mark')
      .map((mark) => mark.textContent)

    expect(marked).toEqual([
      'const total = useMemo(',
      '() => sumPrices(items),',
      '[items],',
      ')',
      'const remove = useCallback(',
      '(id: string) => removeItem(id),',
      '[],',
      ')',
    ])
  })

  test('leaves the "after" code unmarked and keeps its indentation', () => {
    renderWithProviders(<Example />)

    const after = figureCaptioned('What Overreact asks for')
    const code = within(after).getByRole('code')

    expect(within(after).queryByRole('mark')).not.toBeInTheDocument()
    expect(code).toHaveTextContent(/^function Cart/)
    expect(code.textContent).toContain('\n      total={sumPrices(items)}\n')
    expect(code.textContent).not.toMatch(/useMemo|useCallback|memo\(/)
  })

  test('cites the skill the rule comes from', () => {
    renderWithProviders(<Example />)

    expect(screen.getByText(/^From react-components: React Compiler memoizes for you\./)).toBeInTheDocument()
  })
})
