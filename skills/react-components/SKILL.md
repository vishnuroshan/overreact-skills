---
name: react-components
description: React component, hook and state conventions. Use when writing, refactoring or reviewing React components, custom hooks, context providers or Zustand stores, when deciding where state lives or whether to extract shared code, or when another skill needs the React conventions.
---

# React Components

Conventions for React code that stays **small, plain and easy to delete**. Every rule here serves one aim: a reader who has never seen the file can follow it top to bottom.

The project's own docs win. When `CLAUDE.md`, `AGENTS.md` or an ADR says something different, follow the project. Rules a linter or `tsconfig` already enforces are left out of this skill: run the tools instead of re-checking by eye.

For the design principles behind these rules (deep modules, the deletion test, YAGNI), read [DESIGN.md](DESIGN.md). For code samples of each pattern, read [EXAMPLES.md](EXAMPLES.md).

## Components

- Write function components as `function` declarations with props destructured and typed in the signature. Generic components (`function Select<T>(…)`) work, and helpers can sit below the main component because declarations hoist. Error boundaries are the one class.
- Type shared component props with an `interface XProps`. A tiny local component can type props inline.
- Export by name. Use a default export only where the framework requires one (Next.js `page.tsx`, `layout.tsx`, `error.tsx`).
- One component renders one thing. A helper used by a single component lives in the same file, below it.
- Make reusable components flexible through `children` and slots. Each config prop is another case to handle and test; composition hands that choice to the caller.
- **Derive** during render: anything computable from props or state is a plain `const`, never a second piece of state synced by an effect.
- Key list items by a stable id. An index key is for lists that never reorder, filter or insert.

## Patterns

- **Custom hooks** carry stateful logic. The component describes the UI; the hook owns the behaviour.
- **Compound components** build widgets made of parts (tabs, accordions, steppers): a parent holds shared state in context, children read it, the caller arranges the parts. For production dialogs, menus and tabs, use the project's headless UI library, which already handles focus and ARIA.
- Hooks replace higher-order components and render-prop components, so write a hook. Using a library API that takes a render prop (`<Controller render={…} />`) is fine.
- The hook is the container. A component calls `useX()` and renders; a separate container component around it adds a layer with no behaviour.

## Where state lives

Pick the lowest rung that works, and move up only when it stops working.

| State | Home |
| --- | --- |
| Used by one component | `useState`, or `useReducer` for related values |
| Shared by a subtree | Context behind a `useX()` hook |
| Large, app-wide or undoable client state | Zustand, actions defined in the store |
| Data from a server | TanStack Query (or a Server Component in Next.js) |
| Filters, tabs, pagination | The URL's search params |

- Use a functional update (`setItems(prev => …)`) when the next state depends on the previous one.
- Expose a context only through its provider and a `useX()` hook that throws outside the provider, so a missing provider fails loudly.
- A provider that wraps a stateful hook calls it **once**. Consumers read the shared copy through `useX()`; a second call is a second, separate state.
- Server data stays in TanStack Query's cache. A copy in Zustand or context goes stale.
- State is plain data you replace. An object mutated in place keeps its reference, so React never sees the change.

## Hooks and effects

- **Effects sync with the outside world**: timers, subscriptions, browser APIs, third-party widgets. Fetching belongs to TanStack Query, derived values to render, and responses to a user action to the event handler.
- An effect that starts something stops it in its cleanup: clear the timer, unsubscribe, abort the request.
- React Compiler memoizes. In new code, write plain values and functions; keep `useMemo`, `useCallback` and `memo` for a measured problem or a value that must stay stable as an effect dependency, with a comment saying which.
- Render is pure: the same props and state give the same output, and props and state are never mutated. The compiler skips components that break this, and some violations it cannot detect become bugs.
- Generic reusable hooks are typed (`useDebounce<T>(value: T, delayMs: number): T`). Return an object once a hook returns more than two values.

## Structure and reuse

- Group code by feature: `features/<name>/` holds that feature's components, hooks, `api.ts`, types and tests. Plain logic with no React imports sits beside them and is tested directly.
- Each feature exposes an `index.ts`. Other features import from the feature folder; files inside a feature import each other directly.
- Code moves to `shared/` when a **second feature** needs it.
- Extract shared code on the **third** copy. Two copies don't yet show which parts vary.
- A wrapper earns its place by adding behaviour (retries, error mapping, auth headers). One that only renames a library fails the deletion test.
- Build for the caller you have. A prop or option for a future need is added when that need is documented (a ticket, a known second caller).
- One file naming convention per project, used everywhere. Hook names start with `use` and a capital letter.
- Functions stay around 30 lines and component files around 200. Past that, look for a "how" to split out of a "what".

## Readability

- Handle special cases first with early returns, so the main path reads straight down. One ternary is fine; a second level becomes an early return, a variable or a component.
- Booleans read as questions: `isOpen`, `hasErrors`, `canPublish`. Event handlers are `handleX`; props that receive one are `onX`.
- Names are full words. `id`, `url`, `api`, `props` and `ref` are the accepted short forms.
- A function with more than three parameters takes one options object.
- Comments say **why**: an API quirk, a constraint, a trade-off. The name already says what.
