---
name: accessible-ui
description: Accessibility, localisation and styling conventions for React UI. Use when building or reviewing interactive UI, forms, buttons, images, dialogs or keyboard behaviour, when writing any user-facing text, dates or numbers, or when choosing styling and component libraries.
---

# Accessible UI

UI that works for everyone who uses it: by mouse, keyboard or screen reader, in any language. Most of it comes free from **the right HTML element**, real labels, and text that goes through translation.

The project's `CLAUDE.md` wins where it differs, especially on styling and the choice of component library. For code samples, read [EXAMPLES.md](EXAMPLES.md).

## Semantics

- Use the element that matches the job: `<button>` for actions, `<a href>` for navigation, lists for lists, `<table>` for tabular data. A clickable `<div>` has no keyboard support and is invisible to screen readers as a control.
- Every `<button>` has an explicit `type`. A button's default type is `submit`, so an untyped button inside a form submits it.
- Pages use landmarks (`<header>`, `<nav>`, `<main>`, `<footer>`), one `<h1>`, and headings in order.

## Labels and text alternatives

- Every form control has a label: a visible `<label>` linked by `htmlFor` and `id`, with `useId()` in reusable components. Use `aria-label` where a visible label isn't practical, such as a search box next to a Search button. A placeholder disappears on typing, so it can't be the label.
- An icon-only button has an accessible name (`aria-label` or visually hidden text), and its icon has `aria-hidden="true"`.
- Meaningful images have `alt` text describing them; decorative images have `alt=""`.

## Keyboard

- Everything a mouse can do, a keyboard can do, in a sensible order.
- Focus is always visible. A custom focus style replaces the browser's outline, never just removes it.
- Keyboard shortcuts stay quiet while focus is in an input, select or textarea.

## Contrast and colour

- Text contrast is at least 4.5:1 against its background; large text, and icons or borders that carry meaning, at least 3:1.
- Meaning carried by colour is also carried by text, an icon or a pattern ("Error: …", not only a red border).

## Localisation

- Every string a user can see or hear goes through `t()` from react-i18next: text, button labels, `aria-label`, `alt`, placeholders, error and validation messages. Do it from the first commit; retrofitting means hunting every hard-coded string later.
- Build sentences with interpolation and i18next plural keys. Word order and plural rules differ between languages, so sentences glued together in code can't be translated.
- Dates are formatted with the project's date library (such as date-fns) using the user's locale; numbers and currency with `Intl.NumberFormat`. Take the locale from i18next (`i18n.language`), so text and formatting always match.
- Zod schemas and other code outside components store translation keys as messages; components translate them where they are shown.

## Styling

These are defaults. A project that has chosen otherwise records it in `CLAUDE.md`.

- Tailwind CSS with design tokens defined in the theme (the `@theme` block in Tailwind v4). Components use semantic token names (`bg-surface`, `text-muted`) rather than raw palette colours, so theming and dark mode keep working.
- Native elements (`<button>`, `<select>`, `<input>`, `<dialog>`) for simple controls.
- An unstyled, accessible component library (React Aria Components, Radix Primitives or Headless UI) for complex widgets: dialogs, menus, popovers, tabs, comboboxes. It handles focus management, keyboard support and ARIA; the project supplies the look. One library per project.
- One icon set per project.
