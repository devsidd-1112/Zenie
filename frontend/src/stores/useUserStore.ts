/**
 * User Store - Zustand Store for User Profile and Preferences
 * 
 * Manages user authentication, profile data, and preferences.
 * Integrates with Firebase Auth and Firestore with offline support via IndexedDB cache.
 * 
 * Features:
 * - Firebase Authentication (login, logout)
 * - User profile management
 * - User preferences (tone, theme, notifications, nudge intensity)
 * - Real-time Firestore sync
 * - Offline support with IndexedDB cache
 * 
 * Requirements: 13.2.1, 13.2.2
 */

import { create } from 'zustand'
import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User as FirebaseUser,
  createUserWithEmailAndPassword
} from 'firebase/auth'
import { doc, onSnapshot, Unsubscribe, setDoc } from 'firebase/firestore'
import { auth, db } from '../firebase.config'
import { cacheRead, cacheWrite } from '../lib/cache/operations'
import { mockAuth, shouldUseMockAuth } from '../lib/auth/mockAuth'
import { onAuthStateChanged as authServiceOnAuthStateChanged } from '../lib/auth/authService'

/**
 * User Profile Interface
 * 
 * Stores basic user information and metadata
 */
export interface UserProfile {
  id: string // Same as uid, for cache compatibility
  uid: string
  name: string
  avatar: string
  bio: string
  createdAt: number // Unix timestamp
}

/**
 * User Preferences Interface
 * 
 * Stores user customization settings that affect APE behavior
 */
export interface UserPreferences {
  tone: 'gentle' | 'motivational' | 'funny' | 'savage' | 'serious'
  theme: 'light' | 'dark' | 'auto'
  notifications: boolean
  nudgeIntensity: 1 | 2 | 3 | 4 | 5
  allowAPEColorChange: boolean
  quietHours?: {
    enabled: boolean
    startHour: number // 0-23
    endHour: number // 0-23
  }
}

/**
 * User Store State Interface
 */
interface UserStore {
  // State
  profile: UserProfile | null
  preferences: UserPreferences
  isAuthenticated: boolean
  isLoading: boolean
  error: string | null

  // Internal state
  _unsubscribeProfile: Unsubscribe | null
  _unsubscribePreferences: Unsubscribe | null

  // Actions
  login: (email: string, password: string) => Promise<void>
  signup: (email: string, password: string, name: string) => Promise<void>
  logout: () => Promise<void>
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>
  updatePreferences: (updates: Partial<UserPreferences>) => Promise<void>
  
  // Internal actions
  _setProfile: (profile: UserProfile | null) => void
  _setPreferences: (preferences: UserPreferences) => void
  _setAuthenticated: (isAuthenticated: boolean) => void
  _setLoading: (isLoading: boolean) => void
  _setError: (error: string | null) => void
  _setupRealtimeListeners: (userId: string) => void
  _cleanupListeners: () => void
}

/**
 * Default user preferences
 */
const defaultPreferences: UserPreferences = {
  tone: 'motivational',
  theme: 'auto',
  notifications: true,
  nudgeIntensity: 3,
  allowAPEColorChange: true,
  quietHours: {
    enabled: false,
    startHour: 22,
    endHour: 7
  }
}

/**
 * User Store
 * 
 * Zustand store for managing user authentication, profile, and preferences
 */
