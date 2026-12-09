# Overreact site

The landing page and guidelines page for Overreact: two static HTML files, for developers deciding whether to install the skills.

## Stack

- React 19 and TypeScript, rendered to static HTML at build time (`renderToStaticMarkup` in `src/render.tsx`). No React runs in the browser.
- Tailwind CSS v4, with the design tokens in `src/styles.css`.
- react-i18next for every string a visitor sees (`src/locales/en.json`).
- react-markdown for the guidelines page.
- Vitest, React Testing Library, user-event and axe-core for tests.
- Node.js 24.15 or later (or 22.22.2 or later on the 22 line). `scripts/build.ts` is TypeScript that Node runs directly, and jsdom and size-limit need these versions; older ones install with `EBADENGINE` warnings.

## Commands

Run these in `site/`.

| Task                        | Command                            |
| --------------------------- | ---------------------------------- |
| Install                     | `npm ci`                           |
| Build into `dist/`          | `npm run build`                    |
| Lint                        | `npm run lint`                     |
| Typecheck                   | `npm run typecheck`                |
| Format                      | `npm run format`                   |
| All tests                   | `npm test`                         |
| One test file               | `npx vitest run src/Page.test.tsx` |
| Size budget (after a build) | `npm run size`                     |

There is no dev server. To look at the page, build it and serve `dist/` with any static server, for example `npx serve dist`.

Run lint, typecheck, tests, build and the size check before calling a task done. When a command above doesn't exist, say so instead of guessing one.

## Layout

- `src/features/<name>/`: one folder per part of the page (hero, install, skills, example, guidelines, platforms, about, contribute). Each exposes an `index.ts`; tests sit beside what they test.
- `src/shared/`: what two or more features use (the section frame, wordmark, copy button, footer, layout classes).
- `src/client/`: the only code that runs in the browser, under 1 kB: the copy buttons.
- `src/Page.tsx` is the landing page. `src/render.tsx` renders every page and is the build's entry point.
- `scripts/`: the build, and the colour-token reader the build and the contrast test share.
- `public/`: icons and the social card, copied into `dist/` as they are. `favicon.svg` is the source; the `.ico` and `.png` files are exports of it.
- `test/`: test setup and helpers.

The pages take their content from the repo, so they can't drift from it: every `../skills/*/SKILL.md` is shown in full, and `../GUIDELINES.md` becomes the guidelines page. Tests fail when a skill is added, removed or changes its invocation without the page following.

## State

None. The pages are static. The package-manager picker is a group of native radios, and CSS `:has()` shows the command for the checked one.

## Project choices

- File naming: `PascalCase.tsx` for components, `camelCase.ts` for the rest.
- Styling: Tailwind v4 utilities with the semantic tokens from `src/styles.css` (`bg-paper`, `text-ink`, `bg-well`, `text-muted`, `hot`). Markdown content is styled from its `.document` container, because it arrives as plain elements.
- Component library: none. The page needs only native elements: radios, `<details>`, `<button>`.
- Everything works without JavaScript. Script only adds the copy buttons, which are rendered hidden until it runs.
- Every link and asset URL is relative, so the site works under any address. Only `SITE_URL` in `scripts/build.ts` names where it is served, for the canonical and social-card URLs.

Where this project departs from the Overreact skills, and why:

- No React Compiler, TanStack Query, Zod or MSW. Nothing renders in the browser, and the page has no network data and no forms.
- `eslint-plugin-react-refresh` is left out of the ESLint template. There is no dev server to refresh.
- `features/skills/documents.ts` and `features/guidelines/guidelines.ts` read files with Node APIs. They run at build time and in tests, never in the browser.

## Design

Read [DESIGN.md](DESIGN.md) before changing how the page looks or moves. It records the choices and the defaults the page avoids on purpose.

## Working here

- Ask before adding a dependency, and add none the task doesn't need.
- One task per change: a refactor and a feature go in separate changes.
- Check the installed version's docs before writing version-sensitive code.
- When a change affects something this file describes, update this file in the same change.

## Sources of truth

When documents conflict: this file, then [DESIGN.md](DESIGN.md), then the repo's `CONTRIBUTING.md`.
