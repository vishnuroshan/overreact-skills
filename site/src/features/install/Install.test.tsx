import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { renderWithProviders } from '../../../test/render'
import { readRepoFile } from '../../../test/repo'
import { INSTALL_COMMANDS, PACKAGE_MANAGERS, PLUGIN_COMMANDS } from './commands'
import { Install } from './Install'

describe('Install', () => {
  test('offers every package manager, with npm chosen first', () => {
    renderWithProviders(<Install skillsHref="#skills" />)

    const options = screen.getAllByRole('radio')
    expect(options.map((option) => option.getAttribute('value'))).toEqual(['npm', 'pnpm', 'yarn', 'bun'])
    expect(screen.getByRole('radio', { name: 'npm' })).toBeChecked()
    expect(screen.getByRole('group', { name: 'Package manager' })).toBeInTheDocument()
  })

  test('moves between package managers with the arrow keys', async () => {
    const user = userEvent.setup()
    renderWithProviders(<Install skillsHref="#skills" />)

    await user.tab()
    expect(screen.getByRole('radio', { name: 'npm' })).toHaveFocus()

    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('radio', { name: 'pnpm' })).toBeChecked()
  })

  test.each([
    ['npm', 'npx overreact-skills'],
    ['pnpm', 'pnpm dlx overreact-skills'],
    ['yarn', 'yarn dlx overreact-skills'],
    ['bun', 'bunx overreact-skills'],
  ])('shows the %s command', (packageManager, command) => {
    renderWithProviders(<Install skillsHref="#skills" />)

    expect(screen.getByText(command)).toHaveAttribute('data-copy-source', packageManager)
  })

  test('keeps the copy button out of the page until the script enables it', () => {
    renderWithProviders(<Install skillsHref="#skills" />)

    expect(screen.queryByRole('button')).not.toBeInTheDocument()

    const hiddenButton = screen.getByRole('button', { hidden: true })
    expect(hiddenButton).toHaveTextContent('Copy')
    expect(hiddenButton).toHaveAttribute('aria-label', 'Copy the install command')
    expect(hiddenButton).toHaveAttribute('type', 'button')
  })

  test('links to the skills for people who would rather copy than install', () => {
    renderWithProviders(<Install skillsHref="#skills" />)

    expect(screen.getByRole('link', { name: 'Open any skill below' })).toHaveAttribute('href', '#skills')
  })
})

describe('install commands', () => {
  const readme = readRepoFile('README.md')

  test.each([...Object.values(INSTALL_COMMANDS), ...PLUGIN_COMMANDS])(
    '"%s" is a command the README gives',
    (command) => {
      expect(readme).toContain(command)
    },
  )

  test('the stylesheet shows the chosen command for every package manager', () => {
    const styles = readFileSync(join(import.meta.dirname, '../../styles.css'), 'utf8')

    for (const packageManager of PACKAGE_MANAGERS) {
      expect(styles).toContain(
        `.install:has(input[value='${packageManager}']:checked) [data-copy-source='${packageManager}']`,
      )
    }
  })
})
