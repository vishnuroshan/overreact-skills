---
name: nextjs-boundaries
description: Next.js App Router conventions for the server/client boundary. Use when writing or reviewing Next.js pages, layouts, Server Components, client components, 'use client', Server Actions, route handlers or error.tsx, or when debugging a hydration mismatch.
---

# Next.js Boundaries

Most Next.js bugs live on the line between server and browser: code that ships to the browser when it didn't need to, data that leaks across, or two renders that disagree. Keep that line **deliberate**: decide which side each piece of code runs on, and what crosses.

Next.js APIs change between major versions. Read the docs for the `next` version in `package.json` before writing version-sensitive code, and follow any deprecation notices. The project's `CLAUDE.md` wins where it differs from this skill.

For React rules that apply on both sides, call the Skill tool with "react-components". For code samples, read [EXAMPLES.md](EXAMPLES.md).

## Server by default

- A component is a Server Component unless it needs something only the browser has: state, effects, event handlers, context, or browser APIs. Server Components fetch data on the server, their code never reaches the browser, and they can use secrets.
- `'use client'` goes on the **leaf**: the button, form, filter or chart. Everything a client component imports becomes browser code, so the directive on a page ships the whole page as JavaScript.
- A Server Component can still render inside a client component when it is passed in as `children`.
- In client components, server data that changes after the page loads (polling, mutations, infinite lists) goes through TanStack Query. The first load can come from the server.

## What crosses the boundary

- Props passed from a Server Component to a client component are serialized into the page, where anyone can read them. Pass the fields the client component displays, never a whole database record.
- Modules that read the database or use secrets start with `import 'server-only'`, so a client import fails the build.
- In the browser, read each public variable by its full name (`process.env.NEXT_PUBLIC_API_URL`). Next.js inlines only names written out in full, so `process.env` as a whole is empty there.

## Server Actions and route handlers are public endpoints

- Anyone can call a Server Action or route handler directly, with any arguments. Each one checks authentication and permission **inside itself**, then validates its input. Hiding the button protects nothing.
- Return a consistent error shape with the right HTTP status from route handlers.

## Hydration

Next.js renders client components on the server too, then the browser hydrates that HTML. Both renders must produce the same output.

- During render, a client component reads only values that are identical on server and browser. `window`, `document`, `localStorage`, `navigator`, `typeof window` checks, `Date.now()`, `new Date()` and random numbers differ between the two.
- Read browser-only values with `useSyncExternalStore` (with a server snapshot), or after mount.
- Format times like "5 minutes ago" in a client component after hydration, from a timestamp the server passed.
- A widget that can only run in a browser (a map, a canvas editor) loads with `next/dynamic` and `ssr: false`, from a client component.
- Server Components don't hydrate, so this applies to client components only.

## Routes

- Routes live in `app/`, dynamic segments are `[param]` folders, and endpoints are `app/api/<name>/route.ts`.
- Each route segment that can fail on its own has an `error.tsx` (a client component) with a plain message and a retry. Error boundaries catch render errors only; event handlers and async code report their own errors.
- Imports go through the `@/` alias.
- `page.tsx`, `layout.tsx` and `error.tsx` use the default export Next.js requires; everything else exports by name.
