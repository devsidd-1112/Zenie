/**
 * Notification System
 * 
 * Manages Firebase Cloud Messaging (FCM) notifications with:
 * - Permission requests
 * - Token management
 * - Notification frequency adaptation based on APE nudge intensity
 * - Quiet hours respect
 * - Notification display and handling
 * 
 * Requirements: 17.2.2, 17.2.3, 17.2.4
 */

import { getToken, onMessage, Messaging } from 'firebase/messaging'
import { messaging } from '../../firebase.config'
import { doc, setDoc, getDoc } from 'firebase/firestore'
import { db } from '../../firebase.config'

/**
 * Notification types supported by Zenie
 */
export type NotificationType = 
  | 'reminder' 
  | 'roast' 
  | 'motivation' 
  | 'alert' 
  | 'nudge' 
  | 'summary' 
  | 'insight'

/**
 * Notification payload interface
 */
export interface NotificationPayload {
  type: NotificationType
  title: string
  body: string
  data?: Record<string, any>
}

/**
 * Quiet hours configuration
 */
export interface QuietHours {
  enabled: boolean
  startHour: number // 0-23
  endHour: number // 0-23
}

/**
 * Notification history entry for frequency control
 */
interface NotificationHistoryEntry {
  timestamp: number
  type: NotificationType
}

/**
 * Local storage keys
 */
const STORAGE_KEYS = {
  FCM_TOKEN: 'zenie_fcm_token',
  NOTIFICATION_HISTORY: 'zenie_notification_history',
  QUIET_HOURS: 'zenie_quiet_hours'
}

/**
 * Request notification permission from the user
 * 
 * @returns Promise<boolean> - true if permission granted, false otherwise
 */
export async function requestNotificationPermission(): Promise<boolean> {
  try {
    // Check if notifications are supported
    if (!('Notification' in window)) {
      console.warn('This browser does not support notifications')
      return false
    }

    // Check if messaging is available
    if (!messaging) {
      console.warn('Firebase Messaging not supported in this browser')
      return false
    }

    // Request permission
    const permission = await Notification.requestPermission()
    
    if (permission === 'granted') {
      console.log('Notification permission granted')
      return true
    } else {
      console.log('Notification permission denied')
      return false
    }
  } catch (error) {
    console.error('Error requesting notification permission:', error)
    return false
  }
}

/**
 * Get FCM token for this device
 * 
 * @param userId - User ID to associate token with
 * @returns Promise<string | null> - FCM token or null if failed
 */
export async function getFCMToken(userId: string): Promise<string | null> {
  try {
    if (!messaging) {
      console.warn('Firebase Messaging not available')
      return null
    }

    // Check if permission is granted
    if (Notification.permission !== 'granted') {
      console.warn('Notification permission not granted')
      return null
    }

    // Get token
    const token = await getToken(messaging, {
      vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY
    })

    if (token) {
      console.log('FCM token obtained:', token)
      
      // Store token locally
      localStorage.setItem(STORAGE_KEYS.FCM_TOKEN, token)
      
      // Store token in Firestore for server-side notifications
      await saveFCMTokenToFirestore(userId, token)
      
      return token
    } else {
      console.warn('No FCM token available')
      return null
    }
  } catch (error) {
    console.error('Error getting FCM token:', error)
    return null
  }
}

/**
 * Save FCM token to Firestore
 * 
 * @param userId - User ID
 * @param token - FCM token
 */
async function saveFCMTokenToFirestore(userId: string, token: string): Promise<void> {
  try {
    const tokenDoc = doc(db, `users/${userId}/tokens/${token}`)
    await setDoc(tokenDoc, {
      token,
      createdAt: Date.now(),
      lastUsed: Date.now(),
      platform: 'web'
    })
  } catch (error) {
    console.error('Error saving FCM token to Firestore:', error)
  }
}

/**
 * Set up foreground message listener
 * 
 * Handles notifications when the app is open
 * 
 * @param callback - Function to call when message received
 */
