/* Lesua service worker: app shell offline, including the crisis card. */
const CACHE = 'leswa-shell-v5'

/** Cache the built index.html and the hashed JS/CSS it references. */
async function precache() {
  const cache = await caches.open(CACHE)
  const response = await fetch('/index.html', { cache: 'reload' })
  await cache.put('/index.html', response.clone())
  const html = await response.text()

  const urls = new Set(['/', '/index.html', '/logo.webp', '/favicon.png', '/icon-192.png', '/apple-touch-icon.png', '/manifest.webmanifest'])
  for (const match of html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)) {
    urls.add(match[1])
  }
  await cache.addAll([...urls])
}

self.addEventListener('install', (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone()
          caches.open(CACHE).then((cache) => cache.put('/index.html', copy))
          return response
        })
        .catch(() => caches.match('/index.html', { ignoreVary: true })),
    )
    return
  }

  // Crisis numbers must survive offline. Cache only the verified crisis
  // endpoint, network-first, and keep other provider data out of the shell.
  const path = url.pathname
  if (path === '/providers' && url.searchParams.get('crisis_card') === '1') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone()
            caches.open(CACHE).then((cache) => cache.put(request, copy))
          }
          return response
        })
        .catch(() =>
          caches.match(request, { ignoreVary: true }).then(
            (cached) =>
              cached ??
              new Response(JSON.stringify({ providers: [] }), {
                headers: { 'content-type': 'application/json' },
              }),
          ),
        ),
    )
    return
  }

  // Never cache live API data: referral status, the admin inbox and the open
  // provider directory must be fresh.
  if (
    path.startsWith('/api/') ||
    path === '/health' ||
    path === '/stt' ||
    path === '/tts' ||
    path.startsWith('/reports') ||
    path === '/providers' ||
    path.startsWith('/providers/') ||
    path === '/posts' ||
    path.startsWith('/posts/') ||
    path === '/cards' ||
    path.startsWith('/cards/') ||
    path === '/opportunities' ||
    path.startsWith('/opportunities/') ||
    path === '/opportunity-submissions' ||
    path.startsWith('/opportunity-submissions/') ||
    path.startsWith('/admin/')
  ) {
    return
  }

  event.respondWith(
    // Vite serves `Vary: Origin`; a module-script request can carry an Origin
    // header that the precache fetch did not, so ignore Vary on the match.
    caches.match(request, { ignoreVary: true }).then((cached) => {
      if (cached) return cached
      return fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone()
          caches.open(CACHE).then((cache) => cache.put(request, copy))
        }
        return response
      })
    }),
  )
})
