# Next.js examples

Reference shapes for the rules in [SKILL.md](SKILL.md). Check each API against the installed Next.js version.

## Server page with a client leaf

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
  const visible = games.filter((game) => game.name.toLowerCase().includes(query.toLowerCase()))
  // …
}
```

## Passing only what the client needs

```tsx
<ProfileCard name={user.name} avatarUrl={user.avatarUrl} />
```

`<ProfileCard user={user} />` would serialize the whole record into the page, including fields the card never shows.

## Server-only module

```ts
// features/library/api.server.ts
import 'server-only'
import { serverEnv } from '@/env.server'

export async function getLibrary(): Promise<Game[]> {
  const response = await fetch(`https://api.example.com/library?key=${serverEnv.STEAM_API_KEY}`)
  // …
}
```

## Server Action that checks auth inside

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

## Reading a browser-only value safely

```tsx
'use client'

import { useSyncExternalStore } from 'react'

function subscribe(onChange: () => void): () => void {
  window.addEventListener('storage', onChange)
  return () => window.removeEventListener('storage', onChange)
}

export function Greeting() {
  // The third argument is the server snapshot, used on the server and during hydration
  const name = useSyncExternalStore(subscribe, () => localStorage.getItem('name'), () => null)
  return <p>Hello {name ?? 'there'}</p>
}
```

## Route error boundary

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
