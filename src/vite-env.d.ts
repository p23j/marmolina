/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** PIN del acceso de administrador. Se define en .env.local */
  readonly VITE_ADMIN_PIN?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
