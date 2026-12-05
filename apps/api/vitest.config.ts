import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // Tests must never spend live credits. The manual smoke and risky-question
    // scripts opt into live mode explicitly; the test runner stays on mock.
    setupFiles: ['./test/setup.ts'],
    // PGlite compiles Postgres to WASM; startup can exceed the 10s default on
    // a loaded machine.
    hookTimeout: 30_000,
    testTimeout: 30_000,
  },
})
