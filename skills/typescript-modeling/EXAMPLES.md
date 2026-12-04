# TypeScript examples

Reference shapes for the rules in [SKILL.md](SKILL.md).

## Discriminated union with an exhaustive switch

```ts
type UploadState =
  | { status: 'idle' }
  | { status: 'uploading'; progress: number }
  | { status: 'done'; fileName: string }
  | { status: 'failed'; reason: string }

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

The loose version (`isUploading: boolean; progress?: number; error?: string; fileName?: string`) allows `isUploading` and `error` at the same time, and every reader must guess which fields exist when.

Request state (pending, error, success) already arrives in this shape from TanStack Query. Use the pattern for your own state: uploads, wizards, game phases, editor modes.

## API shape to domain type

```ts
// What the API sends: snake_case, minutes, Unix seconds
interface SteamGameResponse {
  appid: number
  name: string
  playtime_forever: number
  rtime_last_played: number
}

// What the app uses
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

For data from a third party, parse it with Zod first, then convert. The `frontend-data` skill covers where validation goes.

## `as const` instead of an enum

```ts
export const STATUS = { idle: 'idle', loading: 'loading', done: 'done' } as const
export type Status = (typeof STATUS)[keyof typeof STATUS] // 'idle' | 'loading' | 'done'
```

## Narrowing unknown values

```ts
function getMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong'
}

function hasMessage(value: unknown): value is { message: string } {
  return typeof value === 'object' && value !== null && 'message' in value && typeof value.message === 'string'
}
```

## Narrowing instead of asserting

```ts
const user = users.find((candidate) => candidate.id === id)
if (!user) throw new Error(`Unknown user ${id}`)
```

When a cast is genuinely needed, it carries its reason:

```ts
// Object.keys returns string[] by design; DEFAULT_FILTERS is a literal defined in this file, so these are its exact keys.
const filterKeys = Object.keys(DEFAULT_FILTERS) as Array<keyof typeof DEFAULT_FILTERS>
```

## Index access under `noUncheckedIndexedAccess`

```ts
const first = users[0] // User | undefined
if (!first) return null
return first.name
```

## Return types on exports

```ts
export function useCart(): UseCartResult {
  // …
}

// File-local helper: inferred
function toSearchKey(name: string) {
  return name.trim().toLowerCase()
}
```

## `satisfies`

```ts
return NextResponse.json(
  { success: false, error: 'INVALID_INPUT' } satisfies ApiResponse,
  { status: 400 },
)
```

## Custom error type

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

## Plain functions instead of a service class

```ts
// features/library/api.ts
export async function getGames(): Promise<Game[]> {
  return getJson<Game[]>('/api/games')
}
```

## Promises

```ts
async function handleSave() {
  try {
    await saveDraft(draft)
  } catch (error: unknown) {
    showError(getMessage(error))
  }
}

// Fire-and-forget on purpose: a failed analytics call changes nothing for the user
void trackEvent('draft_saved')

// Independent requests start together
const [games, friends] = await Promise.all([getGames(), getFriends()])
```
