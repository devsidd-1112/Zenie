/**
 * Firebase Cloud Messaging Service Worker
 * 
 * This service worker handles background push notifications for the Zenie app.
 * It runs independently of the main app and can receive notifications even when
 * the app is closed.
 */

// Import Firebase scripts for service worker
importScripts('https://www.gstatic.com/firebasejs/10.8.0/firebase-app-compat.js')
importScripts('https://www.gstatic.com/firebasejs/10.8.0/firebase-messaging-compat.js')

// Initialize Firebase in the service worker
// Note: These values should match your Firebase config
firebase.initializeApp({
  apiKey: 'YOUR_API_KEY',
  authDomain: 'YOUR_AUTH_DOMAIN',
  projectId: 'zenie-dev',
  storageBucket: 'YOUR_STORAGE_BUCKET',
  messagingSenderId: 'YOUR_MESSAGING_SENDER_ID',
  appId: 'YOUR_APP_ID'
})

// Retrieve an instance of Firebase Messaging
const messaging = firebase.messaging()

/**
 * Handle background messages
 * 
 * This handler is called when a notification is received while the app
 * is in the background or closed.
 */
messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message:', payload)

  // Extract notification data
  const notificationTitle = payload.notification?.title || 'Zenie'
  const notificationOptions = {
    body: payload.notification?.body || '',
    icon: payload.notification?.icon || '/zenie-icon.png',
    badge: '/zenie-badge.png',
    tag: payload.data?.type || 'default',
    data: payload.data,
    requireInteraction: payload.data?.type === 'alert' || payload.data?.type === 'roast',
    vibrate: [200, 100, 200],
    actions: [
      {
        action: 'open',
        title: 'Open Zenie'
      },
      {
        action: 'dismiss',
        title: 'Dismiss'
      }
    ]
  }

  // Show the notification
  return self.registration.showNotification(notificationTitle, notificationOptions)
})

/**
 * Handle notification click events
 */
self.addEventListener('notificationclick', (event) => {
  console.log('[firebase-messaging-sw.js] Notification clicked:', event)

  event.notification.close()

  if (event.action === 'open' || !event.action) {
    // Open the app
    event.waitUntil(
      clients.openWindow('/')
    )
  }
  // 'dismiss' action just closes the notification (already done above)
})
