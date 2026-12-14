import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // exceljs (~900 kB) ya se carga solo al exportar; no es parte del arranque.
  build: { chunkSizeWarningLimit: 1000 },
})
