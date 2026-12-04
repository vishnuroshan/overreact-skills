---
name: frontend-testing
description: Testing conventions for React and TypeScript with Vitest, React Testing Library and MSW. Use when writing, fixing or reviewing frontend tests, deciding what to test, mocking API calls, testing hooks or components, or reproducing a frontend bug with a test.
---

# Frontend Testing

Tests describe what the code **promises** its callers, checked the way a caller or user would check it. A test that breaks when the implementation changes but the behaviour doesn't is testing the wrong thing.

Tools: Vitest, React Testing Library, `@testing-library/user-event`, `@testing-library/jest-dom`, and Mock Service Worker (MSW). The project's `package.json` scripts and test config are the source of truth for how tests run. For the red-green loop itself, when the `tdd` skill is available, call the Skill tool with "tdd". For setup files and samples, read [EXAMPLES.md](EXAMPLES.md).

## What gets tested

- **Logic is tested**: pure functions, data transforms, stores, Zod schemas with real rules, and custom hooks that contain logic. Code that adds or changes logic comes with new or updated tests.
- **Components are tested where behaviour matters to the user**: forms, multi-step flows, conditional rendering, keyboard behaviour of interactive widgets.
- A **bug fix starts with a test that reproduces the bug**. Watch it fail, fix the code, watch it pass. It proves the fix and keeps the bug from coming back.
- For logic with clear inputs and outputs, writing the test first helps design the interface from the caller's side.

## How tests are written

- Test through the public interface: a function's arguments and return value, a hook through `renderHook`, a component through what it renders and how a user interacts with it.
- Find elements as users do: by role and accessible name (`getByRole('button', { name: 'Create' })`), then by label or text. `data-testid` is for elements with no accessible way to find them.
- Drive interaction with `userEvent.setup()`, which types and clicks like a person, focus changes included.
- Expected values come from an independent source: a literal, a worked example, the spec. An assertion that recomputes the answer the way the code does passes by construction.
- Name a test after the behaviour a reader can observe ("shows an error when the title is empty"), so a failure explains itself without opening the file.
- Tests are deterministic. Time, randomness and IDs arrive as parameters or are controlled with Vitest's fake timers, so every run gives the same result.

## Mock at the network boundary

- Server data is mocked with MSW, which answers HTTP requests. The test still runs the real fetch helpers, query hooks, Zod parsing and error handling, which are the parts most likely to break.
- Your own modules stay real. `vi.mock` on your own `api.ts` skips exactly that code and ties the test to file paths.
- `onUnhandledRequest: 'error'` makes a request without a handler fail loudly instead of reaching the real network.
- Each test that needs a different response (an error, an empty list) overrides the handler with `server.use(…)`.
- Render components that use queries inside a fresh `QueryClientProvider` with retries off, so error states appear immediately and no cache leaks between tests.

## Assertions that last

- Assert on what the user sees: text, roles, states. Rendered-component snapshots break on every markup change and say nothing about which behaviour matters. Small inline snapshots of a pure function's output are fine.
- Coverage reports point at untested logic. A coverage percentage as a goal invites tests that run lines without checking anything, so the standard is "logic is tested", not a number.
