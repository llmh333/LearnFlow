// Minimal service worker (R7 PWA): makes the app installable and shows the app shell when the
// network is down. API calls are never cached, so learning data is always live.
const CACHE = 'learnflow-shell-v1'
const SHELL = ['/', '/favicon.svg', '/icon-192.png']

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)))
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  if (url.pathname.startsWith('/api/')) return
  // Pages: network first, the cached shell when offline. Assets: cache first, filled as used.
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match('/')))
    return
  }
  event.respondWith(
    caches.match(request).then(
      (hit) =>
        hit ||
        fetch(request).then((res) => {
          if (res.ok) {
            const copy = res.clone()
            caches.open(CACHE).then((cache) => cache.put(request, copy))
          }
          return res
        }),
    ),
  )
})

// Study reminders (Web Push). The server sends { title, body, url }.
self.addEventListener('push', (event) => {
  let message = {}
  try {
    message = event.data ? event.data.json() : {}
  } catch {
    // An unreadable message still has to show something, or the browser drops the permission.
  }
  event.waitUntil(
    self.registration.showNotification(message.title || 'LearnFlow', {
      body: message.body || 'Hôm nay bạn học một chút nhé?',
      icon: '/icon-192.png',
      // One reminder at a time: a new one replaces one still unread.
      tag: 'study-reminder',
      data: { url: message.url || '/today' },
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = new URL(event.notification.data.url, self.location.origin)
  if (url.origin !== self.location.origin) return
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (tabs) => {
      const tab = tabs[0]
      if (!tab) return self.clients.openWindow(url.href)
      await tab.focus()
      return tab.navigate(url.href)
    }),
  )
})
