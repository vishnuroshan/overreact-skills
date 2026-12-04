# Security details

The reasoning and code behind the security rules in [SKILL.md](SKILL.md).

## User-supplied URLs

JSX escaping makes text safe, but it doesn't check a URL's scheme. A `javascript:` URL in `href` runs code when clicked, and `data:` URLs can carry content you didn't intend to show. React 19 blocks `javascript:` URLs in attributes like `href`; earlier versions only log a warning, and no version blocks other schemes.

```ts
export function toSafeUrl(value: string): string | undefined {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : undefined
  } catch {
    // Not an absolute URL, so it can't be a link to show.
    return undefined
  }
}
```

```tsx
<a href={toSafeUrl(profile.website)}>{t('profile.website')}</a>
```

## Redirect targets

A redirect target taken from the URL lets an attacker send users from your domain to a phishing site. Checking the string by hand misses what browsers do before they navigate: they read `/\host` as `//host`, and they strip tabs and newlines, so `/\t/evil.com` becomes `//evil.com`. Resolve the target with `new URL` against a placeholder origin, which applies the same rules, and accept it only when it stays on that origin.

```ts
export function safeRedirectPath(next: string | null): string {
  if (!next?.startsWith('/')) return '/'
  const placeholder = 'https://placeholder.invalid'
  try {
    const url = new URL(next, placeholder)
    return url.origin === placeholder ? `${url.pathname}${url.search}${url.hash}` : '/'
  } catch {
    // Not a URL a browser could follow, so there is nowhere safe to send the user but home.
    return '/'
  }
}
```

This returns `/settings?tab=2` unchanged and turns `//evil.com`, `/\evil.com`, `/\t/evil.com` and `https://evil.com` into `/`.

## HTML

Render HTML only after cleaning it against an allowlist of tags and attributes, with DOMPurify or `sanitize-html`, or when the app generated it itself. Pasted, user-written and third-party HTML always goes through the sanitizer.

## Session tokens

Cookies set by the server with `HttpOnly` can't be read by JavaScript at all, so an XSS bug can't steal them. `Secure` keeps them off plain HTTP, and `SameSite=Lax` or `Strict` stops most cross-site request forgery (CSRF), since browsers then leave the cookie off requests started by other sites. Next.js Server Actions also compare the request's `Origin` and `Host` headers.

A token in `localStorage` or `sessionStorage` is readable by every script on the page. Keep bearer tokens there only when a third-party API requires the browser to send one, and keep their lifetime short.

## Code from strings

`eval`, `new Function`, and string arguments to `setTimeout` or `setInterval` run text as code, so any user data that reaches them runs in the page. ESLint's `no-eval`, `no-implied-eval` and `no-new-func` rules catch them.
