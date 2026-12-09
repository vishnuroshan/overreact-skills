# React and TypeScript Guidelines

Standards for writing React and TypeScript code that is clean, easy to maintain, readable, and less prone to errors. The guidelines also cover Next.js where it changes how React code is written. Each rule says what to do and why, and most include an example.

**How to read the rules**

- **Must**: required. Where possible, TypeScript or a lint rule enforces it.
- **Should**: the default. Depart from it only with a reason you can state.
- **Recommended**: a suggestion. Use your judgement.

Examples use plain English strings to stay short; real code puts user-facing text through `t()` (see [Localisation](#12-localisation)).

Where a project needs its own rules (visual design, domain terms, a special architecture), they go in the project's own documentation, such as its `CLAUDE.md`. Project rules win over these guidelines when the two conflict.

## Contents

1. [Design principles](#1-design-principles)
2. [Project structure](#2-project-structure)
3. [TypeScript](#3-typescript)
4. [Modeling data](#4-modeling-data)
5. [Components](#5-components)
6. [Design patterns](#6-design-patterns)
7. [Reusability and abstraction](#7-reusability-and-abstraction)
8. [State management](#8-state-management)
9. [Hooks and effects](#9-hooks-and-effects)
10. [Data, validation and environment](#10-data-validation-and-environment)
11. [Forms](#11-forms)
12. [Localisation](#12-localisation)
13. [Next.js](#13-nextjs)
14. [Routing outside Next.js](#14-routing-outside-nextjs)
15. [Styling](#15-styling)
16. [Accessibility](#16-accessibility)
17. [Error handling](#17-error-handling)
18. [Security](#18-security)
19. [Performance](#19-performance)
20. [Memory safety](#20-memory-safety)
21. [Testing](#21-testing)
22. [Readability](#22-readability)
23. [Working with Claude](#23-working-with-claude)
24. [Review checklist](#24-review-checklist)

---

## 1. Design principles

Most rules in this guide come from four ideas: keep it simple, build only what is needed, hide complexity behind small interfaces, and keep code testable.

### 1.1 Keep it simple (KISS)

**Should:** Pick the boring, obvious solution over the clever one. If a reader needs an explanation to see why code is correct, rewrite it until they don't.

**Should:** Don't write defensive code for cases that can't happen. If the type or the caller already guarantees something, don't check it again. This doesn't apply to data entering from outside the app, which is validated at the boundary (see [Validating external data](#103-validating-external-data)).

**Should:** Fix the cause of a problem, not its symptom. A special case added around a bug usually becomes the next bug.

### 1.2 Build only what is needed (YAGNI)

Flexibility you don't need yet costs something every day: more props to understand, more branches to test, more code to change later. And the need you guessed at often arrives in a different shape.

**Should:** Don't add props, options, config or extension points for needs that don't exist yet, unless the need is already known and documented (a ticket, a planned feature, a known second caller).

```tsx
// No: a variant, size and icon position nobody has asked for yet
<Badge variant="primary" size="md" iconPosition="left" rounded>New</Badge>
```

```tsx
// Yes: what the one current screen needs
<Badge>New</Badge>
```

### 1.3 Small interface, lots behind it

A good module (a function, hook, component or feature) gives its callers a lot of behaviour for very little they have to learn. The opposite, a module whose interface is nearly as complicated as its insides, just moves the complexity onto every caller.

"Interface" here means everything a caller must know, not just the type signature: the order things must be called in, what errors can come back, what must be set up first.

```ts
// Signatures only.

// Shallow: every caller has to know the storage key, the format and the order of steps
declare function readCartRaw(): string | null
declare function parseCart(raw: string): Cart
declare function serializeCart(cart: Cart): string
declare function writeCartRaw(raw: string): void

// Deep: callers learn three things; storage, parsing and syncing stay inside
declare function useCart(): {
  items: CartItem[]
  add: (item: CartItem) => void
  remove: (id: string) => void
}
```

When you design an interface, ask: can it have fewer functions or props? Simpler parameters? Can more of the work happen inside?

### 1.4 The deletion test

**Should:** Before adding a wrapper, hook or helper, imagine deleting it. If the complexity just moves into one caller, it was a pass-through and isn't worth having. If the same complexity would reappear in several callers, it is earning its place.

```ts
// Fails the deletion test: it adds a name, not behaviour
export function useAuth() {
  return useAuthContext()
}
```

### 1.5 Testable by design

**Should:** Pass dependencies in instead of creating them inside. Services, clocks and random numbers are easy to replace in tests when they arrive as parameters.

```ts
// Hard to test: the randomness is created inside
function pickWinner(players: Player[]): Player | undefined {
  return players[Math.floor(Math.random() * players.length)]
}

// Testable: the test passes a fixed number
function pickWinner(players: readonly Player[], random: () => number): Player | undefined {
  return players[Math.floor(random() * players.length)]
}
```

**Should:** Return results instead of changing things as a side effect. A function that returns a new value can be checked with one `expect`.

```ts
// Hard to test: mutates its input
function applyDiscount(cart: Cart): void {
  cart.total -= cart.total * 0.1
}

// Testable: returns the answer
function discountedTotal(cart: Cart): number {
  return cart.total * 0.9
}
```

**Should:** Test a module through its public interface, the same way callers use it (see [Testing](#21-testing)). If you find yourself wanting to test past the interface, the module is probably the wrong shape.

---

## 2. Project structure

### 2.1 Organise by feature

**Should:** Group code by feature, not by file type. Everything one feature needs (components, hooks, API calls, types, tests) lives together, so a change to one feature touches one folder.

```
src/
├── features/
│   ├── checkout/
│   │   ├── components/
│   │   │   ├── CheckoutForm.tsx
│   │   │   └── CheckoutForm.test.tsx
│   │   ├── hooks/
│   │   │   └── useCheckout.ts
│   │   ├── api.ts
│   │   ├── schema.ts
│   │   ├── types.ts
│   │   └── index.ts
│   └── library/
│       └── ...
├── shared/
│   ├── components/
│   ├── hooks/
│   └── lib/
└── app/            ← routes (Next.js) or routes/ (TanStack Router)
```

**Should:** Keep framework-free logic (calculations, rules, data transforms) in plain TypeScript files with no React imports. These are the easiest parts of the app to test and reuse.

### 2.2 Where shared code lives

**Should:** Code used by only one feature stays inside that feature. It moves to `shared/` when a second feature needs it, not before.

See [Reusability](#7-reusability-and-abstraction) for when to extract shared code in the first place.

### 2.3 Feature entry points

**Should:** Each feature has an `index.ts` that exports what other features may use. Other features import from the feature's folder, not from files inside it.

The `index.ts` is the feature's interface: everything else in the folder can change without breaking other features.

```ts
// features/library/index.ts
export { LibraryList } from './components/LibraryList'
export { useOwnedGames } from './hooks/useOwnedGames'
export type { Game } from './types'
```

```ts
// No: reaches into another feature's internals
import { normalizeGame } from '@/features/library/lib/normalize'

// Yes
import { useOwnedGames, type Game } from '@/features/library'
```

Inside a feature, files import each other directly, not through their own `index.ts`.

### 2.4 No circular imports

**Should:** Avoid circular imports, between files and between features. `import/no-cycle` (from eslint-plugin-import or eslint-plugin-import-x, with a TypeScript resolver) can detect them, but it is slow on large codebases, so some projects run it only in CI.

In a cycle, one module starts running before the other has finished loading. If a value from the unfinished module is used while modules are loading, it is `undefined` or throws "Cannot access 'X' before initialization", depending on the bundler. Cycles also make it hard to see which code depends on which. Feature `index.ts` files make cycles easy to create by accident:

```
features/library/index.ts → LibraryList.tsx  → imports @/features/profile
features/profile/index.ts → ProfileHeader.tsx → imports @/features/library   ← cycle
```

To break a cycle, move the shared piece into `shared/` or into the one feature that owns it. Inside a feature, import files directly, never through the feature's own `index.ts`.

### 2.5 File naming

**Must:** Pick one file naming convention per project and use it everywhere: either `PascalCase.tsx` for components with `camelCase.ts` for hooks and utilities, or `kebab-case` for every file. Neither is better; mixing them is what makes files hard to find. Record the choice in the project's documentation.

**Must:** Hook names start with `use` followed by a capital letter (`useCart`). React and its lint rules rely on this prefix to recognise hooks.

**Should:** Put tests next to the file they test: `CheckoutForm.tsx` and `CheckoutForm.test.tsx`.

### 2.6 Size limits

These are soft limits. They are signals to look again, not rules to satisfy by splitting code at random.

**Should:** Keep functions under about **30 lines**. A longer function usually mixes a "what" (the steps) with a "how" (the details of each step). Split out the how.

**Should:** Keep component files under about **200 lines**. A longer file usually holds several components or a lot of logic that belongs in a hook.

---

## 3. TypeScript

### 3.1 Strict mode

**Must:** Every `tsconfig` sets `"strict": true` and `"noUncheckedIndexedAccess": true`, plus `noUnusedLocals`, `noUnusedParameters` and `noFallthroughCasesInSwitch`.

```json
{
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true
  }
}
```

`noUncheckedIndexedAccess` makes array indexes and record lookups possibly `undefined`. Plain `strict` assumes they always exist, so reading past the end of an array or a missing key compiles but fails at runtime.

```ts
// strict alone: compiles, then crashes on an empty array
const first = users[0]
first.name

// with noUncheckedIndexedAccess: users[0] is User | undefined, so you must check
const first = users[0]
if (!first) return null
first.name
```

### 3.2 No `any`

**Must:** Don't use `any`. `@typescript-eslint/no-explicit-any` reports it (it is an error in typescript-eslint's recommended config).

`any` switches off type checking for everything it touches, and the errors it hides show up at runtime instead. Use `unknown` and narrow it with a type guard.

```ts
// No
function getMessage(err: any) {
  return err.message
}

// Yes
function getMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Something went wrong'
}

// A type guard: checks the value at runtime and narrows its type
function hasMessage(value: unknown): value is { message: string } {
  return typeof value === 'object' && value !== null && 'message' in value && typeof value.message === 'string'
}
```

For data from outside the app, a Zod schema is usually better than a hand-written guard (see [Validating external data](#103-validating-external-data)).

### 3.3 Non-null assertions and type casts

**Must:** Every non-null assertion (`value!`) and type cast (`value as Type`) has a comment on the same or previous line explaining why it is safe.

Both tell TypeScript to trust you instead of checking. If the reason is wrong, the code fails at runtime and TypeScript gives no warning. Prefer narrowing (`if (!value) return`), a type guard or a Zod parse, which make TypeScript prove the type. When an assertion is genuinely needed, the comment lets a reader check the reason.

```ts
// No: no reason given
const user = users.find((u) => u.id === id)!

// Yes: narrowed, no assertion needed
const user = users.find((u) => u.id === id)
if (!user) throw new Error(`Unknown user ${id}`)

// Yes: the cast carries its reason
// Object.keys returns string[] by design; DEFAULT_FILTERS is a literal defined in this file, so these are its exact keys.
const filterKeys = Object.keys(DEFAULT_FILTERS) as Array<keyof typeof DEFAULT_FILTERS>
```

`as const` and `satisfies` don't override a type check, so they need no comment.

### 3.4 Explicit return types on exports

**Must:** Exported functions and hooks declare their return type. Functions used only inside their file can rely on inference. Components are the exception: their return type is always JSX, so leave it inferred. (`@typescript-eslint/explicit-module-boundary-types` would also flag components, so this rule is a convention rather than a lint rule.)

An explicit return type is a contract. If a change inside the function alters what it returns, the error appears at the function, where the change was made, instead of in every file that calls it.

```ts
// No: the return type is whatever the body happens to produce
export function useCart() {
  // ...
}

// Yes
export function useCart(): UseCartResult {
  // ...
}

// Fine: a local helper, inferred
function toSearchKey(name: string) {
  return name.trim().toLowerCase()
}
```

### 3.5 `as const` objects instead of enums

**Should:** Use `as const` objects and union types instead of `enum`. Enums generate runtime code and don't work with `erasableSyntaxOnly`; a union does the same job with plain JavaScript.

```ts
// No
enum Status { Idle, Loading, Done }

// Yes
export const STATUS = { idle: 'idle', loading: 'loading', done: 'done' } as const
export type Status = (typeof STATUS)[keyof typeof STATUS] // 'idle' | 'loading' | 'done'
```

### 3.6 Type imports and `satisfies`

**Should:** Import types with `import type` (or an inline `type` in the import list). It makes clear which imports exist only at compile time, and bundlers can drop them safely. TypeScript's `verbatimModuleSyntax` option or typescript-eslint's `consistent-type-imports` rule enforces it.

```ts
import type { ReactNode } from 'react'
import { useState, type FormEvent } from 'react'
```

**Should:** Use `satisfies` to check an object against a type without widening it.

```ts
return NextResponse.json(
  { success: false, error: 'INVALID_INPUT' } satisfies ApiResponse,
  { status: 400 },
)
```

### 3.7 Classes

**Should:** Use classes only for:

- error boundaries (React has no hook for them),
- custom error types (`class ApiError extends Error`),
- wrapping a third-party SDK that is itself class-based.

Everything else is functions, hooks and plain objects. Modern React is built around functions, and class instances fit it poorly: they aren't plain data, so they can't be serialized or compared simply, and methods that use `this` lose it when passed as callbacks unless they are bound.

```ts
// No: a service class in React code
class GameService {
  constructor(private api: ApiClient) {}
  async getGames() {
    return this.api.get('/games')
  }
}

// Yes: plain functions in the feature's api.ts
export async function getGames(): Promise<Game[]> {
  return getJson<Game[]>('/api/games')
}
```

**Should:** No class inheritance hierarchies. Extending `Error` (and `Component`, for error boundaries) are the expected cases; for everything else, compose functions and objects. (`interface X extends Y` is unaffected.)

```ts
export class ApiError extends Error {
  readonly status: number

  constructor(status: number, url: string) {
    super(`Request to ${url} failed with status ${status}`)
    this.name = 'ApiError'
    this.status = status
  }
}
```

**Should:** Don't keep instances of your own classes (objects with methods and mutable fields) in React state, context or a Zustand store. React detects changes by reference, so mutating an instance in place doesn't trigger a re-render. Keep state as plain data you replace, not mutate. Built-in values such as `Date` are fine when you replace them rather than mutate them.

### 3.8 Promises and async code

**Must:** No floating promises. Every promise is awaited, returned, or deliberately ignored with `void`. `@typescript-eslint/no-floating-promises` reports violations (it needs type-aware linting; see [Linting](#227-linting)).

When nobody awaits a promise, its rejection skips your error handling. At most it appears as an "unhandled rejection" in the console, and the user is never told (see [Tell the user when something fails](#172-tell-the-user-when-something-fails)).

```ts
// No: if saving fails, nobody finds out
function handleSave() {
  saveDraft(draft)
}

// Yes
async function handleSave() {
  try {
    await saveDraft(draft)
  } catch (error: unknown) {
    showError(getMessage(error))
  }
}

// Yes: fire-and-forget on purpose, marked with void (only where a failure doesn't matter)
void trackEvent('draft_saved')
```

If you also enable `@typescript-eslint/no-misused-promises`, set `checksVoidReturn: { attributes: false }` so async event handlers like `onClick={handleSave}` are allowed in JSX.

**Should:** Use `async`/`await` rather than `.then()` chains, and run independent requests in parallel.

```ts
// No: the second request waits for the first for no reason
const games = await getGames()
const friends = await getFriends()

// Yes
const [games, friends] = await Promise.all([getGames(), getFriends()])
```

`Promise.all` rejects as soon as one promise fails. When partial results are still useful, use `Promise.allSettled`.

---

## 4. Modeling data

Types are the code's model of the domain. Shape them so that wrong data is hard to write, and so the code speaks the same language as the product.

### 4.1 Discriminated unions for states that exclude each other

**Should:** When something can be in one of several states, model it as a union of objects with a shared `status` (or `kind`) field, not as separate booleans and optional fields. Each state then carries exactly the data it has, and impossible combinations can't be written.

```ts
// No: isUploading and error can both be set, and fileName may or may not exist
interface UploadState {
  isUploading: boolean
  progress?: number
  error?: string
  fileName?: string
}

// Yes: exactly one state at a time
type UploadState =
  | { status: 'idle' }
  | { status: 'uploading'; progress: number }
  | { status: 'done'; fileName: string }
  | { status: 'failed'; reason: string }
```

TypeScript narrows the type in each branch, and a `never` check makes it a compile error to forget a state when one is added later:

```ts
function uploadLabel(state: UploadState): string {
  switch (state.status) {
    case 'idle':
      return 'Choose a file'
    case 'uploading':
      return `Uploading ${state.progress}%`
    case 'done':
      return `Uploaded ${state.fileName}`
    case 'failed':
      return `Upload failed: ${state.reason}`
    default: {
      const unhandled: never = state
      return unhandled
    }
  }
}
```

Request state (loading, error, data) already comes from TanStack Query in this shape. Use the pattern for your own state: uploads, wizards, game phases, editor modes.

### 4.2 Separate API shapes from domain types

**Should:** Convert API responses into the app's own types in one function, at the boundary (the feature's `api.ts`). Components and hooks use only the domain types.

A backend rename or format change then touches one function instead of every component, and the rest of the app works with names and units that make sense to it.

```ts
// The API's shape: snake_case, minutes, Unix seconds
interface SteamGameResponse {
  appid: number
  name: string
  playtime_forever: number
  rtime_last_played: number
}

// The app's shape
export interface Game {
  id: string
  name: string
  playtimeHours: number
  lastPlayed: Date | null
}

export function toGame(raw: SteamGameResponse): Game {
  return {
    id: String(raw.appid),
    name: raw.name,
    playtimeHours: Math.round(raw.playtime_forever / 60),
    lastPlayed: raw.rtime_last_played > 0 ? new Date(raw.rtime_last_played * 1000) : null,
  }
}
```

For untrusted third-party data, parse with Zod first (see [Validating external data](#103-validating-external-data)), then convert.

### 4.3 Name types after the domain

**Should:** Name types after the domain concept they describe, not after the screen that uses them or their technical role. Use the same word in types, variables and translation keys.

```ts
// No
interface LibraryPageData {}
interface GameObj {}
interface ResponseData {}

// Yes
interface OwnedLibrary {}
interface Game {}
interface PlaytimeSummary {}
```

---

## 5. Components

### 5.1 Declare components as functions

**Must:** Use function components. The only class allowed is an error boundary, because React has no hook for it.

**Should:** Declare components with the `function` keyword, with props destructured and typed in the signature. Don't use `React.FC`.

```tsx
interface GameCardProps {
  game: Game
  onSelect: (id: string) => void
}

export function GameCard({ game, onSelect }: GameCardProps) {
  return (
    <button type="button" onClick={() => onSelect(game.id)}>
      {game.name}
    </button>
  )
}
```

Why `function` instead of `const X: FC`:

- **Generics work.** `function Select<T>(props: SelectProps<T>)` is straightforward. `FC` can't express a generic component, and a generic arrow function in a `.tsx` file needs the awkward `<T,>` syntax.
- **Files read top-down.** Function declarations are hoisted, so the main component can sit at the top of the file with its small helpers below it.
- **`FC` adds nothing you need.** Its main old difference, an implicit `children` prop, was removed from the React 18 type definitions. React's own docs use plain functions.

### 5.2 Props

**Should:** Type props with an `interface` named `<Component>Props`. A tiny local component can type its props inline.

```tsx
function Square({ move }: { move: Move }) {
  return <span className="square">{move}</span>
}
```

**Should:** Give optional props a default in the destructuring, not inside the body: `{ disabled = false }`.

### 5.3 Named exports

**Must:** Use named exports for components, hooks and utilities. Use a default export only where the framework requires one, such as Next.js `page.tsx`, `layout.tsx` and `error.tsx`.

Named exports keep the same name at every import site, make renames safe, and let editors auto-import reliably.

```tsx
// No
export default function GameCard() {}

// Yes
export function GameCard() {}
```

### 5.4 One component, one job

**Should:** Each component renders one thing. If a component fetches data, transforms it and renders three different areas, split it.

**Should:** A small helper component used by only one other component can live in the same file, below the main component.

### 5.5 Composition over configuration

**Should:** Make reusable components flexible through `children` and slots, not through a growing list of config props. Each config prop is another case the component has to handle and test; `children` lets the caller decide.

```tsx
// No: every new layout needs a new prop
<Card
  title="Library"
  subtitle="132 games"
  showFooter
  footerText="View all"
  onFooterClick={openLibrary}
/>
```

```tsx
// Yes: the caller composes what it needs
<Card>
  <CardHeader>
    <h2>Library</h2>
    <p>132 games</p>
  </CardHeader>
  <CardFooter>
    <button type="button" onClick={openLibrary}>View all</button>
  </CardFooter>
</Card>
```

### 5.6 Derive values during render

**Should:** Don't copy into state something you can calculate from props or other state. Calculate it during render. React Compiler (see [Hooks](#9-hooks-and-effects)) memoizes the calculation, so it only reruns when its inputs change.

```tsx
// No: two sources of truth that can drift apart
const [activeTorrents, setActiveTorrents] = useState<Torrent[]>([])
useEffect(() => {
  setActiveTorrents(torrents.filter((t) => t.progress < 1))
}, [torrents])

// Yes
const activeTorrents = torrents.filter((t) => t.progress < 1)
```

### 5.7 List keys

**Must:** Use a stable, unique id as the `key` for list items. Use the array index only for a list that never reorders, filters or has items inserted, such as an append-only history.

Index keys on a changing list make React reuse the wrong DOM nodes, which shows up as inputs keeping the wrong value or animations playing on the wrong item.

```tsx
// No
{items.map((item, i) => <Item key={i} item={item} />)}

// Yes
{items.map((item) => <Item key={item.id} item={item} />)}
```

---

## 6. Design patterns

Two patterns cover most needs: custom hooks to share logic, and compound components to build related UI. The older patterns that hooks largely replaced are avoided.

### 6.1 Custom hooks for logic

**Must:** Share stateful logic through custom hooks (see [Custom hooks](#94-custom-hooks)). A hook's inputs and outputs are visible and typed, and it doesn't change the component tree.

### 6.2 Compound components for related UI

**Should:** When several components work as one widget (tabs, accordions, menus, steppers), build them as compound components: a parent that holds the shared state in context, and children that read it. The caller arranges the parts instead of configuring one component through a long list of props.

```tsx
// No: one component configured by props; every new need adds a prop
<Tabs
  items={[{ id: 'games', label: 'Games' }, { id: 'friends', label: 'Friends' }]}
  renderPanel={(id) => (id === 'games' ? <GameList /> : <FriendList />)}
  activeColor="blue"
/>
```

```tsx
// Yes: the caller composes the parts
<Tabs defaultValue="games">
  <TabList>
    <Tab value="games">Games</Tab>
    <Tab value="friends">Friends</Tab>
  </TabList>
  <TabPanel value="games"><GameList /></TabPanel>
  <TabPanel value="friends"><FriendList /></TabPanel>
</Tabs>
```

The parent shares state through context with the same provider-and-hook shape as [Context behind a custom hook](#82-context-behind-a-custom-hook):

```tsx
interface TabsContextValue {
  active: string
  setActive: (value: string) => void
}

const TabsContext = createContext<TabsContextValue | null>(null)

function useTabs(): TabsContextValue {
  const context = useContext(TabsContext)
  if (!context) throw new Error('Tab components must be used inside <Tabs>')
  return context
}

export function Tabs({ defaultValue, children }: { defaultValue: string; children: ReactNode }) {
  const [active, setActive] = useState(defaultValue)
  return <TabsContext value={{ active, setActive }}>{children}</TabsContext>
}

export function Tab({ value, children }: { value: string; children: ReactNode }) {
  const { active, setActive } = useTabs()
  return (
    <button type="button" role="tab" aria-selected={active === value} onClick={() => setActive(value)}>
      {children}
    </button>
  )
}
```

This shows the pattern. For production tabs, menus and dialogs, use the headless library from [Styling](#15-styling), which already handles keyboard navigation and ARIA.

### 6.3 No higher-order components or render props

**Should:** Don't write your own higher-order components (`withAuth(Component)`) or render-prop components (`<DataLoader render={(data) => …} />`). A custom hook covers what they were used for in most cases. HOCs hide where props come from and stack into wrapper chains that are hard to debug; nested render props are hard to read.

Using a library API that takes a render prop, such as React Hook Form's `<Controller render={…} />`, is fine.

```tsx
// No
export default withAuth(withTheme(Dashboard))

// Yes
export function Dashboard() {
  const { user } = useAuth()
  const { theme } = useTheme()
  // ...
}
```

### 6.4 No separate container components

**Should:** Don't split a component into a "container" that loads data and a "presentational" component that renders it. With hooks the split already exists: the hook is the container. An extra wrapper component adds a layer without adding behaviour.

```tsx
// No
function LibraryContainer({ steamId }: { steamId: string }) {
  const query = useOwnedGames(steamId)
  return <LibraryView query={query} />
}

// Yes
function Library({ steamId }: { steamId: string }) {
  const { data: games } = useOwnedGames(steamId)
  // render
}
```

Keeping display components free of data fetching is still good when they are reused with different data sources; pass the data in as props in that case.

---

## 7. Reusability and abstraction

### 7.1 The rule of three

**Should:** Don't extract shared code on the second copy. Wait for the **third**.

Two copies of similar code don't show which parts really vary. By the third, you can see the real shape, and the shared component or hook you extract will fit. Extracting too early tends to produce an abstraction full of flags and special cases, and a wrong abstraction is usually harder to undo than a little duplication.

Once extracted, the code follows [Where shared code lives](#22-where-shared-code-lives): it stays in its feature until a second feature uses it.

### 7.2 Wrappers and abstraction layers

**Should:** Only wrap a library or add an abstraction layer when the wrapper adds real behaviour: retries, error mapping, auth headers, logging, a domain-shaped API. Don't wrap a library just so it could be swapped out one day.

```ts
// No: a pass-through that only renames fetch
export function httpGet(url: string) {
  return fetch(url)
}

// Yes: adds behaviour every caller would otherwise repeat
export async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url)
  if (response.status === 401) throw new AuthError()
  if (!response.ok) throw new ApiError(response.status, url)
  // Trusted backends only: untrusted third-party data is parsed with Zod instead (see 10.3).
  return response.json() as Promise<T>
}
```

### 7.3 Speculative flexibility

The YAGNI rule from [section 1.2](#12-build-only-what-is-needed-yagni) applies to shared code too: a shared component gets a new prop when a real caller needs it, or when the need is already known and documented.

---

## 8. State management

Pick the simplest tool that holds the state where it is needed. Move up the ladder only when the step below stops working.

| State | Tool |
| --- | --- |
| Used by one component | `useState` (or `useReducer` for several related values) |
| Shared by a subtree | Context + a custom hook |
| Large, app-wide or undoable client state | Zustand |
| Data from a server | TanStack Query (or a Server Component in Next.js) |
| In the URL (filters, tabs, pagination) | The router's search params |

### 8.1 Local state first

**Should:** Start with `useState` in the component that uses the state, and lift it only when another component needs it.

**Should:** Use the functional form when the next state depends on the previous one. It always works from the latest state, even when several updates happen in one event.

```ts
setItems((prev) => [...prev, newItem])
```

### 8.2 Context behind a custom hook

**Should:** Don't export a context object for components to use directly. Wrap it in a provider and a `useX()` hook that throws when used outside the provider, so a missing provider fails loudly instead of silently returning the default value.

```tsx
import { createContext, useContext, useState, type ReactNode } from 'react'

interface ThemeContextValue {
  theme: 'light' | 'dark'
  toggleTheme: () => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<'light' | 'dark'>('light')
  const toggleTheme = () => setTheme((t) => (t === 'light' ? 'dark' : 'light'))

  return <ThemeContext value={{ theme, toggleTheme }}>{children}</ThemeContext>
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme must be used within a ThemeProvider')
  return context
}
```

React 19 renders a context directly as its provider (`<ThemeContext value={…}>`); on React 18, use `<ThemeContext.Provider value={…}>`. React Compiler memoizes the `value` object, so you don't need `useMemo` here.

**Must:** If a provider holds state created by a custom hook, call that hook **once**, inside the provider. Components read it through `useX()`. Calling the underlying hook again in a component creates a second, separate copy of the state.

### 8.3 Zustand for large client state

**Should:** Use Zustand when client state is shared widely, updated from many places, or needs undo/redo. Define the actions inside the store and update immutably.

```ts
import { create } from 'zustand'

interface CartState {
  items: CartItem[]
  add: (item: CartItem) => void
  remove: (id: string) => void
}

export const useCartStore = create<CartState>()((set) => ({
  items: [],
  add: (item) => set((state) => ({ items: [...state.items, item] })),
  remove: (id) => set((state) => ({ items: state.items.filter((i) => i.id !== id) })),
}))

// Select only what the component needs, so it re-renders only when that changes
const itemCount = useCartStore((state) => state.items.length)
```

**Should:** Don't copy server data into Zustand or Context. TanStack Query already caches it and keeps it fresh; a second copy goes stale.

### 8.4 TanStack Query for server data

**Should:** In client components, fetch and cache server data with TanStack Query, not with `useEffect` and `useState`. (Next.js Server Components fetch directly on the server; see [13.1](#131-server-components-by-default).) It handles caching, request deduplication, refetching, loading and error state, and out-of-order responses, which hand-written effects often get wrong.

**Should:** Wrap each query in a feature hook, so components don't repeat query keys and fetch functions.

```ts
// features/library/hooks/useOwnedGames.ts
import { useQuery, type UseQueryResult } from '@tanstack/react-query'
import { getOwnedGames } from '../api'
import type { Game } from '../types'

export function useOwnedGames(steamId: string): UseQueryResult<Game[]> {
  return useQuery({
    queryKey: ['owned-games', steamId],
    queryFn: () => getOwnedGames(steamId),
  })
}
```

**Should:** Use `useMutation` for writes, and invalidate the affected queries when a mutation succeeds.

---

## 9. Hooks and effects

### 9.1 Rules of Hooks

**Must:** The `eslint-plugin-react-hooks` rules are on, with `rules-of-hooks` as an error. Call hooks only at the top level of components and custom hooks, never inside conditions, loops or callbacks. (React 19's `use` API is the one exception: it can be called conditionally.)

### 9.2 React Compiler

**Must:** Enable React Compiler. It needs `babel-plugin-react-compiler` installed; in Next.js, set `reactCompiler: true` in `next.config` (under `experimental` before Next.js 16), and in Vite, add the plugin through `@vitejs/plugin-react`'s Babel options. The compiler memoizes components and values automatically.

**Should:** In new code, don't add `useMemo`, `useCallback` or `React.memo` by hand. The compiler handles most cases, and manual memoization is extra code that can go stale. Keep them for cases that need precise control, such as a measured performance problem or a value that must stay stable as an effect dependency, and add a comment saying why.

**Must:** Follow the Rules of React: render must be pure, and props and state must never be mutated. When the compiler detects a violation, it skips that component; it can't detect every violation, and an undetected one can cause bugs. The React Compiler lint rules flag many of them.

### 9.3 Effects are for external systems

**Should:** Use `useEffect` only to sync with something outside React: timers, subscriptions, browser APIs, a third-party widget. Not for:

- Fetching data → TanStack Query.
- Calculating values from props or state → calculate during render ([5.6](#56-derive-values-during-render)).
- Reacting to a user event → do it in the event handler.

**Must:** If an effect starts something, its cleanup stops it: clear timers, unsubscribe, abort requests.

```ts
export function useDebounce<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs)
    return () => clearTimeout(timer)
  }, [value, delayMs])

  return debounced
}
```

### 9.4 Custom hooks

**Should:** Move logic out of components into custom hooks, so components describe the UI and hooks own the behaviour.

**Should:** Make reusable hooks generic and typed (`useDebounce<T>`), and return an object (`{ data, error }`) rather than a tuple when there are more than two values.

---

## 10. Data, validation and environment

### 10.1 One place for network calls

**Should:** Components don't call `fetch` directly. Each feature has an `api.ts` with typed functions, and hooks call those functions.

**Must:** Check `response.ok` (or the status) on every request and turn failures into errors the UI can act on. `fetch` only rejects on network failures; a 404 or 500 response resolves normally (see the `getJson` example in [7.2](#72-wrappers-and-abstraction-layers)).

### 10.2 Loading, empty and error states

**Recommended:** Every view that loads data handles all three states: loading, empty (the request worked but returned nothing), and error. A blank screen leaves the user unsure whether to wait, retry or give up.

```tsx
export function LibraryList({ steamId }: { steamId: string }) {
  const { data: games, isPending, isError, refetch } = useOwnedGames(steamId)

  if (isPending) return <p>Loading your library…</p>
  if (isError) {
    return (
      <p>
        Couldn't load your library.{' '}
        <button type="button" onClick={() => refetch()}>Try again</button>
      </p>
    )
  }
  if (games.length === 0) return <p>No games found for this account.</p>

  return (
    <ul>
      {games.map((game) => (
        <li key={game.id}>{game.name}</li>
      ))}
    </ul>
  )
}
```

### 10.3 Validating external data

**Must:** Validate data from untrusted third parties (external APIs, webhooks, anything you don't control) with a Zod schema at the point it enters the app. TypeScript types disappear at runtime, so a third-party API that changes its response would otherwise break the app far from the cause.

Data from your own backend, with types shared end to end, is usually trusted without runtime validation.

```ts
import { z } from 'zod'

const steamGameSchema = z.object({
  appid: z.number(),
  name: z.string(),
  playtime_forever: z.number(),
})

const ownedGamesSchema = z.object({
  response: z.object({ games: z.array(steamGameSchema).default([]) }),
})

export type SteamGame = z.infer<typeof steamGameSchema>

export async function fetchOwnedGames(url: string): Promise<SteamGame[]> {
  const json: unknown = await getJson(url)
  return ownedGamesSchema.parse(json).response.games
}
```

### 10.4 Environment variables and secrets

**Must:** Secrets (API keys, passwords, tokens) never appear in client code. Only variables with the public prefix (`NEXT_PUBLIC_` in Next.js, `VITE_` in Vite) may be used in the browser, and those are visible to anyone who opens the app.

**Must:** Validate environment variables with Zod in one module per side (server and client), so a missing variable fails with a clear message as soon as that module loads, instead of failing later somewhere else.

```ts
// src/env.server.ts
import 'server-only'
import { z } from 'zod'

export const serverEnv = z
  .object({
    STEAM_API_KEY: z.string().min(1),
    DATABASE_URL: z.string().url(),
  })
  .parse(process.env)
```

The `server-only` import makes the Next.js build fail if a client component imports this file.

On the client in Next.js, read each public variable by its full name (`process.env.NEXT_PUBLIC_API_URL`). Next.js only inlines variables written out in full, so passing the whole `process.env` to Zod doesn't work in the browser. In Vite, `import.meta.env` can be parsed as a whole.

---

## 11. Forms

**Should:** Build forms that have several fields or validation with React Hook Form, and validate them with Zod through `@hookform/resolvers/zod`. The schema is the single source of truth for both the validation rules and the form's TypeScript type. A single input with no validation, such as a search box, doesn't need a form library.

```tsx
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

const checklistSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().max(500, 'Keep it under 500 characters'),
})

type ChecklistForm = z.infer<typeof checklistSchema>

export function CreateChecklistForm({ onCreate }: { onCreate: (values: ChecklistForm) => void }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ChecklistForm>({ resolver: zodResolver(checklistSchema) })

  return (
    <form onSubmit={handleSubmit(onCreate)}>
      <label htmlFor="title">Title</label>
      <input
        id="title"
        {...register('title')}
        aria-invalid={errors.title ? true : undefined}
        aria-describedby={errors.title ? 'title-error' : undefined}
      />
      {errors.title && <p id="title-error">{errors.title.message}</p>}

      <label htmlFor="description">Description</label>
      <textarea id="description" {...register('description')} />

      <button type="submit">Create</button>
    </form>
  )
}
```

**Should:** Share the same schema with the server when the form posts to your own API, so client and server validate identically.

---

## 12. Localisation

All user-facing text goes through react-i18next from the start, and dates and numbers are formatted for the user's locale.

> Examples elsewhere in this guide use plain English strings to stay short. In real code, those strings go through `t()`.

### 12.1 Every user-facing string goes through `t()`

**Must:** Use react-i18next for every string a user can see or hear: text, button labels, `aria-label`, `alt` text, placeholders, error and validation messages. Do it from day one, even before a second language is planned. Retrofitting means hunting down every hard-coded string later.

```tsx
import { useTranslation } from 'react-i18next'

// No
<button type="button" aria-label="Close dialog" onClick={onClose} />

// Yes
export function CloseButton({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation()
  return <button type="button" aria-label={t('common.closeDialog')} onClick={onClose} />
}
```

Zod schemas and other code outside components can store translation keys as messages and translate them where they are displayed.

### 12.2 Interpolation and plurals, not concatenation

**Must:** Build sentences with interpolation and i18next plurals, never by joining strings. Word order and plural rules differ between languages, so a sentence glued together in code can't be translated correctly.

```tsx
// No
<p>{'You own ' + count + ' games'}</p>
```

```tsx
// Yes
<p>{t('library.gameCount', { count })}</p>
```

```json
{
  "library": {
    "gameCount_one": "You own {{count}} game",
    "gameCount_other": "You own {{count}} games"
  }
}
```

### 12.3 Dates with a date library, numbers with `Intl`

**Must:** Never build date, number or currency strings by hand. Format dates with a date library (such as date-fns) using the user's locale, and numbers and currency with `Intl.NumberFormat`.

```ts
import { format, type Locale } from 'date-fns'
import { de, enGB } from 'date-fns/locale'

function getDateLocale(language: string): Locale {
  return language.startsWith('de') ? de : enGB
}

export function formatDate(date: Date, language: string): string {
  return format(date, 'PP', { locale: getDateLocale(language) })
}

export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language, { style: 'currency', currency }).format(amount)
}
```

Use the language from i18next (`i18n.language`), so text and formatting always match.

---

## 13. Next.js

### 13.1 Server Components by default

**Must:** Components are Server Components unless they need something only a client component has: state, effects, event handlers, context, or browser APIs. Server Components can fetch data on the server, their code is not sent to the browser, and they can use secrets safely.

**Must:** Put `'use client'` on the smallest interactive part (the button, form, filter or chart), not on the page. Everything a client component imports also becomes client code, so a directive on a page turns the whole page into client JavaScript. A Server Component can still appear inside a client component when it is passed as `children`.

```tsx
// app/library/page.tsx: Server Component, fetches on the server
import { getLibrary } from '@/features/library/api.server'
import { LibraryFilter } from '@/features/library/components/LibraryFilter'

export default async function LibraryPage() {
  const games = await getLibrary()
  return (
    <main>
      <h1>Library</h1>
      <LibraryFilter games={games} />
    </main>
  )
}
```

```tsx
// features/library/components/LibraryFilter.tsx: only the interactive leaf is a client component
'use client'

import { useState } from 'react'

export function LibraryFilter({ games }: { games: Game[] }) {
  const [query, setQuery] = useState('')
  const visible = games.filter((g) => g.name.toLowerCase().includes(query.toLowerCase()))
  // ...
}
```

**Should:** Use TanStack Query in client components for server data that changes after the page loads: polling, mutations, infinite lists, optimistic updates. The first load can still come from the server.

### 13.2 Hydration safety

**Must:** In client components, don't read browser-only or changing values during render. Next.js also renders client components on the server for the first load, and the browser then "hydrates" that HTML, so both renders must produce the same output. Unsafe during render: `window`, `document`, `localStorage`, `navigator`, `typeof window !== 'undefined'` checks, the current time (`Date.now()`, `new Date()`) and random numbers.

If the outputs differ, React logs a hydration error and re-renders that part in the browser, which costs performance and can cause a visible flash. Server Components don't hydrate, so this applies to client components only (Server Components can't use browser APIs at all).

```tsx
'use client'

// No: localStorage doesn't exist on the server, so this crashes or mismatches
export function Greeting() {
  const name = localStorage.getItem('name')
  return <p>Hello {name}</p>
}
```

```tsx
'use client'

import { useSyncExternalStore } from 'react'

function subscribe(onChange: () => void): () => void {
  window.addEventListener('storage', onChange)
  return () => window.removeEventListener('storage', onChange)
}

// Yes: the server snapshot (null) is used on the server and during hydration
export function Greeting() {
  const name = useSyncExternalStore(subscribe, () => localStorage.getItem('name'), () => null)
  return <p>Hello {name ?? 'there'}</p>
}
```

For times like "5 minutes ago", pass the timestamp from the server and format it in a client component after hydration. For a widget that can only run in a browser (a map, a canvas editor), load it with `next/dynamic` and `ssr: false` from a client component.

### 13.3 Routes and server code

**Should:** Use the App Router: routes in `app/`, dynamic segments as `[param]` folders, API endpoints as `app/api/<name>/route.ts`.

**Must:** Any call that needs a secret runs on the server: in a Server Component, a route handler or a server action. Validate input at that boundary and return a consistent error shape with the right HTTP status.

**Should:** Import through the `@/` path alias instead of long relative paths.

### 13.4 Check the installed version

**Should:** Next.js changes its APIs between major versions. Before writing Next.js code, check the documentation for the version in `package.json` and heed deprecation notices.

---

## 14. Routing outside Next.js

**Should:** Use TanStack Router for React apps that don't use Next.js. Its routes, params and search params are fully typed, so a broken link or a wrong param is a type error instead of a runtime bug.

**Should:** Keep filters, tabs and pagination in typed search params, so the state survives a refresh and can be shared as a link.

**Should:** Use file-based routes with lazy loading for route components, so each route's code loads only when it is visited.

---

## 15. Styling

These are recommendations, not rules. Each project can choose its own approach and record it in its documentation.

**Recommended:** Tailwind CSS with design tokens defined in the theme (in Tailwind v4, the `@theme` block of the main CSS file). Use semantic token names (`bg-surface`, `text-muted`) in components rather than raw palette colours (`bg-gray-100`), so theming and dark mode keep working.

**Recommended:** For complex interactive widgets (dialogs, menus, popovers, tabs, comboboxes), use an unstyled component library that works with Tailwind, such as React Aria Components, Radix Primitives or Headless UI. They handle focus management, keyboard support and ARIA attributes, and leave the look to you. Pick one per project.

**Recommended:** Use native HTML elements (`<button>`, `<select>`, `<input>`, `<dialog>`) for simple controls before reaching for a library.

**Recommended:** One icon set per project.

---

## 16. Accessibility

These rules cover the basics that catch the most common problems: semantics, labels, keyboard and contrast.

### 16.1 Semantic HTML

**Must:** Use the element that matches the job: `<button>` for actions, `<a href>` for navigation, `<ul>`/`<li>` for lists, `<table>` for tabular data. A clickable `<div>` has no keyboard support and is invisible to screen readers as a control.

**Should:** Give every `<button>` an explicit `type`. A button's default type is `submit`, so an untyped button inside a form submits it.

**Should:** Use landmarks (`<header>`, `<nav>`, `<main>`, `<footer>`) and one `<h1>` per page, with headings in order.

### 16.2 Labels and text alternatives

**Must:** Every form control has a label. Use a visible `<label>` linked with `htmlFor`/`id` (with `useId()` in reusable components); use `aria-label` only where a visible label isn't practical, such as a search box next to a Search button. A placeholder is not a label.

**Must:** Every icon-only button has an accessible name (`aria-label` or visually hidden text).

**Must:** Meaningful images have `alt` text; decorative images have `alt=""`.

```tsx
<button type="button" aria-label="Close dialog" onClick={onClose}>
  <XIcon aria-hidden="true" />
</button>
```

### 16.3 Keyboard

**Must:** Everything you can do with a mouse, you can do with a keyboard, in a sensible order.

**Must:** Focus is always visible. Never remove the focus outline without providing a replacement.

**Should:** Keyboard shortcuts don't fire while the user is typing in an input, select or textarea.

### 16.4 Contrast and colour

**Must:** Text contrast is at least 4.5:1 against its background (3:1 for large text and for icons or borders that carry meaning).

**Must:** Never use colour alone to convey meaning. Pair it with text, an icon or a pattern ("Error: …", not just a red border).

---

## 17. Error handling

### 17.1 Error boundaries per route or feature

**Must:** Every route, and every feature that can fail on its own (an editor, a chart, a third-party widget), has an error boundary. A rendering error in one part then shows a fallback there instead of a blank page.

- **Next.js:** an `error.tsx` file in each route segment that needs one.
- **TanStack Router:** an `errorComponent` on the route.
- **Elsewhere:** a class error boundary component, or the `react-error-boundary` package, around the feature.

Error boundaries only catch errors thrown while rendering. Errors in event handlers and async code don't reach them, so those are handled where they happen (see the next rule).

```tsx
// app/library/error.tsx
'use client'

export default function LibraryError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div role="alert">
      <p>Your library couldn't be displayed.</p>
      <button type="button" onClick={reset}>Try again</button>
    </div>
  )
}
```

### 17.2 Tell the user when something fails

**Must:** When an error stops something the user asked for, the user sees a message that says what failed and, where possible, what they can do next (retry, check their input, sign in again). Logging to the console alone is not handling it. Errors the code fully recovers from, such as a retry that succeeds or a request aborted on purpose, need no message, but never swallow an error with an empty `catch`.

**Must:** Catch errors as `unknown` and narrow them before reading properties (see [3.2](#32-no-any)).

**Should:** Map technical errors to messages a user understands. "Couldn't save your checklist. Check your connection and try again." is better than "TypeError: Failed to fetch".

---

## 18. Security

React escapes text rendered in JSX: a string is shown as text, never run as HTML. That prevents most cross-site scripting (XSS). These rules cover the places where that protection doesn't reach.

### 18.1 Secrets and sessions

**Must:** Never put secrets in client code (see [10.4](#104-environment-variables-and-secrets)). A check that runs in the browser, such as comparing a password in a component, is not authentication: anyone can read or bypass it.

**Should:** Keep session and refresh tokens in cookies set by the server with `HttpOnly`, `Secure` and `SameSite` (`Lax` or `Strict`), not in `localStorage` or `sessionStorage`. Any script on the page can read `localStorage`, so a single XSS bug leaks every token stored there; JavaScript can't read an `HttpOnly` cookie at all.

Cookies are sent with requests automatically, so state-changing requests need protection against cross-site request forgery (CSRF). `SameSite=Lax` or `Strict` covers most cases, and Next.js Server Actions also compare the request's `Origin` and `Host` headers.

### 18.2 Untrusted content

**Must:** Use `dangerouslySetInnerHTML` only with HTML you generated yourself or sanitized against an allowlist (for example with `sanitize-html` or DOMPurify). Never render raw HTML from users or third parties.

**Must:** Only allow `http:` and `https:` URLs from users or third parties in `href`, `src` and similar attributes. JSX escaping doesn't check a URL's scheme: a `javascript:` URL runs code when clicked, and `data:` URLs can carry content you didn't intend to show. React 19 blocks `javascript:` URLs in attributes like `href`, but earlier versions only log a warning, and other schemes aren't covered.

```ts
export function toSafeUrl(value: string): string | undefined {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : undefined
  } catch {
    // Not an absolute URL, so it can't be a link to show.
    return undefined
  }
}
```

```tsx
<a href={toSafeUrl(profile.website)}>Website</a>
```

**Must:** Never use `eval`, `new Function`, or a string argument to `setTimeout` or `setInterval`. They run text as code, so any user data that reaches them can run in the page. ESLint's `no-eval`, `no-implied-eval` and `no-new-func` rules catch them.

### 18.3 Server boundaries

**Must:** Validate all input on the server, even when the client already validated it. Client validation is for user experience; server validation is for safety.

**Must:** Check authentication and permissions inside every Next.js Server Action and route handler. A Server Action is a public HTTP endpoint: anyone can call it directly with any arguments, so hiding the button that calls it protects nothing.

```ts
'use server'

export async function deleteChecklist(checklistId: string): Promise<void> {
  const session = await getSession()
  if (!session) throw new Error('Not signed in')

  const checklist = await db.checklist.findUnique({ where: { id: checklistId } })
  if (!checklist || checklist.ownerId !== session.userId) throw new Error('Not allowed')

  await db.checklist.delete({ where: { id: checklistId } })
}
```

**Must:** Pass client components only the fields they need. Props sent from a Server Component to a client component are serialized into the page, where anyone can read them, even fields the component never displays.

```tsx
// No: the whole user record, including email and password hash, ends up in the page
<ProfileCard user={user} />
```

```tsx
// Yes
<ProfileCard name={user.name} avatarUrl={user.avatarUrl} />
```

Keep modules that read from the database or use secrets behind `import 'server-only'`, so a client component can't import them by accident.

### 18.4 Redirects

**Must:** Only redirect to your own origin or to an allowlist of hosts. A redirect target read from the URL (`/login?next=…`) can otherwise send users from your domain to a phishing site.

Check the target with the URL parser, not string checks. Browsers read `/\host` as `//host` and strip tabs and newlines, so `/\t/evil.com` becomes `//evil.com` and passes a check for a leading `//`.

```ts
export function safeRedirectPath(next: string | null): string {
  if (!next?.startsWith('/')) return '/'
  const placeholder = 'https://placeholder.invalid'
  try {
    const url = new URL(next, placeholder)
    return url.origin === placeholder ? `${url.pathname}${url.search}${url.hash}` : '/'
  } catch {
    // Not a URL a browser could follow, so there is nowhere safe to send the user but home.
    return '/'
  }
}
```

---

## 19. Performance

React Compiler reduces unnecessary re-renders. These rules cover what it doesn't: how much code ships and how fast the page loads.

### 19.1 Measure first

**Should:** Measure before optimizing, with the React DevTools Profiler, Lighthouse or the browser's performance panel. Optimize what the measurement shows, and note what changed.

### 19.2 Load less code up front

**Should:** Lazy-load heavy libraries (charts, editors, maps) and route components, so they download only when the user needs them.

```tsx
import { lazy, Suspense } from 'react'

const RevenueChart = lazy(() =>
  import('./RevenueChart').then((m) => ({ default: m.RevenueChart })),
)

export function Dashboard() {
  return (
    <Suspense fallback={<p>Loading chart…</p>}>
      <RevenueChart />
    </Suspense>
  )
}
```

In Next.js, use `next/dynamic` for the same purpose.

**Should:** Run CPU-heavy work (large calculations, parsing big files) in a Web Worker so it doesn't freeze the UI.

### 19.3 Images

**Should:** Use `next/image` in Next.js. Elsewhere, give every `<img>` explicit `width` and `height` (so the layout doesn't jump) and `loading="lazy"` for images below the fold.

### 19.4 Bundle-size budget

**Must:** Each app sets a bundle-size budget, checked automatically (for example with `size-limit` in CI). If a change needs more, raise the budget in the same change and note why.

---

## 20. Memory safety

The memory problems most React apps run into are leaks: work that keeps running, or data that keeps growing, after the component that needed it is gone. Cleaning up in effects is a Must (see [Effects are for external systems](#93-effects-are-for-external-systems)). The rules here are recommendations.

### 20.1 Cancel requests that are no longer needed

**Recommended:** Cancel in-flight requests when the component that started them unmounts or the input changes. TanStack Query passes an `AbortSignal` to every query function; forward it to `fetch`, and the request is cancelled when the query is no longer used.

```ts
export function useOwnedGames(steamId: string): UseQueryResult<Game[]> {
  return useQuery({
    queryKey: ['owned-games', steamId],
    queryFn: ({ signal }) => getOwnedGames(steamId, { signal }),
  })
}

export async function getOwnedGames(steamId: string, options: { signal?: AbortSignal }): Promise<Game[]> {
  const response = await fetch(`/api/owned-games?steamId=${encodeURIComponent(steamId)}`, { signal: options.signal })
  // ...
}
```

The same `AbortController` pattern removes event listeners in one call:

```ts
useEffect(() => {
  const controller = new AbortController()
  window.addEventListener('resize', handleResize, { signal: controller.signal })
  window.addEventListener('scroll', handleScroll, { signal: controller.signal })
  return () => controller.abort()
}, [handleResize, handleScroll])
```

### 20.2 Release what you create

**Recommended:** Anything that holds memory outside React needs a matching release, usually in an effect's cleanup:

| Created with | Released with |
| --- | --- |
| `URL.createObjectURL()` | `URL.revokeObjectURL()` |
| `new Worker()` | `worker.terminate()` |
| `new ResizeObserver()` / `IntersectionObserver()` | `observer.disconnect()` |
| `setInterval()` / `setTimeout()` | `clearInterval()` / `clearTimeout()` |
| A subscription (`subscribe()`) | The returned unsubscribe function |

### 20.3 Limit caches and growing collections

**Recommended:** Give every module-level cache, `Map` or array that grows over time a size limit or an expiry. Module-level data lives as long as the page, so an unbounded cache in a long-lived screen grows until the tab slows down.

```ts
const MAX_THUMBNAILS = 100
const thumbnailCache = new Map<string, string>()

export function cacheThumbnail(key: string, url: string): void {
  // Re-adding a key moves it to the newest end, so eviction always drops the least recently written entry.
  thumbnailCache.delete(key)
  if (thumbnailCache.size >= MAX_THUMBNAILS) {
    const oldestKey = thumbnailCache.keys().next().value
    if (oldestKey !== undefined) thumbnailCache.delete(oldestKey)
  }
  thumbnailCache.set(key, url)
}
```

Server data belongs in TanStack Query, which already removes unused entries after `gcTime`.

### 20.4 Checking for leaks

**Should:** When a leak is suspected (a screen gets slower the longer it stays open, or memory keeps rising), confirm it in the browser's Memory panel: take a heap snapshot, use the screen, close it, take another, and compare what is still retained. No routine leak checks are required.

---

## 21. Testing

**Tools:** Vitest, React Testing Library, `@testing-library/user-event`, and `@testing-library/jest-dom` for DOM matchers.

### 21.1 What must be tested

**Must:** Logic is tested: pure functions, data transforms, stores, Zod schemas with real rules, and custom hooks that contain logic. Code that adds or changes logic comes with new or updated tests.

**Recommended:** Components are tested where the behaviour matters to the user: forms, flows with several steps, conditional rendering, accessibility of interactive widgets.

### 21.2 Test-driven development

**Should:** A bug fix starts with a test that reproduces the bug. Watch it fail, then fix the code and watch it pass. The test proves the fix works and stops the bug from coming back.

```ts
// Bug: a 0-minute playtime showed as "NaN hours"
test('shows 0 hours for a game that was never played', () => {
  expect(formatPlaytime(0)).toBe('0 hours')
})
```

**Recommended:** For logic (pure functions, reducers, hooks with clear inputs and outputs), write the test first: one small failing test, the least code that makes it pass, then tidy up, and repeat. It forces you to design the interface from the caller's side before the implementation exists. Whether a test came first can't be seen in the finished code, so this stays a recommendation.

### 21.3 Test through the interface

**Should:** Test what the module promises its callers, not how it works inside. A test that has to change when the implementation changes, but the behaviour doesn't, is testing the wrong thing.

```ts
import { describe, expect, test } from 'vitest'
import { discountedTotal } from './pricing'

describe('discountedTotal', () => {
  test('applies 10% off', () => {
    expect(discountedTotal({ total: 200 })).toBe(180)
  })
})
```

**Should:** In component tests, find elements the way users do: by role and accessible name (`getByRole('button', { name: 'Create' })`), then by label or text. Use `data-testid` only when there is no accessible way to find an element.

```tsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { CreateChecklistForm } from './CreateChecklistForm'

test('shows an error when the title is empty', async () => {
  const user = userEvent.setup()
  render(<CreateChecklistForm onCreate={vi.fn()} />)

  await user.click(screen.getByRole('button', { name: 'Create' }))

  expect(await screen.findByText('Title is required')).toBeInTheDocument()
})
```

**Should:** Test custom hooks with `renderHook` from React Testing Library.

### 21.4 Mock at the network boundary

**Should:** When a test involves server data, mock the network, not your own modules. Use Mock Service Worker (MSW) to answer HTTP requests, so the test still runs your real fetch helpers, query hooks, Zod parsing and error handling.

Mocking your own `api.ts` with `vi.mock` skips exactly the code most likely to break, and ties the test to file paths and function names.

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
// test/setup.ts (registered in the Vitest config's setupFiles)
import { afterAll, afterEach, beforeAll } from 'vitest'
import { server } from './server'

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())
```

```tsx
// A single test overrides the default answer to cover the error state
test('offers a retry when the library fails to load', async () => {
  server.use(http.get('http://localhost/api/owned-games', () => new HttpResponse(null, { status: 500 })))
  renderWithProviders(<LibraryList steamId="123" />)
  expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument()
})
```

`renderWithProviders` is a small test helper that renders the component inside a fresh `QueryClientProvider` (with retries turned off, so error states show immediately). Node's `fetch` needs absolute URLs, so take the API base URL from config and point it at `http://localhost` in tests. `onUnhandledRequest: 'error'` makes any request without a handler error out instead of reaching the real network.

### 21.5 Test names describe behaviour

**Should:** Name a test after what the user or caller observes, not after the function or the implementation. A failing test's name should tell you what broke without opening the file.

```ts
// No
test('handleSubmit works')
test('calls setError')

// Yes
test('shows an error when the title is empty')
test('keeps the cart after the session expires')
```

### 21.6 Deterministic tests

**Must:** Tests give the same result every run. Inject time, randomness and network (see [1.5](#15-testable-by-design)) instead of relying on the real ones.

### 21.7 No large snapshot tests

**Should:** Don't snapshot rendered components. A component snapshot breaks on every markup change, is easy to update without reading, and doesn't say what behaviour matters. Assert on what the user sees instead (text, roles, states).

Small inline snapshots of a pure function's output (`toMatchInlineSnapshot()` on a formatted string or a small object) are fine.

### 21.8 No coverage percentage target

**Should:** Don't set a coverage percentage as a goal. A number invites tests that run lines without checking anything. The standard is [What must be tested](#211-what-must-be-tested); coverage reports are useful for spotting logic that has no tests, not as a score.

---

## 22. Readability

Code is read far more often than it is written. These rules make it easy to follow for someone who has never seen it before.

### 22.1 Conditionals: early returns, no nested ternaries

**Should:** Handle special cases first with early returns, so the main path reads straight down without nesting.

**Must:** No nested ternaries, in JSX or anywhere else (ESLint's `no-nested-ternary` rule). A single ternary is fine; anything more becomes an early return, a variable or a small component.

```tsx
// No
return isPending ? <Spinner /> : isError ? <ErrorMessage /> : games.length === 0 ? <Empty /> : <GameList games={games} />

// Yes
if (isPending) return <Spinner />
if (isError) return <ErrorMessage />
if (games.length === 0) return <Empty />
return <GameList games={games} />
```

### 22.2 Naming

**Should:** Booleans start with `is`, `has`, `should` or `can`, so they read as a yes/no question.

```ts
// No
const open = true
const admin = user.role === 'admin'

// Yes
const isOpen = true
const isAdmin = user.role === 'admin'
const hasUnsavedChanges = draft !== saved
const canPublish = isAdmin && !hasUnsavedChanges
```

**Should:** Functions that handle an event are named `handleX`; props that receive an event handler are named `onX`.

```tsx
export function SaveBar({ onSave }: { onSave: () => void }) {
  function handleClick() {
    trackSaveClick()
    onSave()
  }
  return <button type="button" onClick={handleClick}>Save</button>
}
```

**Should:** Use full, descriptive names. Abbreviate only where the short form is universally understood: `id`, `url`, `api` (and compounds like `userId`, `apiUrl`). Established React names such as `props` and `ref` are words in their own right.

```ts
// No
const usr = getUsr(req)
const btnCfg = { lbl: 'Save' }
const e = event.target

// Yes
const user = getUser(request)
const buttonConfig = { label: 'Save' }
const target = event.target
```

### 22.3 Parameters

**Should:** A function with more than **3** parameters takes a single options object instead. Named properties can't be passed in the wrong order, and adding one later doesn't break callers.

```ts
// No
createInvoice(customerId, items, 'EUR', true, dueDate)

// Yes
createInvoice({ customerId, items, currency: 'EUR', sendEmail: true, dueDate })
```

### 22.4 Comments

**Should:** Names say *what* code does; comments say *why*. Write a comment only for something the code can't express: an API quirk, an external constraint, a non-obvious trade-off. Don't restate the next line.

```ts
// No: restates the code
// Set loading to true
setLoading(true)

// Yes: explains a reason the code can't show
// For private profiles the Steam API returns 200 with an empty `response` object, not an error status.
if (!body.response.games) throw new PrivateProfileError()
```

**Should:** Replace magic strings and numbers with named constants (`const POLL_INTERVAL_MS = 2000`).

**Should:** Use the project's domain terms consistently in code and UI text. If a project keeps a glossary, use its words.

### 22.5 Imports

**Must:** Imports are sorted automatically, not by hand, with a Prettier plugin (such as `@ianvs/prettier-plugin-sort-imports`) or an ESLint rule (such as `eslint-plugin-simple-import-sort`). Each project configures one.

### 22.6 Formatting

**Must:** Each project has a Prettier config, and all code is formatted with it. These guidelines don't prescribe quotes, semicolons or line width; the project's config decides.

**Should:** Format only the files you change, so diffs show real changes.

### 22.7 Linting

**Must:** ESLint (flat config) with at least `@eslint/js` recommended, `typescript-eslint` recommended, and `eslint-plugin-react-hooks` recommended (version 6 or later, whose recommended config includes rules based on React Compiler). Next.js apps add `eslint-config-next`. Lint warnings are fixed, not ignored.

```js
// eslint.config.js (Vite app)
import js from '@eslint/js'
import { defineConfig, globalIgnores } from 'eslint/config'
import reactHooks from 'eslint-plugin-react-hooks'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, tseslint.configs.recommended, reactHooks.configs.flat.recommended],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-floating-promises': 'error',
      'no-nested-ternary': 'error',
    },
  },
])
```

`parserOptions.projectService` turns on type-aware linting, which `no-floating-promises` needs. `no-explicit-any` is already an error in the recommended config; it is listed to make the rule visible. Also add `import/no-cycle` through eslint-plugin-import or eslint-plugin-import-x with its TypeScript resolver, following that plugin's flat-config setup.

**Must:** Every `eslint-disable` comment says why the rule doesn't apply there.

---

## 23. Working with Claude

These rules apply when Claude writes or changes code, and to how a project is set up for it.

### 23.1 Every repo has a CLAUDE.md

**Must:** Each repository has a `CLAUDE.md` at the root with:

- The stack and versions that matter.
- The exact commands: install, dev, lint, typecheck, test, a single test file, build.
- The architecture: what lives where, who owns which state, any import boundaries.
- Project-specific choices this guide leaves open: file naming, styling, component library.
- Which document wins on conflict, for example: `CLAUDE.md` → ADRs → glossary → original spec.

**Must:** Keep `CLAUDE.md` up to date. An outdated instruction (a missing test command, a storage library no longer in use) sends Claude the wrong way. When a change affects something `CLAUDE.md` describes, update it in the same change.

**Must:** One source of truth for agent rules per repository. Don't keep several rule files that contradict each other.

### 23.2 How Claude should work

**Must:** Follow these guidelines and the repository's `CLAUDE.md`. Where they conflict, `CLAUDE.md` wins.

**Must:** Ask before adding a new dependency, and add none the task doesn't need.

**Must:** One task per change. Don't refactor and add a feature in the same change.

**Must:** Don't invent commands. If the project has no test command, say so instead of guessing one.

**Must:** Run lint, typecheck, tests and build before declaring a task done.

**Must:** Check the installed version's docs before writing version-sensitive code (Next.js, TanStack, React Compiler); don't rely on memory of an older API.

**Must:** Don't build features that are planned for later, but don't break the parts of the design they will depend on.

---

## 24. Review checklist

A quick pass before a change is done:

- [ ] Strict TypeScript with `noUncheckedIndexedAccess`, no `any`, no unexplained `eslint-disable`.
- [ ] Every `!` and `as` has a comment; exported functions and hooks declare return types.
- [ ] No floating promises; classes only for error boundaries, errors and class-based SDKs.
- [ ] States that exclude each other are a discriminated union; API shapes converted to domain types at the boundary.
- [ ] Function components with typed props and named exports; no custom HOCs or render-prop components.
- [ ] No state that could be derived; no effect that could be an event handler or a query.
- [ ] No manual `useMemo`/`useCallback`/`React.memo` without a comment saying why.
- [ ] Server data through TanStack Query; untrusted third-party data validated with Zod.
- [ ] No secrets in client code; env vars validated; session tokens in `HttpOnly` cookies.
- [ ] User-supplied URLs and redirect targets checked; every Server Action and route handler checks auth; client components get only the fields they need.
- [ ] Next.js: `'use client'` only on interactive leaves; client components don't read browser-only or changing values during render.
- [ ] Stable list keys.
- [ ] Every user-facing string through `t()`; dates and numbers formatted for the locale.
- [ ] Labels, keyboard access, visible focus, contrast, no colour-only meaning.
- [ ] Error boundary covers the route or feature; errors that stop a user action are shown to the user; no empty `catch`.
- [ ] Logic has tests; tests go through the public interface; bug fixes include a test that failed before the fix.
- [ ] No new prop, option or wrapper without a current or documented need.
- [ ] No nested ternaries; early returns, clear boolean and handler names, options object past 3 parameters.
- [ ] Other features imported through their `index.ts`; no circular imports.
