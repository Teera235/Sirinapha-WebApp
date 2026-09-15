import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/noto-sans-thai'
import App from './App'
import './styles.css'

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)

if ('serviceWorker' in navigator) {
  if (import.meta.env.PROD) {
    window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => undefined))
  } else {
    const hadController = Boolean(navigator.serviceWorker.controller)
    const unregister = navigator.serviceWorker.getRegistrations().then(registrations => Promise.all(registrations.map(registration => registration.unregister())))
    const clearCaches = 'caches' in window
      ? caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('sirinapha-shell-')).map(key => caches.delete(key))))
      : Promise.resolve([])

    void Promise.all([unregister, clearCaches]).then(() => {
      const reloadKey = 'sirinapha-dev-sw-cleared'
      if (hadController && sessionStorage.getItem(reloadKey) !== '1') {
        sessionStorage.setItem(reloadKey, '1')
        window.location.reload()
      } else if (!hadController) {
        sessionStorage.removeItem(reloadKey)
      }
    })
  }
}
