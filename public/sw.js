const CACHE = 'sirinapha-shell-v4'
const SHELL = ['/', '/index.html', '/manifest.webmanifest', '/logo-image.svg', '/logo-name.svg']
const IS_LOCAL = ['localhost', '127.0.0.1', '::1'].includes(self.location.hostname)

async function clearSirinaphaCaches() {
  const keys = await caches.keys()
  await Promise.all(keys.filter(key => key.startsWith('sirinapha-shell-')).map(key => caches.delete(key)))
}

if (IS_LOCAL) {
  self.addEventListener('install', event => event.waitUntil(self.skipWaiting()))
  self.addEventListener('activate', event => event.waitUntil(
    clearSirinaphaCaches()
      .then(() => self.registration.unregister())
      .then(() => self.clients.matchAll({ type: 'window' }))
      .then(clients => Promise.all(clients.map(client => client.navigate(client.url)))),
  ))
} else {
  async function precacheShell() {
    const cache = await caches.open(CACHE)
    await cache.addAll(SHELL)

    const indexResponse = await fetch('/index.html', { cache: 'no-cache' })
    const html = await indexResponse.text()
    const assets = [...new Set([...html.matchAll(/(?:src|href)=["']([^"']+)["']/g)]
      .map(match => new URL(match[1], self.location.origin))
      .filter(url => url.origin === self.location.origin && url.pathname.startsWith('/assets/'))
      .map(url => `${url.pathname}${url.search}`))]

    await Promise.all(assets.map(async asset => {
      const response = await fetch(asset, { cache: 'no-cache' })
      if (!response.ok) throw new Error(`Unable to precache ${asset}`)
      const headers = new Headers(response.headers)
      headers.delete('content-encoding')
      headers.delete('content-length')
      headers.delete('vary')
      await cache.put(asset, new Response(await response.arrayBuffer(), {
        status: response.status,
        statusText: response.statusText,
        headers,
      }))
    }))
  }

  self.addEventListener('install', event => event.waitUntil(precacheShell().then(() => self.skipWaiting())))
  self.addEventListener('activate', event => event.waitUntil(clearSirinaphaCaches().then(() => self.clients.claim())))
  self.addEventListener('fetch', event => {
    if (event.request.method !== 'GET' || new URL(event.request.url).origin !== location.origin) return
    if (event.request.mode === 'navigate') {
      event.respondWith(fetch(event.request).then(async response => {
        if (response.ok) await (await caches.open(CACHE)).put('/index.html', response.clone())
        return response
      }).catch(() => caches.match('/index.html')))
      return
    }
    event.respondWith(caches.match(event.request).then(async cached => {
      if (cached) return cached
      const response = await fetch(event.request)
      if (response.ok && new URL(event.request.url).pathname.startsWith('/assets/')) {
        await (await caches.open(CACHE)).put(event.request, response.clone())
      }
      return response
    }))
  })
}
