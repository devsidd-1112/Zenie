/**
 * useNotifications Hook
 * 
 * React hook for managing notifications in the Zenie app.
 * Integrates with Firebase Cloud Messaging and APE state.
 * 
 * Features:
 * - Initialize FCM on mount
 * - Listen for foreground messages
 * - Respect quiet hours and frequency limits
 * - Adapt to APE nudge intensity
 * 
 * Requirements: 17.2.2, 17.2.3, 17.2.4
 */

import { useEffect, useCallback } from 'react'
import { useUserStore } from '../../stores/useUserStore'
import { useAPEStore } from '../../stores/useAPEStore'
import {
  initializeNotifications,
  setupForegroundMessageListener,
  showLocalNotification,
  NotificationPayload,
  setQuietHours as setQuietHoursConfig
} from './index'
import { toast } from 'sonner'

/**
 * Custom hook for managing notifications
 * 
 * @returns Notification utilities
 */
export function useNotifications() {
  const profile = useUserStore(state => state.profile)
  const preferences = useUserStore(state => state.preferences)
  const apeState = useAPEStore(state => state.state)

  /**
   * Initialize notification system when user logs in
   */
  useEffect(() => {
    if (!profile?.uid || !preferences.notifications) {
      return
    }

    // Initialize FCM
    initializeNotifications(profile.uid).then(success => {
      if (success) {
        console.log('Notifications initialized')
      } else {
        console.warn('Failed to initialize notifications')
      }
    })
  }, [profile?.uid, preferences.notifications])

  /**
   * Set up foreground message listener
   */
  useEffect(() => {
    if (!preferences.notifications) {
      return
    }

    // Handle foreground messages
    const handleForegroundMessage = (payload: NotificationPayload) => {
      // Show notification with frequency control
      const shown = showLocalNotification(payload, apeState.nudgeIntensity)

      if (shown) {
        // Also show toast in app
        toast(payload.title, {
          description: payload.body,
          duration: 5000
        })
      }
    }

    setupForegroundMessageListener(handleForegroundMessage)
  }, [preferences.notifications, apeState.nudgeIntensity])

  /**
   * Sync quiet hours with user preferences
   */
  useEffect(() => {
    if (preferences.quietHours) {
      setQuietHoursConfig(preferences.quietHours)
    }
  }, [preferences.quietHours])

  /**
   * Send a notification (respects quiet hours and frequency)
   */
  const sendNotification = useCallback((payload: NotificationPayload) => {
    if (!preferences.notifications) {
      return false
    }

    return showLocalNotification(payload, apeState.nudgeIntensity)
  }, [preferences.notifications, apeState.nudgeIntensity])

  return {
    sendNotification,
    notificationsEnabled: preferences.notifications,
    nudgeIntensity: apeState.nudgeIntensity
  }
}
