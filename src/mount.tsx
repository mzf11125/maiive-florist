import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { App } from './App'
import type { Content } from './i18n/id'
import './styles.css'

export function mount(t: Content) {
  const root = document.getElementById('root')!
  const app = (
    <StrictMode>
      <App t={t} />
    </StrictMode>
  )
  // The built page is prerendered. The dev server serves only a comment in the root.
  if (root.firstElementChild) hydrateRoot(root, app)
  else createRoot(root).render(app)
}
