# Data examples

Reference shapes for the rules in [SKILL.md](SKILL.md).

## Contents

- [Fetch helper](#fetch-helper)
- [Query hook with cancellation](#query-hook-with-cancellation)
- [Loading, empty and error](#loading-empty-and-error)
- [Validating third-party data](#validating-third-party-data)
- [Validated environment](#validated-environment)
- [Form with React Hook Form and Zod](#form-with-react-hook-form-and-zod)
- [Bounded cache](#bounded-cache)

## Fetch helper

```ts
export async function getJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init)
  if (response.status === 401) throw new AuthError()
  if (!response.ok) throw new ApiError(response.status, url)
  // Trusted backend only: third-party data is parsed with Zod instead.
  return response.json() as Promise<T>
}
```

## Query hook with cancellation

```ts
// features/library/hooks/useOwnedGames.ts
import { useQuery, type UseQueryResult } from '@tanstack/react-query'
import { getOwnedGames } from '../api'
import type { Game } from '../types'

export function useOwnedGames(steamId: string): UseQueryResult<Game[]> {
  return useQuery({
    queryKey: ['owned-games', steamId],
    queryFn: ({ signal }) => getOwnedGames(steamId, { signal }),
  })
}
```

```ts
// features/library/api.ts
export async function getOwnedGames(steamId: string, options: { signal?: AbortSignal }): Promise<Game[]> {
  return getJson<Game[]>(`/api/owned-games?steamId=${encodeURIComponent(steamId)}`, { signal: options.signal })
}
```

## Loading, empty and error

```tsx
export function LibraryList({ steamId }: { steamId: string }) {
  const { t } = useTranslation()
  const { data: games, isPending, isError, refetch } = useOwnedGames(steamId)

  if (isPending) return <p>{t('library.loading')}</p>
  if (isError) {
    return (
      <p>
        {t('library.loadFailed')}{' '}
        <button type="button" onClick={() => refetch()}>{t('common.tryAgain')}</button>
      </p>
    )
  }
  if (games.length === 0) return <p>{t('library.empty')}</p>

  return (
    <ul>
      {games.map((game) => (
        <li key={game.id}>{game.name}</li>
      ))}
    </ul>
  )
}
```

## Validating third-party data

```ts
import { z } from 'zod'

const steamGameSchema = z.object({
  appid: z.number(),
  name: z.string(),
  playtime_forever: z.number(),
  rtime_last_played: z.number(),
})

const ownedGamesSchema = z.object({
  response: z.object({ games: z.array(steamGameSchema).default([]) }),
})

export async function fetchOwnedGames(url: string): Promise<Game[]> {
  const json: unknown = await getJson(url)
  return ownedGamesSchema.parse(json).response.games.map(toGame)
}
```

## Validated environment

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

```ts
// src/env.client.ts (Next.js): each public variable written out in full, so Next.js can inline it
import { z } from 'zod'

export const clientEnv = z
  .object({ NEXT_PUBLIC_API_URL: z.string().url() })
  .parse({ NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL })
```

In Vite, `import.meta.env` can be parsed as a whole.

## Form with React Hook Form and Zod

```tsx
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

const checklistSchema = z.object({
  title: z.string().min(1, 'checklist.errors.titleRequired'),
  description: z.string().max(500, 'checklist.errors.descriptionTooLong'),
})

type ChecklistForm = z.infer<typeof checklistSchema>

export function CreateChecklistForm({ onCreate }: { onCreate: (values: ChecklistForm) => void }) {
  const { t } = useTranslation()
  const titleId = useId()
  const titleErrorId = useId()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ChecklistForm>({ resolver: zodResolver(checklistSchema) })

  return (
    <form onSubmit={handleSubmit(onCreate)}>
      <label htmlFor={titleId}>{t('checklist.title')}</label>
      <input
        id={titleId}
        {...register('title')}
        aria-invalid={errors.title ? true : undefined}
        aria-describedby={errors.title ? titleErrorId : undefined}
      />
      {errors.title?.message && <p id={titleErrorId}>{t(errors.title.message)}</p>}

      <button type="submit">{t('checklist.create')}</button>
    </form>
  )
}
```

The schema stores translation keys as messages; the component translates them where they are shown.

## Bounded cache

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
