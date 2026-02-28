/**
 * Firebase Configuration and Initialization
 * 
 * This file initializes Firebase services for the Zenie app:
 * - Authentication (Auth)
 * - Firestore Database
 * - Cloud Functions
 * - Cloud Storage
 * - Firebase Cloud Messaging (FCM)
 */

import { initializeApp, FirebaseApp } from 'firebase/app'
import { getAuth, Auth, connectAuthEmulator } from 'firebase/auth'
import { getFirestore, Firestore, connectFirestoreEmulator } from 'firebase/firestore'
import { getFunctions, Functions, connectFunctionsEmulator } from 'firebase/functions'
import { getStorage, FirebaseStorage, connectStorageEmulator } from 'firebase/storage'
import { getMessaging, Messaging, isSupported } from 'firebase/messaging'

/**
 * Firebase configuration interface
 */
export interface FirebaseConfig {
  apiKey: string
  authDomain: string
  projectId: string
  storageBucket: string
  messagingSenderId: string
  appId: string
  measurementId?: string
}

/**
 * Firebase configuration from environment variables
 * 
 * In production, these should be set via environment variables.
 * For development, you can use a .env file or Firebase emulator.
 */
const firebaseConfig: FirebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'zenie-dev',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID
}

/**
 * Check if we should use Firebase emulators
 * Set VITE_USE_FIREBASE_EMULATOR=true in development
 */
const useEmulator = import.meta.env.VITE_USE_FIREBASE_EMULATOR === 'true'

/**
 * Initialize Firebase app
 */
export const app: FirebaseApp = initializeApp(firebaseConfig)

/**
 * Initialize Firebase Authentication
 */
export const auth: Auth = getAuth(app)

/**
 * Initialize Firestore Database
 */
export const db: Firestore = getFirestore(app)

/**
 * Initialize Cloud Functions
 */
export const functions: Functions = getFunctions(app)

/**
 * Initialize Cloud Storage
 */
export const storage: FirebaseStorage = getStorage(app)

/**
 * Initialize Firebase Cloud Messaging (FCM)
 * Only available in browsers that support it
 * Not needed for native apps (Capacitor handles push notifications)
 */
let messaging: Messaging | null = null

// Check if we're running in a native app
const isNativeApp = window.location.protocol === 'capacitor:' || window.location.protocol === 'ionic:'

// Only initialize messaging for web, not native apps
if (!isNativeApp) {
  // Check if messaging is supported before initializing
  isSupported().then((supported) => {
    if (supported) {
      messaging = getMessaging(app)
    }
  }).catch((error) => {
    console.warn('Firebase Messaging not supported:', error)
  })
}

export { messaging }

/**
 * Connect to Firebase emulators in development
 */
if (useEmulator) {
  console.log('🔧 Using Firebase Emulators')
  
  // Connect to Auth emulator
  connectAuthEmulator(auth, 'http://localhost:9099', { disableWarnings: true })
  
  // Connect to Firestore emulator
  connectFirestoreEmulator(db, 'localhost', 8080)
  
  // Connect to Functions emulator
  connectFunctionsEmulator(functions, 'localhost', 5001)
  
  // Connect to Storage emulator
  connectStorageEmulator(storage, 'localhost', 9199)
}

/**
 * Export Firebase configuration for reference
 */
export { firebaseConfig }
