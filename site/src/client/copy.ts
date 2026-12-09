const RESET_DELAY_MS = 2000

/**
 * Shows each copy button and wires it to copy the text its group marks with `data-copy-source`.
 * The labels come from the button's data attributes, so every string stays in the translations.
 */
export function enableCopyButtons(root: ParentNode = document): void {
  for (const button of root.querySelectorAll<HTMLButtonElement>('button[data-copy]')) {
    button.hidden = false
    button.addEventListener('click', () => {
      void copyText(button)
    })
  }
}

async function copyText(button: HTMLButtonElement): Promise<void> {
  const group = button.closest('[data-copy-group]')
  const text = group ? currentText(group) : undefined
  if (!group || !text) return

  try {
    await navigator.clipboard.writeText(text)
    showResult(button, group, button.dataset.copiedLabel)
  } catch {
    // The browser can refuse clipboard access (permissions, an insecure origin).
    // The text is still on the page to select by hand, so say that instead of failing silently.
    showResult(button, group, button.dataset.failedLabel)
  }
}

/** The group's text to copy. With a picker, it is the source matching the checked radio. */
function currentText(group: Element): string | undefined {
  const checked = group.querySelector<HTMLInputElement>('input[type="radio"]:checked')
  const selector = checked ? `[data-copy-source="${CSS.escape(checked.value)}"]` : '[data-copy-source]'
  return group.querySelector(selector)?.textContent?.trim()
}

function showResult(button: HTMLButtonElement, group: Element, message: string | undefined): void {
  if (!message) return
  const status = group.querySelector('[role="status"]')
  const isCopied = message === button.dataset.copiedLabel

  if (status) status.textContent = message
  if (isCopied) button.textContent = message

  window.setTimeout(() => {
    if (status) status.textContent = ''
    button.textContent = button.dataset.copyLabel ?? button.textContent
  }, RESET_DELAY_MS)
}
