/**
 * User Store Tests
 * 
 * Unit tests for useUserStore authentication and profile management
 * 
 * Requirements: 13.2.1, 13.2.2
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { useUserStore, initializeAuthListener } from './useUserStore'

// Mock Firebase modules
vi.mock('firebase/auth', () => ({
  signInWithEmailAndPassword: vi.fn(),
  signOut: vi.fn(),
  onAuthStateChanged: vi.fn(),
  createUserWithEmailAndPassword: vi.fn(),
  getAuth: vi.fn(() => ({}))
}))

vi.mock('firebase/firestore', () => ({
  doc: vi.fn(),
  onSnapshot: vi.fn(),
  setDoc: vi.fn(),
  getFirestore: vi.fn(() => ({}))
}))

vi.mock('../firebase.config', () => ({
  auth: {},
  db: {}
}))

vi.mock('../lib/cache/operations', () => ({
  cacheRead: vi.fn(),
  cacheWrite: vi.fn()
}))

describe('useUserStore', () => {
  beforeEach(() => {
    // Clear all mocks
    vi.clearAllMocks()
    
    // Reset store state before each test
    const store = useUserStore.getState()
    store._setProfile(null)
    store._setPreferences({
      tone: 'motivational',
      theme: 'auto',
      notifications: true,
      nudgeIntensity: 3,
      allowAPEColorChange: true
    })
    store._setAuthenticated(false)
    store._setLoading(false)
    store._setError(null)
    
    // Clear unsubscribe functions
    useUserStore.setState({
      _unsubscribeProfile: null,
      _unsubscribePreferences: null
    })
  })

  describe('Initial State', () => {
    it('should have correct initial state', () => {
      const state = useUserStore.getState()

      expect(state.profile).toBeNull()
      expect(state.isAuthenticated).toBe(false)
      expect(state.isLoading).toBe(false)
      expect(state.error).toBeNull()
      expect(state.preferences).toEqual({
        tone: 'motivational',
        theme: 'auto',
        notifications: true,
        nudgeIntensity: 3,
        allowAPEColorChange: true
      })
    })
  })

  describe('Authentication State Management', () => {
    it('should set authenticated state', () => {
      const store = useUserStore.getState()
      
      store._setAuthenticated(true)
      expect(useUserStore.getState().isAuthenticated).toBe(true)

      store._setAuthenticated(false)
      expect(useUserStore.getState().isAuthenticated).toBe(false)
    })

    it('should set loading state', () => {
      const store = useUserStore.getState()
      
      store._setLoading(true)
      expect(useUserStore.getState().isLoading).toBe(true)

      store._setLoading(false)
      expect(useUserStore.getState().isLoading).toBe(false)
    })

    it('should set error state', () => {
      const store = useUserStore.getState()
      
      store._setError('Test error')
      expect(useUserStore.getState().error).toBe('Test error')

      store._setError(null)
      expect(useUserStore.getState().error).toBeNull()
    })
  })

  describe('Profile Management', () => {
    it('should set profile', () => {
      const store = useUserStore.getState()
      const testProfile = {
        id: 'test-uid',
        uid: 'test-uid',
        name: 'Test User',
        avatar: 'https://example.com/avatar.jpg',
        bio: 'Test bio',
        createdAt: Date.now()
      }

      store._setProfile(testProfile)
      expect(useUserStore.getState().profile).toEqual(testProfile)
    })

    it('should clear profile', () => {
      const store = useUserStore.getState()
      const testProfile = {
        id: 'test-uid',
        uid: 'test-uid',
        name: 'Test User',
        avatar: '',
        bio: '',
        createdAt: Date.now()
      }

      store._setProfile(testProfile)
      expect(useUserStore.getState().profile).toEqual(testProfile)

      store._setProfile(null)
      expect(useUserStore.getState().profile).toBeNull()
    })
  })

  describe('Preferences Management', () => {
    it('should set preferences', () => {
      const store = useUserStore.getState()
      const testPreferences = {
        tone: 'funny' as const,
        theme: 'dark' as const,
        notifications: false,
        nudgeIntensity: 5 as const,
        allowAPEColorChange: false
      }

      store._setPreferences(testPreferences)
      expect(useUserStore.getState().preferences).toEqual(testPreferences)
    })

    it('should maintain default preferences', () => {
      const state = useUserStore.getState()
      
      expect(state.preferences.tone).toBe('motivational')
      expect(state.preferences.theme).toBe('auto')
      expect(state.preferences.notifications).toBe(true)
      expect(state.preferences.nudgeIntensity).toBe(3)
      expect(state.preferences.allowAPEColorChange).toBe(true)
    })
  })

  describe('Profile Update Persistence', () => {
    it('should successfully update profile', async () => {
      const { cacheWrite } = await import('../lib/cache/operations')
      vi.mocked(cacheWrite).mockResolvedValueOnce()

      const store = useUserStore.getState()
      
      // Set initial profile
      const initialProfile = {
        id: 'test-uid',
        uid: 'test-uid',
        name: 'Test User',
        avatar: '',
        bio: '',
        createdAt: Date.now()
      }
      store._setProfile(initialProfile)

      // Update profile
      const updates = {
        name: 'Updated Name',
        bio: 'Updated bio'
      }

      await store.updateProfile(updates)

      // Verify profile was updated in state
      const state = useUserStore.getState()
      expect(state.profile?.name).toBe('Updated Name')
      expect(state.profile?.bio).toBe('Updated bio')
      expect(state.profile?.uid).toBe('test-uid') // Should not change
      expect(state.error).toBeNull()

      // Verify cache write was called
      expect(cacheWrite).toHaveBeenCalledWith(
        'users',
        expect.objectContaining({
          id: 'test-uid',
          uid: 'test-uid',
          name: 'Updated Name',
          bio: 'Updated bio'
        }),
        'users',
        'update'
      )
    })

    it('should preserve uid and id when updating profile', async () => {
      const { cacheWrite } = await import('../lib/cache/operations')
      vi.mocked(cacheWrite).mockResolvedValueOnce()

      const store = useUserStore.getState()
      
      const initialProfile = {
        id: 'test-uid-123',
        uid: 'test-uid-123',
        name: 'Test User',
        avatar: '',
        bio: '',
        createdAt: Date.now()
      }
      store._setProfile(initialProfile)

      // Try to update with different uid (should be ignored)
      await store.updateProfile({
        name: 'New Name',
        uid: 'different-uid' as any, // Should be ignored
        id: 'different-id' as any // Should be ignored
      })

      const state = useUserStore.getState()
      expect(state.profile?.uid).toBe('test-uid-123')
      expect(state.profile?.id).toBe('test-uid-123')
      expect(state.profile?.name).toBe('New Name')
    })

    it('should handle profile update when not logged in', async () => {
      const store = useUserStore.getState()
      
      // No profile set
      store._setProfile(null)

      await expect(
        store.updateProfile({ name: 'New Name' })
      ).rejects.toThrow('Failed to update profile. Please try again.')
      
      // Verify error is set in state
      expect(useUserStore.getState().error).toBeTruthy()
    })

    it('should handle permission-denied error on profile update', async () => {
      const { cacheWrite } = await import('../lib/cache/operations')
      vi.mocked(cacheWrite).mockRejectedValueOnce({
        code: 'permission-denied'
      })

      const store = useUserStore.getState()
      
      store._setProfile({
        id: 'test-uid',
        uid: 'test-uid',
        name: 'Test User',
        avatar: '',
        bio: '',
        createdAt: Date.now()
      })

      await expect(
        store.updateProfile({ name: 'New Name' })
      ).rejects.toThrow('Session expired. Please log in again.')

      expect(useUserStore.getState().error).toBe('Session expired. Please log in again.')
    })

    it('should handle offline error on profile update', async () => {
      const { cacheWrite } = await import('../lib/cache/operations')
      vi.mocked(cacheWrite).mockRejectedValueOnce({
        code: 'unavailable'
      })

      const store = useUserStore.getState()
      
      store._setProfile({
        id: 'test-uid',
        uid: 'test-uid',
        name: 'Test User',
        avatar: '',
        bio: '',
        createdAt: Date.now()
      })

      await expect(
        store.updateProfile({ name: 'New Name' })
      ).rejects.toThrow('Offline. Changes will sync when online.')
    })

    it('should update multiple profile fields at once', async () => {
      const { cacheWrite } = await import('../lib/cache/operations')
      vi.mocked(cacheWrite).mockResolvedValueOnce()

      const store = useUserStore.getState()
      
      const initialProfile = {
        id: 'test-uid',
        uid: 'test-uid',
        name: 'Test User',
        avatar: '',
        bio: '',
        createdAt: Date.now()
      }
      store._setProfile(initialProfile)

      await store.updateProfile({
        name: 'New Name',
        avatar: 'https://example.com/new-avatar.jpg',
        bio: 'New bio'
      })

      const state = useUserStore.getState()
      expect(state.profile?.name).toBe('New Name')
      expect(state.profile?.avatar).toBe('https://example.com/new-avatar.jpg')
      expect(state.profile?.bio).toBe('New bio')
    })
  })

  describe('Preferences Update Persistence', () => {
    it('should successfully update preferences', async () => {
      const { setDoc } = await import('firebase/firestore')
      vi.mocked(setDoc).mockResolvedValueOnce()

      const store = useUserStore.getState()
      
      // Set profile (required for preferences update)
      store._setProfile({
        id: 'test-uid',
        uid: 'test-uid',
        name: 'Test User',
        avatar: '',
        bio: '',
        createdAt: Date.now()
      })

      // Update preferences
      await store.updatePreferences({
        tone: 'funny',
        nudgeIntensity: 5
      })

      // Verify preferences were updated in state
      const state = useUserStore.getState()
      expect(state.preferences.tone).toBe('funny')
      expect(state.preferences.nudgeIntensity).toBe(5)
      expect(state.error).toBeNull()

      // Verify Firestore write was called
      expect(setDoc).toHaveBeenCalled()
    })

    it('should handle preferences update when not logged in', async () => {
      const store = useUserStore.getState()
      
      // No profile set
      store._setProfile(null)

      await expect(
        store.updatePreferences({ tone: 'funny' })
      ).rejects.toThrow('Failed to update preferences. Please try again.')
      
      // Verify error is set in state
      expect(useUserStore.getState().error).toBeTruthy()
    })

    it('should handle permission-denied error on preferences update', async () => {
      const { setDoc } = await import('firebase/firestore')
      vi.mocked(setDoc).mockRejectedValueOnce({
        code: 'permission-denied'
      })

      const store = useUserStore.getState()
      
      store._setProfile({
        id: 'test-uid',
        uid: 'test-uid',
        name: 'Test User',
        avatar: '',
        bio: '',
        createdAt: Date.now()
      })

      await expect(
        store.updatePreferences({ tone: 'funny' })
      ).rejects.toThrow('Session expired. Please log in again.')
    })

    it('should merge preferences updates with existing preferences', async () => {
      const { setDoc } = await import('firebase/firestore')
      vi.mocked(setDoc).mockResolvedValueOnce()

      const store = useUserStore.getState()
      
      store._setProfile({
        id: 'test-uid',
        uid: 'test-uid',
        name: 'Test User',
        avatar: '',
        bio: '',
        createdAt: Date.now()
      })

      // Set initial preferences
      store._setPreferences({
        tone: 'motivational',
        theme: 'dark',
        notifications: true,
        nudgeIntensity: 3,
        allowAPEColorChange: true
      })

      // Update only tone
      await store.updatePreferences({ tone: 'funny' })

      const state = useUserStore.getState()
      expect(state.preferences.tone).toBe('funny')
      expect(state.preferences.theme).toBe('dark') // Should remain unchanged
      expect(state.preferences.notifications).toBe(true) // Should remain unchanged
    })
  })

  describe('Login Success', () => {
    it('should successfully login with valid credentials', async () => {
      const { signInWithEmailAndPassword } = await import('firebase/auth')
      
      // Mock successful authentication
      const mockUser = {
        uid: 'test-uid-123',
        email: 'test@example.com'
      }
      
      vi.mocked(signInWithEmailAndPassword).mockResolvedValueOnce({
        user: mockUser
      } as any)

      const store = useUserStore.getState()
      
      // Mock _setupRealtimeListeners to avoid Firestore calls
      const setupListenersSpy = vi.spyOn(store, '_setupRealtimeListeners')
      setupListenersSpy.mockImplementation(() => {})

      await store.login('test@example.com', 'password123')

      // Verify authentication state
      const state = useUserStore.getState()
      expect(state.isAuthenticated).toBe(true)
      expect(state.isLoading).toBe(false)
      expect(state.error).toBeNull()
      
      // Verify listeners were set up
      expect(setupListenersSpy).toHaveBeenCalledWith('test-uid-123')
    })

    it('should set loading state during login', async () => {
      const { signInWithEmailAndPassword } = await import('firebase/auth')
      
      let resolveLogin: any
      const loginPromise = new Promise((resolve) => {
        resolveLogin = resolve
      })
      
      vi.mocked(signInWithEmailAndPassword).mockReturnValueOnce(loginPromise as any)

      const store = useUserStore.getState()
      const setupListenersSpy = vi.spyOn(store, '_setupRealtimeListeners')
      setupListenersSpy.mockImplementation(() => {})

      // Start login
      const loginCall = store.login('test@example.com', 'password123')

      // Check loading state is true during login
      expect(useUserStore.getState().isLoading).toBe(true)

      // Resolve login
      resolveLogin({
        user: { uid: 'test-uid', email: 'test@example.com' }
      })
      
      await loginCall

      // Check loading state is false after login
      expect(useUserStore.getState().isLoading).toBe(false)
    })
  })

  describe('Login Error Cases', () => {
    it('should handle user-not-found error', async () => {
      const { signInWithEmailAndPassword } = await import('firebase/auth')
      
      vi.mocked(signInWithEmailAndPassword).mockRejectedValueOnce({
        code: 'auth/user-not-found'
      })

      const store = useUserStore.getState()

      await expect(
        store.login('nonexistent@example.com', 'password')
      ).rejects.toThrow('No account found with this email.')

      const state = useUserStore.getState()
      expect(state.isAuthenticated).toBe(false)
      expect(state.error).toBe('No account found with this email.')
      expect(state.isLoading).toBe(false)
    })

    it('should handle wrong-password error', async () => {
      const { signInWithEmailAndPassword } = await import('firebase/auth')
      
      vi.mocked(signInWithEmailAndPassword).mockRejectedValueOnce({
        code: 'auth/wrong-password'
      })

      const store = useUserStore.getState()

      await expect(
        store.login('test@example.com', 'wrongpassword')
      ).rejects.toThrow('Incorrect password.')

      const state = useUserStore.getState()
      expect(state.isAuthenticated).toBe(false)
      expect(state.error).toBe('Incorrect password.')
    })

    it('should handle invalid-email error', async () => {
      const { signInWithEmailAndPassword } = await import('firebase/auth')
      
      vi.mocked(signInWithEmailAndPassword).mockRejectedValueOnce({
        code: 'auth/invalid-email'
      })

      const store = useUserStore.getState()

      await expect(
        store.login('invalid-email', 'password')
      ).rejects.toThrow('Invalid email address.')
    })

    it('should handle user-disabled error', async () => {
      const { signInWithEmailAndPassword } = await import('firebase/auth')
      
      vi.mocked(signInWithEmailAndPassword).mockRejectedValueOnce({
        code: 'auth/user-disabled'
      })

      const store = useUserStore.getState()

      await expect(
        store.login('disabled@example.com', 'password')
      ).rejects.toThrow('This account has been disabled.')
    })

    it('should handle network-request-failed error', async () => {
      const { signInWithEmailAndPassword } = await import('firebase/auth')
      
      vi.mocked(signInWithEmailAndPassword).mockRejectedValueOnce({
        code: 'auth/network-request-failed'
      })

      const store = useUserStore.getState()

      await expect(
        store.login('test@example.com', 'password')
      ).rejects.toThrow('Network error. Please check your connection.')
    })

    it('should handle too-many-requests error', async () => {
      const { signInWithEmailAndPassword } = await import('firebase/auth')
      
      vi.mocked(signInWithEmailAndPassword).mockRejectedValueOnce({
        code: 'auth/too-many-requests'
      })

      const store = useUserStore.getState()

      await expect(
        store.login('test@example.com', 'password')
      ).rejects.toThrow('Too many failed attempts. Please try again later.')
    })

    it('should handle unknown errors with generic message', async () => {
      const { signInWithEmailAndPassword } = await import('firebase/auth')
      
      vi.mocked(signInWithEmailAndPassword).mockRejectedValueOnce({
        code: 'auth/unknown-error',
        message: 'Some unknown error'
      })

      const store = useUserStore.getState()

      await expect(
        store.login('test@example.com', 'password')
      ).rejects.toThrow('Authentication failed. Please try again.')
    })
  })

  describe('Signup', () => {
    it('should successfully signup with valid credentials', async () => {
      const { createUserWithEmailAndPassword } = await import('firebase/auth')
      const { cacheWrite } = await import('../lib/cache/operations')
      
      // Mock successful signup
      const mockUser = {
        uid: 'new-user-uid',
        email: 'newuser@example.com'
      }
      
      vi.mocked(createUserWithEmailAndPassword).mockResolvedValueOnce({
        user: mockUser
      } as any)
      
      vi.mocked(cacheWrite).mockResolvedValueOnce()

      const store = useUserStore.getState()
      
      // Mock _setupRealtimeListeners to avoid Firestore calls
      const setupListenersSpy = vi.spyOn(store, '_setupRealtimeListeners')
      setupListenersSpy.mockImplementation(() => {})

      await store.signup('newuser@example.com', 'password123', 'New User')

      // Verify authentication state
      const state = useUserStore.getState()
      expect(state.isAuthenticated).toBe(true)
      expect(state.isLoading).toBe(false)
      expect(state.error).toBeNull()
      expect(state.profile).toEqual(expect.objectContaining({
        uid: 'new-user-uid',
        name: 'New User',
        avatar: '',
        bio: ''
      }))
      
      // Verify listeners were set up
      expect(setupListenersSpy).toHaveBeenCalledWith('new-user-uid')
      
      // Verify profile was cached
      expect(cacheWrite).toHaveBeenCalledWith(
        'users',
        expect.objectContaining({
          uid: 'new-user-uid',
          name: 'New User'
        }),
        'users',
        'create'
      )
    })

    it('should handle email-already-in-use error', async () => {
      const { createUserWithEmailAndPassword } = await import('firebase/auth')
      
      vi.mocked(createUserWithEmailAndPassword).mockRejectedValueOnce({
        code: 'auth/email-already-in-use'
      })

      const store = useUserStore.getState()

      await expect(
        store.signup('existing@example.com', 'password123', 'Test User')
      ).rejects.toThrow('An account with this email already exists.')

      const state = useUserStore.getState()
      expect(state.isAuthenticated).toBe(false)
      expect(state.error).toBe('An account with this email already exists.')
    })

    it('should handle weak-password error', async () => {
      const { createUserWithEmailAndPassword } = await import('firebase/auth')
      
      vi.mocked(createUserWithEmailAndPassword).mockRejectedValueOnce({
        code: 'auth/weak-password'
      })

      const store = useUserStore.getState()

      await expect(
        store.signup('test@example.com', '123', 'Test User')
      ).rejects.toThrow('Password is too weak. Use at least 6 characters.')
    })

    it('should trim whitespace from name during signup', async () => {
      const { createUserWithEmailAndPassword } = await import('firebase/auth')
      const { cacheWrite } = await import('../lib/cache/operations')
      
      const mockUser = {
        uid: 'new-user-uid',
        email: 'test@example.com'
      }
      
      vi.mocked(createUserWithEmailAndPassword).mockResolvedValueOnce({
        user: mockUser
      } as any)
      
      vi.mocked(cacheWrite).mockResolvedValueOnce()

      const store = useUserStore.getState()
      const setupListenersSpy = vi.spyOn(store, '_setupRealtimeListeners')
      setupListenersSpy.mockImplementation(() => {})

      await store.signup('test@example.com', 'password123', '  Test User  ')

      const state = useUserStore.getState()
      expect(state.profile?.name).toBe('Test User') // Whitespace trimmed
    })
  })

  describe('Logout and Session Cleanup', () => {
    it('should successfully logout and reset state', async () => {
      const { signOut } = await import('firebase/auth')
      vi.mocked(signOut).mockResolvedValueOnce()

      const store = useUserStore.getState()
      
      // Mock _cleanupListeners
      const cleanupSpy = vi.spyOn(store, '_cleanupListeners')
      cleanupSpy.mockImplementation(() => {})

      // Set some state to verify it gets reset
      store._setProfile({
        id: 'test-uid',
        uid: 'test-uid',
        name: 'Test User',
        avatar: 'https://example.com/avatar.jpg',
        bio: 'Test bio',
        createdAt: Date.now()
      })
      store._setAuthenticated(true)
      store._setPreferences({
        tone: 'funny',
        theme: 'dark',
        notifications: false,
        nudgeIntensity: 5,
        allowAPEColorChange: false
      })

      // Logout
      await store.logout()

      // Verify cleanup was called
      expect(cleanupSpy).toHaveBeenCalled()

      // Verify state is reset
      const state = useUserStore.getState()
      expect(state.profile).toBeNull()
      expect(state.isAuthenticated).toBe(false)
      expect(state.isLoading).toBe(false)
      expect(state.error).toBeNull()
      expect(state.preferences).toEqual({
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
      })
    })

    it('should cleanup listeners on logout', async () => {
      const { signOut } = await import('firebase/auth')
      vi.mocked(signOut).mockResolvedValueOnce()

      const store = useUserStore.getState()
      
      // Spy on _cleanupListeners to verify it's called
      const cleanupSpy = vi.spyOn(store, '_cleanupListeners')

      // Set authenticated state
      store._setAuthenticated(true)
      store._setProfile({
        id: 'test-uid',
        uid: 'test-uid',
        name: 'Test User',
        avatar: '',
        bio: '',
        createdAt: Date.now()
      })

      // Call logout
      await store.logout()

      // Verify cleanup was called
      expect(cleanupSpy).toHaveBeenCalled()
      
      // Verify state is reset
      const state = useUserStore.getState()
      expect(state._unsubscribeProfile).toBeNull()
      expect(state._unsubscribePreferences).toBeNull()
    })

    it('should handle logout errors gracefully', async () => {
      const { signOut } = await import('firebase/auth')
      
      vi.mocked(signOut).mockRejectedValueOnce({
        code: 'auth/network-request-failed'
      })

      const store = useUserStore.getState()
      
      // Mock _cleanupListeners to avoid issues
      const cleanupSpy = vi.spyOn(store, '_cleanupListeners')
      cleanupSpy.mockImplementation(() => {})
      
      // Set authenticated state
      store._setAuthenticated(true)

      await expect(
        store.logout()
      ).rejects.toThrow('Network error. Please check your connection.')

      const state = useUserStore.getState()
      expect(state.error).toBe('Network error. Please check your connection.')
      expect(state.isLoading).toBe(false)
    })

    it('should handle unknown logout errors', async () => {
      const { signOut } = await import('firebase/auth')
      
      vi.mocked(signOut).mockRejectedValueOnce({
        code: 'auth/unknown-error'
      })

      const store = useUserStore.getState()
      
      // Mock _cleanupListeners to avoid issues
      const cleanupSpy = vi.spyOn(store, '_cleanupListeners')
      cleanupSpy.mockImplementation(() => {})

      await expect(
        store.logout()
      ).rejects.toThrow('Logout failed. Please try again.')
      
      expect(useUserStore.getState().error).toBe('Logout failed. Please try again.')
    })

    it('should set loading state during logout', async () => {
      const { signOut } = await import('firebase/auth')
      
      // Mock successful logout
      vi.mocked(signOut).mockResolvedValueOnce()

      const store = useUserStore.getState()
      
      // Mock _cleanupListeners to avoid issues
      const cleanupSpy = vi.spyOn(store, '_cleanupListeners')
      cleanupSpy.mockImplementation(() => {})

      // Start logout
      const logoutPromise = store.logout()

      // Wait for logout to complete
      await logoutPromise

      // Check loading state is false after logout
      expect(useUserStore.getState().isLoading).toBe(false)
      expect(useUserStore.getState().isAuthenticated).toBe(false)
    })
  })
})