export function setupForegroundMessageListener(
  callback: (payload: NotificationPayload) => void
): void {
  if (!messaging) {
    console.warn('Firebase Messaging not available')
    return
  }

  onMessage(messaging, (payload) => {
    console.log('Foreground message received:', payload)
    
    // Extract notification data
    const notification: NotificationPayload = {
      type: (payload.data?.type as NotificationType) || 'reminder',
      title: payload.notification?.title || 'Zenie',
      body: payload.notification?.body || '',
      data: payload.data
    }
    
    // Call the callback
    callback(notification)
    
    // Log to history for frequency control
    logNotificationToHistory(notification.type)
  })
}

/**
 * Calculate minimum interval between notifications based on nudge intensity
 * 
 * Formula: (6 - intensity) * 10 minutes
 * 
 * @param nudgeIntensity - APE nudge intensity (1-5)
 * @returns Minimum interval in milliseconds
 * 
 * Requirements: 17.2.3
 */
export function calculateNotificationInterval(nudgeIntensity: number): number {
  // Clamp intensity to valid range
  const intensity = Math.max(1, Math.min(5, nudgeIntensity))
  
  // Calculate interval: (6 - intensity) * 10 minutes
  const intervalMinutes = (6 - intensity) * 10
  
  // Convert to milliseconds
  return intervalMinutes * 60 * 1000
}

/**
 * Check if enough time has passed since last notification of this type
 * 
 * @param type - Notification type
 * @param nudgeIntensity - APE nudge intensity (1-5)
 * @returns true if notification can be sent, false otherwise
 * 
 * Requirements: 17.2.3
 */
export function canSendNotification(
  type: NotificationType,
  nudgeIntensity: number
): boolean {
  try {
    // Get notification history
    const historyJson = localStorage.getItem(STORAGE_KEYS.NOTIFICATION_HISTORY)
    const history: NotificationHistoryEntry[] = historyJson ? JSON.parse(historyJson) : []
    
    // Find last notification of this type
    const lastNotification = history
      .filter(entry => entry.type === type)
      .sort((a, b) => b.timestamp - a.timestamp)[0]
    
    if (!lastNotification) {
      // No previous notification of this type
      return true
    }
    
    // Calculate minimum interval
    const minInterval = calculateNotificationInterval(nudgeIntensity)
    
    // Check if enough time has passed
    const timeSinceLastNotification = Date.now() - lastNotification.timestamp
    
    return timeSinceLastNotification >= minInterval
  } catch (error) {
    console.error('Error checking notification frequency:', error)
    // Allow notification on error
    return true
  }
}

/**
 * Log notification to history for frequency control
 * 
 * @param type - Notification type
 */
function logNotificationToHistory(type: NotificationType): void {
  try {
    // Get existing history
    const historyJson = localStorage.getItem(STORAGE_KEYS.NOTIFICATION_HISTORY)
    const history: NotificationHistoryEntry[] = historyJson ? JSON.parse(historyJson) : []
    
    // Add new entry
    history.push({
      timestamp: Date.now(),
      type
    })
    
    // Keep only last 100 entries
    const trimmedHistory = history.slice(-100)
    
    // Save back to localStorage
    localStorage.setItem(STORAGE_KEYS.NOTIFICATION_HISTORY, JSON.stringify(trimmedHistory))
  } catch (error) {
    console.error('Error logging notification to history:', error)
  }
}

/**
 * Check if current time is within quiet hours
 * 
 * @returns true if in quiet hours, false otherwise
 * 
 * Requirements: 17.2.4
 */
