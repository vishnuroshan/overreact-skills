import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['test/setup.ts'],
    // One jsdom per worker instead of one per file: about half the run time, same isolation between files.
    pool: 'vmThreads',
  },
})
