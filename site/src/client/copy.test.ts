import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { enableCopyButtons } from './copy'

const PICKER = `
  <div data-copy-group>
    <label><input type="radio" name="package-manager" value="npm" checked />npm</label>
    <label><input type="radio" name="package-manager" value="pnpm" />pnpm</label>
    <code data-copy-source="npm">npx overreact-skills</code>
    <code data-copy-source="pnpm">pnpm dlx overreact-skills</code>
    <button type="button" hidden data-copy data-copy-label="Copy" data-copied-label="Copied"
      data-failed-label="Select the text to copy it">Copy</button>
    <span role="status"></span>
  </div>
`

describe('copy button', () => {
  beforeEach(() => {
    document.body.innerHTML = PICKER
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  test('appears once the script runs', () => {
    expect(screen.queryByRole('button', { name: 'Copy' })).not.toBeInTheDocument()

    enableCopyButtons()

    expect(screen.getByRole('button', { name: 'Copy' })).toBeVisible()
  })

  test('copies the command for the chosen package manager and says so', async () => {
    const user = userEvent.setup()
    enableCopyButtons()

    await user.click(screen.getByRole('radio', { name: 'pnpm' }))
    await user.click(screen.getByRole('button', { name: 'Copy' }))

    expect(await navigator.clipboard.readText()).toBe('pnpm dlx overreact-skills')
    expect(screen.getByRole('status')).toHaveTextContent('Copied')
    expect(screen.getByRole('button', { name: 'Copied' })).toBeInTheDocument()
  })

  test('goes back to "Copy" after two seconds', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    enableCopyButtons()

    await user.click(screen.getByRole('button', { name: 'Copy' }))
    expect(screen.getByRole('button', { name: 'Copied' })).toBeInTheDocument()

    vi.advanceTimersByTime(2000)

    expect(screen.getByRole('button', { name: 'Copy' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  test('copies the only source in a group that has no picker', async () => {
    const user = userEvent.setup()
    document.body.innerHTML = `
      <div data-copy-group>
        <button type="button" hidden data-copy data-copy-label="Copy" data-copied-label="Copied">Copy</button>
        <span role="status"></span>
        <pre><code data-copy-source>---\nname: react-review\n---\n\nReview the diff.\n</code></pre>
      </div>`
    enableCopyButtons()

    await user.click(screen.getByRole('button', { name: 'Copy' }))

    expect(await navigator.clipboard.readText()).toBe('---\nname: react-review\n---\n\nReview the diff.')
  })

  test('tells the user to select the text when the browser refuses the clipboard', async () => {
    const user = userEvent.setup()
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(
      new DOMException('denied', 'NotAllowedError'),
    )
    enableCopyButtons()

    await user.click(screen.getByRole('button', { name: 'Copy' }))

    expect(screen.getByRole('status')).toHaveTextContent('Select the text to copy it')
    expect(screen.getByRole('button', { name: 'Copy' })).toBeInTheDocument()
  })
})
