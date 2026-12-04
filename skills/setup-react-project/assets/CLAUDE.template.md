# <Project name>

<One sentence: what this app does and who uses it.>

## Stack

<Framework and version, React version, state and data libraries, UI library, test tools. Only what affects how code is written.>

## Commands

| Task | Command |
| --- | --- |
| Install | `<pnpm install>` |
| Dev server | `<pnpm dev>` |
| Lint | `<pnpm lint>` |
| Typecheck | `<pnpm typecheck>` |
| All tests | `<pnpm test>` |
| One test file | `<pnpm test path/to/file.test.tsx>` |
| Build | `<pnpm build>` |
| Bundle size | `<pnpm size>` |

Run lint, typecheck, tests and build before calling a task done. When a command above doesn't exist, say so instead of guessing one.

## Layout

<Where features, shared code, routes and tests live. Any import boundaries.>

## State

<Which store or context owns which state.>

## Project choices

- File naming: <PascalCase.tsx for components and camelCase.ts for the rest | kebab-case for every file>
- Styling: <e.g. Tailwind v4 tokens in src/index.css>
- Component library: <e.g. React Aria Components>

## Working here

- Ask before adding a dependency, and add none the task doesn't need.
- One task per change: a refactor and a feature go in separate changes.
- Check the installed version's docs before writing version-sensitive code.
- When a change affects something this file describes, update this file in the same change.

## Sources of truth

When documents conflict: this file, then ADRs in `<docs/adr/>`, then `<GLOSSARY.md>`.
