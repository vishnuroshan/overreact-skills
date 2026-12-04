---
name: typescript-modeling
description: TypeScript conventions for application code. Use when writing or reviewing TypeScript types, modeling state or API data, handling unknown values, type assertions, classes, promises or async code, or when another skill needs the TypeScript conventions.
---

# TypeScript Modeling

Types are the code's model of the domain. Shape them so **wrong data is hard to write** and the code speaks the product's language.

The project's `tsconfig` and lint config are the source of truth for compiler flags and lint rules. This skill covers the judgement those tools can't make. The project's own docs (`CLAUDE.md`, ADRs, a glossary) win where they differ.

For code samples, read [EXAMPLES.md](EXAMPLES.md).

## Model the data

- When something is in one of several exclusive states, model it as a **discriminated union** on a shared `status` (or `kind`) field. Each state carries exactly the data it has, so impossible combinations can't be written. Close every `switch` over it with a `never` check, so adding a state turns every unhandled `switch` into a compile error.
- Convert API responses into the app's own types in one function, at the boundary (the feature's `api.ts`). Components and hooks see only domain types, with names and units that make sense to the app. A backend rename then touches one function.
- Name types after domain concepts (`Invoice`, `OwnedLibrary`), using the same word the product, the UI copy and the translation keys use. A type named after a screen (`LibraryPageData`) or a role (`ResponseData`) hides what it holds.
- Use `as const` objects with a derived union type for fixed sets of values. They are plain JavaScript and work under `erasableSyntaxOnly`.

## Narrow, don't assert

- Values of unknown shape are `unknown`, then narrowed with a type guard, `instanceof`, or a Zod parse. `catch (error: unknown)` is the same: narrow before reading `.message`.
- With `noUncheckedIndexedAccess`, `items[0]` and `record[key]` may be `undefined`. Handle the empty case with an early return or `?.`.
- A non-null assertion (`value!`) or a cast (`value as Type`) tells the compiler to trust you instead of checking. Narrow first. When an assertion is genuinely needed, put a comment on it stating why it is safe, so a reader can check the reasoning. `as const` and `satisfies` override nothing and need no comment.
- Use `satisfies` to check an object literal against a type while keeping its narrow inferred type.

## Contracts

- Exported functions and hooks declare their return type. The return type is a contract: if a change inside alters what comes back, the error appears at the function instead of at every caller. Components and file-local helpers rely on inference.
- Import types with `import type` (or an inline `type`), so it is clear which imports exist only at compile time.

## Functions, not classes

- Application code is functions, hooks and plain objects. Classes fit three places: error boundaries, custom error types (`class ApiError extends Error`), and wrapping an SDK that is itself class-based.
- Compose instead of inheriting. Extending `Error` (and `Component` for an error boundary) are the expected uses of `extends`; `interface X extends Y` is unaffected.
- React and store state is plain data. An instance of your own class, with methods and mutable fields, can't be compared or serialized simply. Built-in values such as `Date` are fine when replaced rather than mutated.

## Promises

- Every promise is awaited, returned, or marked as deliberately ignored with `void` (for work whose failure truly doesn't matter, like analytics). A promise nobody awaits rejects past your error handling, so the user is never told.
- Write `async`/`await` over `.then()` chains.
- Start independent requests together with `Promise.all`. It rejects as soon as one fails; use `Promise.allSettled` when partial results are still useful.
