/**
 * App Initialization
 * 
 * Handles initialization of all stores, sync, and listeners when the app starts
 */

import { initializeAuthListener } from '../../stores/useUserStore';
import { initializeAPE } from '../../stores/useAPEStore';
import { initializeTaskStore } from '../../stores/useTaskStore';
import { initializeFocusStore } from '../../stores/useFocusStore';
import { initializeCANE } from '../../stores/useCANEStore';
import { initializeDiaryStore } from '../../stores/useDiaryStore';
import { initializeAnalyticsStore } from '../../stores/useAnalyticsStore';
import { initializeAttendanceStore } from '../../stores/useAttendanceStore';
import { initializeNotesStore } from '../../stores/useNotesStore';
import { initializeLazyModeStore } from '../../stores/useLazyModeStore';
import { setupNetworkListeners } from '../sync/networkStatus';
import { setupAllListeners } from '../sync/realtimeSync';
import { initializeThemeSystem } from '../theme/colorSchemes';
import { registerServiceWorker } from '../notifications/registerServiceWorker';

let isInitialized = false;

/**
 * Initialize the entire Zenie app
 * Sets up all stores, listeners, and sync
 */
export async function initializeApp(): Promise<void> {
  if (isInitialized) {
    console.log('App already initialized');
    return;
  }

  console.log('Initializing Zenie app...');

  try {
    // Initialize theme system
    initializeThemeSystem();
    console.log('✓ Theme system initialized');

    // Register service worker for push notifications
    await registerServiceWorker();
    console.log('✓ Service worker registered');

    // Initialize network status monitoring
    setupNetworkListeners();
    console.log('✓ Network listeners set up');

    // Initialize auth listener (this will trigger other initializations when user logs in)
    initializeAuthListener();
    console.log('✓ Auth listener initialized');

    isInitialized = true;
    console.log('✓ Zenie app initialized successfully');
  } catch (error) {
    console.error('Error initializing app:', error);
    throw error;
  }
}

/**
 * Initialize all stores for a logged-in user
 * Called automatically by the auth listener when user logs in
 */
export async function initializeUserStores(userId: string): Promise<void> {
  console.log('Initializing user stores for:', userId);

  try {
    // Initialize all stores in parallel
    await Promise.all([
      initializeAPE(userId),
      initializeTaskStore(userId),
      initializeFocusStore(userId),
      initializeCANE(userId),
      initializeDiaryStore(userId),
      initializeAnalyticsStore(userId),
      initializeAttendanceStore(userId),
      initializeNotesStore(userId),
      initializeLazyModeStore(userId)
    ]);

    console.log('✓ All user stores initialized');

    // Set up real-time Firestore listeners
    setupAllListeners(userId);
    console.log('✓ Real-time listeners set up');

  } catch (error) {
    console.error('Error initializing user stores:', error);
    throw error;
  }
}

/**
 * Check if app is initialized
 */
export function isAppInitialized(): boolean {
  return isInitialized;
}
