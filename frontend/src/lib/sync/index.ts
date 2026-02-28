/**
 * Sync Utilities Index
 * 
 * Central export point for all sync-related utilities
 */

export {
  setupAllListeners,
  cleanupAllListeners,
  setupUserListener,
  setupAPEListener,
  setupTasksListener,
  setupFocusListener,
  setupCANEListener,
  setupExamsListener,
  setupDiaryListener,
  setupAnalyticsListener,
  setupAttendanceListener,
  setupNotesListener
} from './realtimeSync'

export {
  getOnlineStatus,
  setupNetworkListeners,
  cleanupNetworkListeners,
  setNetworkCallbacks,
  checkNetworkStatus
} from './networkStatus'
