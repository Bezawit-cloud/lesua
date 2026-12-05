import { webcrypto } from 'node:crypto'
import '@testing-library/jest-dom/vitest'

// jsdom does not always expose WebCrypto subtle; Node does. Test-only shim.
if (!globalThis.crypto?.subtle) {
  Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true })
}