export const useUserStore = create<UserStore>((set, get) => ({
  // Initial state
  profile: null,
  preferences: defaultPreferences,
  isAuthenticated: false,
  isLoading: true,
  error: null,
  _unsubscribeProfile: null,
  _unsubscribePreferences: null,

  /**
   * Login with email and password
   * 
   * Authenticates user with Firebase Auth and sets up real-time listeners
   * for profile and preferences data.
   * 
   * @param email - User email
   * @param password - User password
   * @throws Error with user-friendly message on authentication failure
   */
  login: async (email: string, password: string) => {
    try {
      set({ isLoading: true, error: null })

      // Authenticate with Firebase
      const userCredential = await signInWithEmailAndPassword(auth, email, password)
      const user = userCredential.user

      // Setup real-time listeners for user data
      get()._setupRealtimeListeners(user.uid)

      set({ isAuthenticated: true, isLoading: false })
    } catch (error: any) {
      console.error('Login error:', error)

      // Map Firebase error codes to user-friendly messages
      let errorMessage = 'Authentication failed. Please try again.'

      if (error.code === 'auth/user-not-found') {
        errorMessage = 'No account found with this email.'
      } else if (error.code === 'auth/wrong-password') {
        errorMessage = 'Incorrect password.'
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'Invalid email address.'
      } else if (error.code === 'auth/user-disabled') {
        errorMessage = 'This account has been disabled.'
      } else if (error.code === 'auth/network-request-failed') {
        errorMessage = 'Network error. Please check your connection.'
      } else if (error.code === 'auth/too-many-requests') {
        errorMessage = 'Too many failed attempts. Please try again later.'
      }

      set({ error: errorMessage, isLoading: false, isAuthenticated: false })
      throw new Error(errorMessage)
    }
  },

  /**
   * Sign up with email and password
   * 
   * Creates a new user account and initializes profile and preferences
   * 
   * @param email - User email
   * @param password - User password
   * @param name - User display name
   * @throws Error with user-friendly message on signup failure
   */
  signup: async (email: string, password: string, name: string) => {
    try {
      set({ isLoading: true, error: null })

      // Create user account
      const userCredential = await createUserWithEmailAndPassword(auth, email, password)
      const user = userCredential.user

      // Create initial profile
      const initialProfile: UserProfile = {
        id: user.uid,
        uid: user.uid,
        name: name.trim(),
        avatar: '',
        bio: '',
        createdAt: Date.now()
      }

      // Save profile to Firestore via cache
      await cacheWrite('users', initialProfile, 'users', 'create')

      // Setup real-time listeners
      get()._setupRealtimeListeners(user.uid)

      set({ 
        profile: initialProfile,
        preferences: defaultPreferences,
        isAuthenticated: true, 
        isLoading: false 
      })
    } catch (error: any) {
      console.error('Signup error:', error)

      let errorMessage = 'Signup failed. Please try again.'

      if (error.code === 'auth/email-already-in-use') {
        errorMessage = 'An account with this email already exists.'
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'Invalid email address.'
      } else if (error.code === 'auth/weak-password') {
        errorMessage = 'Password is too weak. Use at least 6 characters.'
      } else if (error.code === 'auth/network-request-failed') {
        errorMessage = 'Network error. Please check your connection.'
      }

      set({ error: errorMessage, isLoading: false, isAuthenticated: false })
      throw new Error(errorMessage)
    }
  },

  /**
   * Logout current user
   * 
   * Signs out from Firebase Auth and cleans up listeners and state
   */
  logout: async () => {
    try {
      set({ isLoading: true, error: null })

      // Cleanup real-time listeners
      get()._cleanupListeners()

      // Sign out from Firebase
      await signOut(auth)

      // Reset state
      set({
        profile: null,
        preferences: defaultPreferences,
        isAuthenticated: false,
        isLoading: false,
        error: null
      })
    } catch (error: any) {
      console.error('Logout error:', error)

      let errorMessage = 'Logout failed. Please try again.'

      if (error.code === 'auth/network-request-failed') {
        errorMessage = 'Network error. Please check your connection.'
      }

      set({ error: errorMessage, isLoading: false })
      throw new Error(errorMessage)
    }
  },

  /**
   * Update user profile
   * 
   * Updates profile fields and syncs to Firestore via cache
   * 
   * @param updates - Partial profile updates
   */
  updateProfile: async (updates: Partial<UserProfile>) => {
    try {
      const currentProfile = get().profile

      if (!currentProfile) {
        throw new Error('No user profile found. Please log in.')
      }

      // Merge updates with current profile
      const updatedProfile: UserProfile = {
        ...currentProfile,
        ...updates,
        id: currentProfile.id, // Ensure id is not changed
        uid: currentProfile.uid // Ensure uid is not changed
      }

      // Update cache and queue for Firestore sync
      await cacheWrite('users', updatedProfile, 'users', 'update')

      // Update local state
      set({ profile: updatedProfile, error: null })
    } catch (error: any) {
      console.error('Update profile error:', error)

      let errorMessage = 'Failed to update profile. Please try again.'

      if (error.code === 'permission-denied') {
        errorMessage = 'Session expired. Please log in again.'
      } else if (error.code === 'unavailable') {
        errorMessage = 'Offline. Changes will sync when online.'
      }

      set({ error: errorMessage })
      throw new Error(errorMessage)
    }
  },

  /**
   * Update user preferences
   * 
   * Updates preference fields and syncs to Firestore via cache.
   * Note: Preferences are stored in Firestore as a subcollection but
   * managed in memory in the store.
   * 
   * @param updates - Partial preference updates
   */
  updatePreferences: async (updates: Partial<UserPreferences>) => {
    try {
      const currentProfile = get().profile
      const currentPreferences = get().preferences

      if (!currentProfile) {
        throw new Error('No user profile found. Please log in.')
      }

      // Merge updates with current preferences
      const updatedPreferences: UserPreferences = {
        ...currentPreferences,
        ...updates
      }

      // Write directly to Firestore (preferences are not cached in IndexedDB)
      const preferencesRef = doc(db, 'users', currentProfile.uid, 'preferences', 'settings')
      await setDoc(preferencesRef, updatedPreferences, { merge: true })

      // Update local state
      set({ preferences: updatedPreferences, error: null })
    } catch (error: any) {
      console.error('Update preferences error:', error)

      let errorMessage = 'Failed to update preferences. Please try again.'

      if (error.code === 'permission-denied') {
        errorMessage = 'Session expired. Please log in again.'
      } else if (error.code === 'unavailable') {
        errorMessage = 'Offline. Changes will sync when online.'
      }

      set({ error: errorMessage })
      throw new Error(errorMessage)
    }
  },

  /**
   * Internal: Set profile state
   */
  _setProfile: (profile: UserProfile | null) => {
    set({ profile })
  },

  /**
   * Internal: Set preferences state
   */
  _setPreferences: (preferences: UserPreferences) => {
    set({ preferences })
  },

  /**
   * Internal: Set authenticated state
   */
  _setAuthenticated: (isAuthenticated: boolean) => {
    set({ isAuthenticated })
  },

  /**
   * Internal: Set loading state
   */
  _setLoading: (isLoading: boolean) => {
    set({ isLoading })
  },

  /**
   * Internal: Set error state
   */
  _setError: (error: string | null) => {
    set({ error })
  },

  /**
   * Internal: Setup real-time Firestore listeners
   * 
   * Sets up listeners for profile and preferences that update
   * the store when data changes in Firestore (multi-device sync)
   * 
   * @param userId - User ID to listen to
   */
  _setupRealtimeListeners: (userId: string) => {
    // Cleanup existing listeners first
    get()._cleanupListeners()

    // Listen to profile changes
    const profileRef = doc(db, 'users', userId)
    const unsubscribeProfile = onSnapshot(
      profileRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data()
          const profile: UserProfile = {
            id: userId,
            uid: userId,
            name: data.name || '',
            avatar: data.avatar || '',
            bio: data.bio || '',
            createdAt: data.createdAt?.toMillis?.() || Date.now()
          }
          set({ profile })
        }
      },
      (error) => {
        console.error('Profile listener error:', error)
      }
    )

    // Listen to preferences changes
    const preferencesRef = doc(db, 'users', userId, 'preferences', 'settings')
    const unsubscribePreferences = onSnapshot(
      preferencesRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data()
          const preferences: UserPreferences = {
            tone: data.tone || 'motivational',
            theme: data.theme || 'auto',
            notifications: data.notifications ?? true,
            nudgeIntensity: data.nudgeIntensity || 3,
            allowAPEColorChange: data.allowAPEColorChange ?? true
          }
          set({ preferences })
        } else {
          // Use defaults if preferences don't exist yet
          set({ preferences: defaultPreferences })
        }
      },
      (error) => {
        console.error('Preferences listener error:', error)
      }
    )

    // Store unsubscribe functions
    set({
      _unsubscribeProfile: unsubscribeProfile,
      _unsubscribePreferences: unsubscribePreferences
    })
  },

  /**
   * Internal: Cleanup real-time listeners
   * 
   * Unsubscribes from Firestore listeners to prevent memory leaks
   */
  _cleanupListeners: () => {
    const { _unsubscribeProfile, _unsubscribePreferences } = get()

    if (_unsubscribeProfile) {
      _unsubscribeProfile()
    }

    if (_unsubscribePreferences) {
      _unsubscribePreferences()
    }

    set({
      _unsubscribeProfile: null,
      _unsubscribePreferences: null
    })
  }
}))

