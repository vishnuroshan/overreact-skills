import '@testing-library/jest-dom/vitest'

import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

afterEach(() => {
  // Test files that opt into the node environment have no document to clean.
  if (typeof document === 'undefined') return

  cleanup()
  document.body.innerHTML = ''
})
