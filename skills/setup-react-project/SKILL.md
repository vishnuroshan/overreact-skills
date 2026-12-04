---
name: setup-react-project
description: Set up or align a React and TypeScript project's tooling (tsconfig, ESLint, Prettier, React Compiler, Vitest, MSW, bundle budget) and its CLAUDE.md with the frontend conventions.
disable-model-invocation: true
argument-hint: "[optional: parts to set up, e.g. 'eslint tests']"
---

Bring the current project's tooling in line with the frontend conventions, so the rules a machine can check are checked by a machine. Works on a new or an existing Vite or Next.js project. **Merge into what exists**: keep the project's own choices and add what's missing.

When the user named specific parts, do only those.

## 1. Survey

Read before changing anything:

- `package.json`: framework (`next` or `vite`), versions of `react`, `next`, `typescript`, `eslint`, existing scripts
- The lockfile, which names the package manager (`pnpm-lock.yaml`, `package-lock.json`, `yarn.lock`, `bun.lock`); use that one throughout
- Existing `tsconfig*.json`, ESLint, Prettier, Vitest or Jest config, test setup files
- `CLAUDE.md`, `AGENTS.md` and other agent rule files

**Done when** you can list, for each item in step 3, whether it is missing, present and aligned, or present and different.

## 2. Propose and confirm

Show the user one short plan: each file to create or change, each package to install (exact names), and any existing choice you will keep. Ask once for confirmation, since this adds dependencies and touches shared config. Apply only what they approve.

## 3. Apply

Follow the docs for the **installed** version of each tool; config formats change between majors. The templates in [assets/](assets/) are starting points to check against those docs.

1. **TypeScript.** Add the compiler options in [assets/tsconfig.compilerOptions.json](assets/tsconfig.compilerOptions.json) to the app's `tsconfig`, keeping existing options. In a Vite project that config is usually `tsconfig.app.json`.
2. **ESLint.** Start from [assets/eslint.config.vite.js](assets/eslint.config.vite.js) or [assets/eslint.config.next.mjs](assets/eslint.config.next.mjs), merging rules the project already has. Type-aware linting (`projectService`) is required for `no-floating-promises`.
3. **Prettier.** Keep an existing Prettier config as it is. When there is none, create one with the project's current style (quotes, semicolons) read from the code. Add automatic import sorting with one tool, either `eslint-plugin-simple-import-sort` or a Prettier sort plugin, never both.
4. **React Compiler.** Install `babel-plugin-react-compiler`. In Next.js, set `reactCompiler: true` in `next.config` (it sat under `experimental` before Next.js 16). In Vite, follow react.dev's React Compiler installation guide for the installed `@vitejs/plugin-react` version.
5. **Tests.** Install Vitest, React Testing Library, `@testing-library/user-event`, `@testing-library/jest-dom`, jsdom and MSW. Call the Skill tool with "frontend-testing" and create its setup files (`test/server.ts`, `test/setup.ts`, `test/render.tsx`), with `setupFiles` in the Vitest config and a `test` script.
6. **Bundle budget.** Add `size-limit` with a budget on the built JavaScript and a `size` script. Ask the user for the budget, or measure the current build and suggest it plus a small margin.
7. **CLAUDE.md.** Create it from [assets/CLAUDE.template.md](assets/CLAUDE.template.md), filled with this project's real commands, stack and layout. When one exists, add only the missing sections. Keep one rules file per repo: if `AGENTS.md` holds the rules, point `CLAUDE.md` at it rather than copying.

## 4. Measure the fallout

New rules usually surface problems in existing code, especially `noUncheckedIndexedAccess` and `no-floating-promises`. Run typecheck and lint, then report the count per rule and the files with the most errors. Fixing them is a separate change: offer to do it rule by rule.

## 5. Verify

Run lint, typecheck, tests, build and the size check. **Done when** each command runs to completion; report what passed, what failed only because of existing code (from step 4), and anything the setup itself broke, which you fix before finishing.

End with the list of files changed and packages added.
