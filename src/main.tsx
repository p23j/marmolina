import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/fraunces/full.css'
import '@fontsource-variable/fraunces/full-italic.css'
import '@fontsource-variable/plus-jakarta-sans'
import '@fontsource-variable/plus-jakarta-sans/wght-italic.css'
import './index.css'
import App from './App.tsx'
import { CatalogProvider } from './state/CatalogContext.tsx'
import { StoreProvider } from './state/StoreContext.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CatalogProvider>
      <StoreProvider>
        <App />
      </StoreProvider>
    </CatalogProvider>
  </StrictMode>,
)
