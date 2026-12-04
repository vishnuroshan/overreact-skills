# Accessible UI examples

Reference shapes for the rules in [SKILL.md](SKILL.md).

## Icon-only button

```tsx
export function CloseButton({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation()
  return (
    <button type="button" aria-label={t('common.closeDialog')} onClick={onClose}>
      <XIcon aria-hidden="true" />
    </button>
  )
}
```

## Labelled input in a reusable component

```tsx
export function TextField({ label, ...inputProps }: TextFieldProps) {
  const id = useId()
  return (
    <>
      <label htmlFor={id}>{label}</label>
      <input id={id} {...inputProps} />
    </>
  )
}
```

## Status that doesn't rely on colour

```tsx
<p className="text-danger">
  <AlertIcon aria-hidden="true" /> {t('upload.failed', { fileName })}
</p>
```

## Interpolation and plurals

```tsx
<p>{t('library.gameCount', { count })}</p>
```

```json
{
  "library": {
    "gameCount_one": "You own {{count}} game",
    "gameCount_other": "You own {{count}} games"
  }
}
```

`'You own ' + count + ' games'` can't be translated: other languages order the words differently and have different plural forms.

## Dates and numbers

```ts
import { format, type Locale } from 'date-fns'
import { de, enGB } from 'date-fns/locale'

function getDateLocale(language: string): Locale {
  return language.startsWith('de') ? de : enGB
}

export function formatDate(date: Date, language: string): string {
  return format(date, 'PP', { locale: getDateLocale(language) })
}

export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language, { style: 'currency', currency }).format(amount)
}
```

## Keyboard shortcut that ignores typing

```ts
function isTyping(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName))
}

useEffect(() => {
  function handleKeyDown(event: KeyboardEvent) {
    if (isTyping(event.target)) return
    if (event.key === '/') {
      event.preventDefault()
      focusSearch()
    }
  }
  window.addEventListener('keydown', handleKeyDown)
  return () => window.removeEventListener('keydown', handleKeyDown)
}, [focusSearch])
```
