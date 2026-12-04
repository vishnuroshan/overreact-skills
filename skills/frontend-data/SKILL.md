---
name: frontend-data
description: Data, forms and security conventions for React apps. Use when writing or reviewing data fetching, API clients, TanStack Query hooks, Zod validation, environment variables, forms, auth tokens, redirects, user-supplied URLs or HTML, or caches and other long-lived resources in the browser.
---

# Frontend Data

Everything that enters or leaves the app passes through a **boundary**: an API call, a form, the URL, storage, the environment. Check data once at the boundary, give it a typed shape, and the rest of the app can trust it.

The project's `CLAUDE.md` wins where it differs. For Next.js server code (Server Actions, route handlers, what crosses to the browser), call the Skill tool with "nextjs-boundaries". For code samples, read [EXAMPLES.md](EXAMPLES.md); for security details, read [SECURITY.md](SECURITY.md).

## Fetching

- Each feature has an `api.ts` of typed functions. Components and hooks call those functions; `fetch` appears only inside them and a shared helper.
- The helper checks `response.ok` on every request. `fetch` rejects only on network failure: a 404 or 500 resolves normally, so an unchecked response turns an error into bad data.
- In client components, server data goes through TanStack Query, wrapped in one hook per query (`useOwnedGames`) so query keys and fetch functions live in one place. Writes use `useMutation` and invalidate the queries they affect.
- Forward the `signal` TanStack Query passes to the query function into `fetch`, so a query nobody needs any more cancels its request.
- A view that loads data shows all three outcomes: loading, empty (it worked and returned nothing), and error with a way to retry.

## Validation and environment

- Data from a third party (an external API, a webhook, anything you don't control) is parsed with a Zod schema where it enters, then converted to the app's own types. Types vanish at runtime; a changed response otherwise breaks the app far from the cause. Your own backend, with types shared end to end, is usually trusted.
- Environment variables are validated with Zod in one module per side (server, client), so a missing variable fails with a clear message when that module loads.
- Secrets live only on the server. Variables with the public prefix (`NEXT_PUBLIC_`, `VITE_`) are visible to anyone who opens the app.

## Forms

- A form with several fields or validation uses React Hook Form with a Zod schema through `@hookform/resolvers/zod`. The schema is the single source of truth for the rules and the form's type. A single input with no validation, such as a search box, needs no library.
- Share the schema with the server when the form posts to your own API, and validate again there: client validation is for the user's convenience, server validation is for safety.
- Every input has a label, and each error message is linked to its input with `aria-describedby`.

## Security

React escapes text in JSX, which stops most cross-site scripting. These are the gaps it leaves:

- **URLs** from users or third parties pass through a check that allows only `http:` and `https:` before reaching `href` or `src`.
- **Redirect targets** read from the URL (`?next=…`) are resolved with `new URL` and followed only when they stay on your origin or reach a host on an allowlist. String checks miss the tabs and backslashes browsers rewrite.
- **HTML** reaches `dangerouslySetInnerHTML` only after an allowlist sanitizer (DOMPurify, `sanitize-html`), or when the app generated it.
- **Session tokens** live in cookies set by the server with `HttpOnly`, `Secure` and `SameSite`. Any script on the page can read `localStorage`.
- **Code** is never built from strings: no `eval`, `new Function`, or string arguments to `setTimeout`.

## Long-lived resources

- Anything created outside React is released in an effect's cleanup: `revokeObjectURL`, `worker.terminate()`, `observer.disconnect()`, `clearInterval`, unsubscribe.
- A module-level cache, `Map` or growing array has a size limit or an expiry. Module data lives as long as the tab.
- When a screen slows the longer it stays open, compare two heap snapshots in the browser's Memory panel (before and after using and closing the screen) to find what is retained.
