/**
 * Service Worker Registration
 * 
 * Registers the Firebase Messaging service worker for background notifications.
 * 
 * Requirements: 17.2.2
 */

/**
 * Register the Firebase Messaging service worker
 * 
 * @returns Promise<ServiceWorkerRegistration | null>
 */
export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  try {
    // Check if we're running in a native app (Capacitor)
    // Service workers are not needed in native apps
    if (window.location.protocol === 'capacitor:' || window.location.protocol === 'ionic:') {
      console.log('Running in native app - skipping service worker registration')
      return null
    }

    // Check if service workers are supported
    if (!('serviceWorker' in navigator)) {
      console.warn('Service workers are not supported in this browser')
      return null
    }

    // Register the service worker
    const registration = await navigator.serviceWorker.register(
      '/firebase-messaging-sw.js',
      { scope: '/' }
    )

    console.log('Service worker registered successfully:', registration)

    // Wait for the service worker to be ready
    await navigator.serviceWorker.ready

    return registration
  } catch (error) {
    console.error('Service worker registration failed:', error)
    return null
  }
}

/**
 * Unregister all service workers (for cleanup)
 * 
 * @returns Promise<boolean>
 */
export async function unregisterServiceWorker(): Promise<boolean> {
  try {
    if (!('serviceWorker' in navigator)) {
      return false
    }

    const registrations = await navigator.serviceWorker.getRegistrations()
    
    for (const registration of registrations) {
      await registration.unregister()
    }

    console.log('Service workers unregistered')
    return true
  } catch (error) {
    console.error('Error unregistering service workers:', error)
    return false
  }
}
