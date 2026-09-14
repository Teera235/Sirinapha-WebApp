const CACHE = 'sirinapha-shell-v3'
const SHELL = ['/', '/index.html', '/manifest.webmanifest', '/logo-image.svg', '/logo-name.svg']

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
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim())))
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
    if (response.ok) await (await caches.open(CACHE)).put(event.request, response.clone())
    return response
  }))
})
