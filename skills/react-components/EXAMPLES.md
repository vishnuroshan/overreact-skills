# React examples

Reference shapes for the patterns in [SKILL.md](SKILL.md). Copy the shape, not the names.

## Contents

- [Component with typed props](#component-with-typed-props)
- [Composition over config props](#composition-over-config-props)
- [Derive during render](#derive-during-render)
- [Context behind a hook](#context-behind-a-hook)
- [Compound component](#compound-component)
- [Zustand store](#zustand-store)
- [Effect with cleanup](#effect-with-cleanup)
- [Feature entry point](#feature-entry-point)
- [Early returns](#early-returns)

## Component with typed props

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

## Composition over config props

```tsx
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

The config-prop version (`<Card title subtitle showFooter footerText onFooterClick />`) needs a new prop for every new layout.

## Derive during render

```tsx
export function TorrentList({ torrents }: { torrents: Torrent[] }) {
  const activeTorrents = torrents.filter((torrent) => torrent.progress < 1)
  return <List items={activeTorrents} />
}
```

A `useState` plus a `useEffect` that copies `torrents.filter(…)` into it creates two sources of truth that can drift apart.

## Context behind a hook

React 19 renders a context as its own provider. On React 18, write `<ThemeContext.Provider value={…}>`.

```tsx
import { createContext, useContext, useState, type ReactNode } from 'react'

interface ThemeContextValue {
  theme: 'light' | 'dark'
  toggleTheme: () => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<'light' | 'dark'>('light')
  const toggleTheme = () => setTheme((current) => (current === 'light' ? 'dark' : 'light'))

  return <ThemeContext value={{ theme, toggleTheme }}>{children}</ThemeContext>
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme must be used within a ThemeProvider')
  return context
}
```

React Compiler memoizes the `value` object.

## Compound component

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

```tsx
<Tabs defaultValue="games">
  <TabList>
    <Tab value="games">Games</Tab>
    <Tab value="friends">Friends</Tab>
  </TabList>
  <TabPanel value="games"><GameList /></TabPanel>
  <TabPanel value="friends"><FriendList /></TabPanel>
</Tabs>
```

This shows the shape. Production tabs need arrow-key navigation and `aria-controls` wiring, which a headless library provides.

## Zustand store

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
  remove: (id) => set((state) => ({ items: state.items.filter((item) => item.id !== id) })),
}))

// Select only what the component needs, so it re-renders only when that changes
const itemCount = useCartStore((state) => state.items.length)
```

## Effect with cleanup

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

One `AbortController` removes several listeners at once:

```ts
useEffect(() => {
  const controller = new AbortController()
  window.addEventListener('resize', handleResize, { signal: controller.signal })
  window.addEventListener('scroll', handleScroll, { signal: controller.signal })
  return () => controller.abort()
}, [handleResize, handleScroll])
```

## Feature entry point

```ts
// features/library/index.ts
export { LibraryList } from './components/LibraryList'
export { useOwnedGames } from './hooks/useOwnedGames'
export type { Game } from './types'
```

```ts
// Another feature imports the folder
import { useOwnedGames, type Game } from '@/features/library'
```

When two features import each other through their `index.ts`, move the shared piece to `shared/` or into the feature that owns it.

## Early returns

```tsx
if (isPending) return <Spinner />
if (isError) return <ErrorMessage onRetry={refetch} />
if (games.length === 0) return <EmptyLibrary />
return <GameList games={games} />
```
