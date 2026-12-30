// Added to the generated service worker: shows reminders and opens the app from them.
self.addEventListener('push', (event) => {
  const { title, body, tag, badge } = event.data.json()
  const work = [self.registration.showNotification(title, { body, tag, icon: 'icon-192.png', badge: 'icon-192.png', dir: 'rtl', lang: 'ar-EG' })]
  // The number on the app icon. A failure here must not stop the notification.
  if (badge !== undefined && 'setAppBadge' in navigator) work.push(navigator.setAppBadge(badge).catch(() => {}))
  event.waitUntil(Promise.all(work))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) =>
      windows.length ? windows[0].focus() : self.clients.openWindow(self.registration.scope),
    ),
  )
})