/**
 * Initialize auth state listener
 * 
 * Sets up Firebase Auth state observer that automatically
 * logs in the user when the app starts if they have a valid session
 * 
 * Call this once when the app initializes
 */
export function initializeAuthListener() {
  authServiceOnAuthStateChanged(async (user: any) => {
    const store = useUserStore.getState()

    if (user) {
      // User is signed in
      console.log('Auth state: User signed in', user.uid)

      // Try to load profile from Firestore first
      if (!shouldUseMockAuth()) {
        try {
          const profileDoc = await cacheRead('users', user.uid, 'users')
          if (profileDoc) {
            store._setProfile(profileDoc as UserProfile)
          } else {
            // If no profile in cache, create a temporary one
            const tempProfile: UserProfile = {
              id: user.uid,
              uid: user.uid,
              name: user.name || 'User',
              avatar: '',
              bio: '',
              createdAt: Date.now()
            }
            store._setProfile(tempProfile)
          }
          
          // Setup real-time listeners to get updates from Firestore
          store._setupRealtimeListeners(user.uid)
        } catch (error) {
          console.error('Error loading profile:', error)
          // Create temporary profile on error
          const tempProfile: UserProfile = {
            id: user.uid,
            uid: user.uid,
            name: user.name || 'User',
            avatar: '',
            bio: '',
            createdAt: Date.now()
          }
          store._setProfile(tempProfile)
        }
      } else {
        // Mock auth - create profile from mock user
        const profile: UserProfile = {
          id: user.uid,
          uid: user.uid,
          name: user.name || 'User',
          avatar: '',
          bio: '',
          createdAt: Date.now()
        }
        store._setProfile(profile)
      }

      store._setAuthenticated(true)
      store._setLoading(false)
    } else {
      // User is signed out
      console.log('Auth state: User signed out')

      store._cleanupListeners()
      store._setProfile(null)
      store._setPreferences(defaultPreferences)
      store._setAuthenticated(false)
      store._setLoading(false)
    }
  })
}
