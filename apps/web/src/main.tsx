import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/noto-sans-ethiopic/400.css'
import '@fontsource/noto-sans-ethiopic/600.css'
import '@fontsource/noto-sans-mono/400.css'
import '@fontsource/noto-sans-mono/500.css'
import './index.css'
import App from './App'
import { AdminApp } from './AdminApp'
import { initTelegram } from './lib/telegram'

const root = document.getElementById('root')
if (!root) {
  throw new Error('Root element not found')
}

initTelegram()

const isAdminRoute =
  window.location.pathname === '/admin' || window.location.pathname.startsWith('/admin/')

// The service worker keeps the app shell, and therefore the crisis card,
// available offline. Registered in the production build only.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Offline support is a bonus; the app still runs online.
    })
  })
}

createRoot(root).render(
  <StrictMode>{isAdminRoute ? <AdminApp /> : <App />}</StrictMode>,
)
