// Only job: show /offline/ when a page cannot be loaded. Pages are never served
// from cache while the network works, so visitors cannot get a stale site.
const CACHE = 'offline-v2'
const PAGE = '/offline/'

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE)
      const res = await fetch(PAGE, { cache: 'reload' })
      if (!res.ok) throw new Error(`offline page: ${res.status}`)
      const html = await res.clone().text()
      await cache.put(PAGE, res)
      // the logo and scripts the offline page needs
      const assets = [...html.matchAll(/\ssrc="(\/[^"]+)"/g)].map((m) => m[1])
      await cache.addAll([...new Set(assets)])
      await self.skipWaiting()
    })()
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key)
      // lets the browser start the page request while the worker boots
      await self.registration.navigationPreload?.enable()
      await self.clients.claim()
    })()
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          return (await event.preloadResponse) || (await fetch(request))
        } catch {
          return (await caches.match(PAGE)) || Response.error()
        }
      })()
    )
    return
  }
  const url = new URL(request.url)
  if (request.method === 'GET' && url.origin === location.origin) {
    event.respondWith(fetch(request).catch(async () => (await caches.match(request, { ignoreVary: true })) || Response.error()))
  }
})
