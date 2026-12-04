# Testing examples

Reference shapes for the rules in [SKILL.md](SKILL.md). Match file locations to the project's test config.

## Contents

- [MSW server and Vitest setup](#msw-server-and-vitest-setup)
- [renderWithProviders](#renderwithproviders)
- [Component test](#component-test)
- [Error state with a handler override](#error-state-with-a-handler-override)
- [Pure logic](#pure-logic)
- [Bug reproduction](#bug-reproduction)
- [Hook test](#hook-test)
- [Deterministic randomness](#deterministic-randomness)

## MSW server and Vitest setup

```ts
// test/server.ts
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'

export const server = setupServer(
  http.get('http://localhost/api/owned-games', () =>
    HttpResponse.json([{ id: '1', name: 'Portal 2', playtimeHours: 12, lastPlayed: null }]),
  ),
)
```

```ts
// test/setup.ts (listed in the Vitest config's setupFiles)
import '@testing-library/jest-dom/vitest'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { server } from './server'

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())
```

Node's `fetch` needs absolute URLs. Take the API base URL from config and set it to `http://localhost` in tests.

## renderWithProviders

```tsx
// test/render.tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, type RenderResult } from '@testing-library/react'
import type { ReactElement } from 'react'

export function renderWithProviders(ui: ReactElement): RenderResult {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>)
}
```

Add the app's other providers (i18n, router, theme) here as the project needs them.

## Component test

```tsx
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { renderWithProviders } from '../../../test/render'
import { CreateChecklistForm } from './CreateChecklistForm'

test('shows an error when the title is empty', async () => {
  const user = userEvent.setup()
  renderWithProviders(<CreateChecklistForm onCreate={vi.fn()} />)

  await user.click(screen.getByRole('button', { name: 'Create' }))

  expect(await screen.findByText('Title is required')).toBeInTheDocument()
})
```

## Error state with a handler override

```tsx
import { http, HttpResponse } from 'msw'
import { server } from '../../../test/server'

test('offers a retry when the library fails to load', async () => {
  server.use(http.get('http://localhost/api/owned-games', () => new HttpResponse(null, { status: 500 })))
  renderWithProviders(<LibraryList steamId="123" />)

  expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument()
})
```

## Pure logic

```ts
import { describe, expect, test } from 'vitest'
import { discountedTotal } from './pricing'

describe('discountedTotal', () => {
  test('applies 10% off', () => {
    expect(discountedTotal({ total: 200 })).toBe(180)
  })
})
```

## Bug reproduction

```ts
// Bug: a game that was never played showed "NaN hours"
test('shows 0 hours for a game that was never played', () => {
  expect(formatPlaytime(0)).toBe('0 hours')
})
```

Written before the fix, this test fails; after the fix it passes and stays as a guard.

## Hook test

```ts
import { act, renderHook } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { useDebounce } from './useDebounce'

afterEach(() => {
  vi.useRealTimers()
})

test('returns the new value only after the delay', () => {
  vi.useFakeTimers()
  const { result, rerender } = renderHook(({ value }) => useDebounce(value, 300), {
    initialProps: { value: 'a' },
  })

  rerender({ value: 'b' })
  expect(result.current).toBe('a')

  act(() => {
    vi.advanceTimersByTime(300)
  })
  expect(result.current).toBe('b')
})
```

## Deterministic randomness

```ts
function fixedSequence(...values: number[]): () => number {
  let index = 0
  return () => values[index++ % values.length] ?? 0
}

test('picks the player at the random index', () => {
  const players = [alice, bob, carol]
  expect(pickWinner(players, fixedSequence(0.5))).toBe(bob)
})
```