export function isInQuietHours(): boolean {
  try {
    // Get quiet hours configuration
    const quietHoursJson = localStorage.getItem(STORAGE_KEYS.QUIET_HOURS)
    const quietHours: QuietHours = quietHoursJson 
      ? JSON.parse(quietHoursJson) 
      : { enabled: false, startHour: 22, endHour: 7 }
    
    if (!quietHours.enabled) {
      return false
    }
    
    // Get current hour
    const currentHour = new Date().getHours()
    
    // Check if in quiet hours
    if (quietHours.startHour < quietHours.endHour) {
      // Normal case: e.g., 22:00 to 7:00 (next day)
      return currentHour >= quietHours.startHour || currentHour < quietHours.endHour
    } else {
      // Wraps around midnight: e.g., 10:00 to 18:00
      return currentHour >= quietHours.startHour && currentHour < quietHours.endHour
    }
  } catch (error) {
    console.error('Error checking quiet hours:', error)
    return false
  }
}

/**
 * Set quiet hours configuration
 * 
 * @param quietHours - Quiet hours configuration
 * 
 * Requirements: 17.2.4
 */
export function setQuietHours(quietHours: QuietHours): void {
  try {
    localStorage.setItem(STORAGE_KEYS.QUIET_HOURS, JSON.stringify(quietHours))
  } catch (error) {
    console.error('Error setting quiet hours:', error)
  }
}

/**
 * Get quiet hours configuration
 * 
 * @returns Quiet hours configuration
 */
export function getQuietHours(): QuietHours {
  try {
    const quietHoursJson = localStorage.getItem(STORAGE_KEYS.QUIET_HOURS)
    return quietHoursJson 
      ? JSON.parse(quietHoursJson) 
      : { enabled: false, startHour: 22, endHour: 7 }
  } catch (error) {
    console.error('Error getting quiet hours:', error)
    return { enabled: false, startHour: 22, endHour: 7 }
  }
}

/**
 * Show a local notification (when app is in foreground)
 * 
 * @param payload - Notification payload
 * @param nudgeIntensity - APE nudge intensity for frequency control
 * @returns true if notification was shown, false if suppressed
 */
export function showLocalNotification(
  payload: NotificationPayload,
  nudgeIntensity: number
): boolean {
  try {
    // Check if in quiet hours
    if (isInQuietHours()) {
      console.log('Notification suppressed: quiet hours')
      return false
    }
    
    // Check frequency control
    if (!canSendNotification(payload.type, nudgeIntensity)) {
      console.log('Notification suppressed: frequency limit')
      return false
    }
    
    // Check if notifications are supported and permitted
    if (!('Notification' in window) || Notification.permission !== 'granted') {
      console.warn('Notifications not available or not permitted')
      return false
    }
    
    // Show notification
    const notification = new Notification(payload.title, {
      body: payload.body,
      icon: '/zenie-icon.png',
      badge: '/zenie-badge.png',
      tag: payload.type,
      data: payload.data,
      requireInteraction: payload.type === 'alert' || payload.type === 'roast',
      vibrate: [200, 100, 200]
    })
    
    // Handle click
    notification.onclick = () => {
      window.focus()
      notification.close()
    }
    
    // Log to history
    logNotificationToHistory(payload.type)
    
    return true
  } catch (error) {
    console.error('Error showing local notification:', error)
    return false
  }
}

/**
 * Initialize notification system
 * 
 * @param userId - User ID
 * @returns Promise<boolean> - true if initialized successfully
 */
export async function initializeNotifications(userId: string): Promise<boolean> {
  try {
    // Request permission
    const permissionGranted = await requestNotificationPermission()
    
    if (!permissionGranted) {
      return false
    }
    
    // Get FCM token
    const token = await getFCMToken(userId)
    
    if (!token) {
      return false
    }
    
    console.log('Notification system initialized successfully')
    return true
  } catch (error) {
    console.error('Error initializing notification system:', error)
    return false
  }
}

/**
 * Export all notification utilities
 */
export {
  requestNotificationPermission,
  getFCMToken,
  setupForegroundMessageListener,
  calculateNotificationInterval,
  canSendNotification,
  isInQuietHours,
  setQuietHours,
  getQuietHours,
  showLocalNotification,
  initializeNotifications
}
