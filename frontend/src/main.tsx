import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

/**
 * Dev-only design-foundation showcase. Reachable only in local development
 * via `#/foundation-showcase`, never linked from product navigation.
 * `import.meta.env.DEV` is statically `false` in production builds, so
 * esbuild/Vite dead-code-eliminates this entire branch (including the
 * dynamic import) — the showcase never ships in the production bundle.
 */
const showDevShowcase =
  import.meta.env.DEV && window.location.hash === '#/foundation-showcase'

const rootElement = document.getElementById('root')!

if (showDevShowcase) {
  const { FoundationShowcase } = await import('./dev/FoundationShowcase.tsx')
  createRoot(rootElement).render(
    <StrictMode>
      <FoundationShowcase />
    </StrictMode>,
  )
} else {
  createRoot(rootElement).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
