# Design principles

The four ideas behind the React conventions. Reach for this file when deciding whether to extract, wrap, generalise or split something.

When the `codebase-design` skill is available, call the Skill tool with "codebase-design" for the fuller vocabulary of modules, interfaces, depth and seams. This file is the short version, in plain words.

## Keep it simple

Pick the obvious solution over the clever one. If a reader needs an explanation to see why code is correct, rewrite it until they don't.

Trust what the types and the caller already guarantee, and check only what can actually be wrong. Data entering from outside the app (an API, storage, the URL) is checked once, where it enters.

Fix the cause of a problem. A special case added around a bug usually becomes the next bug.

## Build what the caller needs now

Every prop, option and extension point costs reading, branching and testing every day it exists, and the need you guessed at often arrives in a different shape. Add flexibility when the need is real or documented.

```tsx
// Built for an imagined future
<Badge variant="primary" size="md" iconPosition="left" rounded>New</Badge>
```

```tsx
// Built for the one screen that uses it
<Badge>New</Badge>
```

## Small interface, lots behind it

A good module (function, hook, component, feature) gives callers a lot of behaviour for very little they must learn. "Interface" means everything a caller must know: the signature, plus call order, errors that can come back and setup required.

```ts
// Shallow: every caller knows the storage key, the format and the order of steps
declare function readCartRaw(): string | null
declare function parseCart(raw: string): Cart
declare function writeCartRaw(raw: string): void

// Deep: callers learn three things; storage and parsing stay inside
declare function useCart(): {
  items: CartItem[]
  add: (item: CartItem) => void
  remove: (id: string) => void
}
```

When designing an interface, ask whether it can have fewer functions or props, simpler parameters, or more of the work done inside.

### The deletion test

Imagine deleting the module. If its complexity moves into a single caller, it was a pass-through and isn't worth having. If the same complexity would reappear in several callers, it earns its place.

```ts
// Fails the deletion test: it adds a name, not behaviour
export function useAuth() {
  return useAuthContext()
}
```

## Testable by design

Pass dependencies in (services, clocks, random numbers) so tests can supply fixed ones. Return results instead of changing things as a side effect, so one `expect` can check them.

```ts
// Randomness arrives as a parameter; a test passes a fixed function
function pickWinner(players: readonly Player[], random: () => number): Player | undefined {
  return players[Math.floor(random() * players.length)]
}
```

A module that is hard to test through its public interface is usually the wrong shape. Change the shape before reaching past the interface.
