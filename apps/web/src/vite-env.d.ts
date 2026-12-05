/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_QUICK_EXIT_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
