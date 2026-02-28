/**
 * Network Status Monitoring
 * 
 * Monitors online/offline status and triggers sync queue processing
 */

import { processSyncQueue } from '../cache/operations'

let isOnline = navigator.onLine
let onlineCallback: (() => void) | null = null
let offlineCallback: (() => void) | null = null

/**
 * Get current online status
 */
export function getOnlineStatus(): boolean {
  return isOnline
}

/**
 * Handle online event
 */
function handleOnline() {
  console.log('Network status: ONLINE')
  isOnline = true
  
  // Trigger sync queue processing
  processSyncQueue().catch(error => {
    console.error('Error processing sync queue on reconnect:', error)
  })
  
  // Call custom callback if set
  if (onlineCallback) {
    onlineCallback()
  }
  
  // Dispatch custom event for UI updates
  window.dispatchEvent(new CustomEvent('network-status-change', { 
    detail: { online: true } 
  }))
}

/**
 * Handle offline event
 */
function handleOffline() {
  console.log('Network status: OFFLINE')
  isOnline = false
  
  // Call custom callback if set
  if (offlineCallback) {
    offlineCallback()
  }
  
  // Dispatch custom event for UI updates
  window.dispatchEvent(new CustomEvent('network-status-change', { 
    detail: { online: false } 
  }))
}

/**
 * Set up network status listeners
 */
export function setupNetworkListeners(): void {
  console.log('Setting up network status listeners')
  
  // Remove existing listeners if any
  window.removeEventListener('online', handleOnline)
  window.removeEventListener('offline', handleOffline)
  
  // Add new listeners
  window.addEventListener('online', handleOnline)
  window.addEventListener('offline', handleOffline)
  
  // Log initial status
  console.log(`Initial network status: ${isOnline ? 'ONLINE' : 'OFFLINE'}`)
}

/**
 * Clean up network status listeners
 */
export function cleanupNetworkListeners(): void {
  console.log('Cleaning up network status listeners')
  
  window.removeEventListener('online', handleOnline)
  window.removeEventListener('offline', handleOffline)
  
  onlineCallback = null
  offlineCallback = null
}

/**
 * Set custom callbacks for online/offline events
 */
export function setNetworkCallbacks(
  onOnline?: () => void,
  onOffline?: () => void
): void {
  if (onOnline) {
    onlineCallback = onOnline
  }
  if (onOffline) {
    offlineCallback = onOffline
  }
}

/**
 * Force check network status
 */
export function checkNetworkStatus(): boolean {
  const currentStatus = navigator.onLine
  
  if (currentStatus !== isOnline) {
    // Status changed, trigger appropriate handler
    if (currentStatus) {
      handleOnline()
    } else {
      handleOffline()
    }
  }
  
  return currentStatus
}
