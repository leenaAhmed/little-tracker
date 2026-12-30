// Added to the generated service worker: shows reminders and opens the app from them.
self.addEventListener('push', (event) => {
  const { title, body, tag } = event.data.json()
  event.waitUntil(
    self.registration.showNotification(title, { body, tag, icon: 'icon-192.png', badge: 'icon-192.png', dir: 'rtl', lang: 'ar-EG' }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) =>
      windows.length ? windows[0].focus() : self.clients.openWindow(self.registration.scope),
    ),
  )
})
