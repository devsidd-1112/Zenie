/**
 * User Store Property-Based Tests
 * 
 * Property-based tests for user preference persistence using fast-check
 * 
 * Feature: zenie-app-logic
 * Requirements: 13.2.2, 13.2.3, 13.2.4, 13.2.5
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import fc from 'fast-check'
import { useUserStore, UserPreferences } from './useUserStore'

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

/**
 * Arbitrary for generating valid user preferences
 * 
 * Generates all possible combinations of user preferences according to
 * Requirements 13.2.2, 13.2.3, 13.2.4, 13.2.5
 */
const userPreferencesArbitrary = fc.record({
  // 13.2.4: Zenie personality mode - default tone selection
  tone: fc.constantFrom('gentle', 'motivational', 'funny', 'savage', 'serious'),
  
  // 13.2.5: Theme settings - Light/Dark mode toggle
  theme: fc.constantFrom('light', 'dark', 'auto'),
  
  // 13.2.2: APE configuration - notification preferences
  notifications: fc.boolean(),
  
  // 13.2.2: APE configuration - CANE intensity (1-5)
  nudgeIntensity: fc.integer({ min: 1, max: 5 }) as fc.Arbitrary<1 | 2 | 3 | 4 | 5>,
  
  // 13.2.5: Theme settings - allow APE to auto-adjust colors
  allowAPEColorChange: fc.boolean(),
  
  // 13.2.2: Quiet hours for notifications (optional)
  quietHours: fc.option(
    fc.record({
      enabled: fc.boolean(),
      startHour: fc.integer({ min: 0, max: 23 }),
      endHour: fc.integer({ min: 0, max: 23 })
    }),
    { nil: undefined }
  )
})

describe('User Store Property-Based Tests', () => {
  beforeEach(() => {
    // Clear all mocks
    vi.clearAllMocks()
    
    // Reset store state before each test
    const store = useUserStore.getState()
    store._setProfile({
      id: 'test-uid',
      uid: 'test-uid',
      name: 'Test User',
      avatar: '',
      bio: '',
      createdAt: Date.now()
    })
    store._setPreferences({
      tone: 'motivational',
      theme: 'auto',
      notifications: true,
      nudgeIntensity: 3,
      allowAPEColorChange: true
    })
    store._setAuthenticated(true)
    store._setLoading(false)
    store._setError(null)
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  /**
   * Property 44: User Preference Persistence
   * 
   * For any user preference update (tone, theme, notifications, nudge intensity),
   * the new value should be persisted to Firestore and reflected in subsequent
   * APE evaluations.
   * 
   * Validates: Requirements 13.2.2, 13.2.3, 13.2.4, 13.2.5
   */
  describe('Property 44: User Preference Persistence', () => {
    it('should persist any valid preference update to Firestore and update local state', async () => {
      const { setDoc } = await import('firebase/firestore')
      
      await fc.assert(
        fc.asyncProperty(
          userPreferencesArbitrary,
          async (preferences) => {
            // Reset mocks for each iteration
            vi.clearAllMocks()
            vi.mocked(setDoc).mockResolvedValueOnce()

            const store = useUserStore.getState()
            
            // Ensure user is logged in
            store._setProfile({
              id: 'test-uid',
              uid: 'test-uid',
              name: 'Test User',
              avatar: '',
              bio: '',
              createdAt: Date.now()
            })

            // Update preferences
            await store.updatePreferences(preferences)

            // Verify Firestore write was called
            expect(setDoc).toHaveBeenCalled()

            // Verify local state was updated with all preference fields
            const state = useUserStore.getState()
            expect(state.preferences.tone).toBe(preferences.tone)
            expect(state.preferences.theme).toBe(preferences.theme)
            expect(state.preferences.notifications).toBe(preferences.notifications)
            expect(state.preferences.nudgeIntensity).toBe(preferences.nudgeIntensity)
            expect(state.preferences.allowAPEColorChange).toBe(preferences.allowAPEColorChange)
            
            // Verify no error was set
            expect(state.error).toBeNull()
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should persist partial preference updates while preserving other fields', async () => {
      const { setDoc } = await import('firebase/firestore')
      
      await fc.assert(
        fc.asyncProperty(
          // Generate initial preferences
          userPreferencesArbitrary,
          // Generate partial update (just one field)
          fc.oneof(
            fc.record({ tone: fc.constantFrom('gentle', 'motivational', 'funny', 'savage', 'serious') }),
            fc.record({ theme: fc.constantFrom('light', 'dark', 'auto') }),
            fc.record({ notifications: fc.boolean() }),
            fc.record({ nudgeIntensity: fc.integer({ min: 1, max: 5 }) as fc.Arbitrary<1 | 2 | 3 | 4 | 5> }),
            fc.record({ allowAPEColorChange: fc.boolean() })
          ),
          async (initialPreferences, partialUpdate) => {
            // Reset mocks for each iteration
            vi.clearAllMocks()
            vi.mocked(setDoc).mockResolvedValue()

            const store = useUserStore.getState()
            
            // Ensure user is logged in
            store._setProfile({
              id: 'test-uid',
              uid: 'test-uid',
              name: 'Test User',
              avatar: '',
              bio: '',
              createdAt: Date.now()
            })

            // Set initial preferences
            store._setPreferences(initialPreferences)

            // Apply partial update
            await store.updatePreferences(partialUpdate)

            // Verify Firestore write was called
            expect(setDoc).toHaveBeenCalled()

            // Verify updated field changed
            const state = useUserStore.getState()
            const updateKey = Object.keys(partialUpdate)[0] as keyof UserPreferences
            expect(state.preferences[updateKey]).toBe(partialUpdate[updateKey])

            // Verify other fields were preserved
            const otherKeys = Object.keys(initialPreferences).filter(k => k !== updateKey) as (keyof UserPreferences)[]
            for (const key of otherKeys) {
              if (key !== 'quietHours') { // Skip optional field
                expect(state.preferences[key]).toBe(initialPreferences[key])
              }
            }

            // Verify no error was set
            expect(state.error).toBeNull()
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should handle tone preference updates (13.2.4: Zenie personality mode)', async () => {
      const { setDoc } = await import('firebase/firestore')
      
      await fc.assert(
        fc.asyncProperty(
          fc.constantFrom('gentle', 'motivational', 'funny', 'savage', 'serious'),
          async (tone) => {
            // Reset mocks for each iteration
            vi.clearAllMocks()
            vi.mocked(setDoc).mockResolvedValueOnce()

            const store = useUserStore.getState()
            
            // Ensure user is logged in
            store._setProfile({
              id: 'test-uid',
              uid: 'test-uid',
              name: 'Test User',
              avatar: '',
              bio: '',
              createdAt: Date.now()
            })

            // Update tone preference
            await store.updatePreferences({ tone })

            // Verify tone was persisted
            expect(setDoc).toHaveBeenCalled()

            // Verify tone was updated in state
            const state = useUserStore.getState()
            expect(state.preferences.tone).toBe(tone)
            expect(state.error).toBeNull()
          }
        ),
        { numRuns: 50 }
      )
    })

    it('should handle theme preference updates (13.2.5: Theme settings)', async () => {
      const { setDoc } = await import('firebase/firestore')
      
      await fc.assert(
        fc.asyncProperty(
          fc.constantFrom('light', 'dark', 'auto'),
          fc.boolean(), // allowAPEColorChange
          async (theme, allowAPEColorChange) => {
            // Reset mocks for each iteration
            vi.clearAllMocks()
            vi.mocked(setDoc).mockResolvedValueOnce()

            const store = useUserStore.getState()
            
            // Ensure user is logged in
            store._setProfile({
              id: 'test-uid',
              uid: 'test-uid',
              name: 'Test User',
              avatar: '',
              bio: '',
              createdAt: Date.now()
            })

            // Update theme preferences
            await store.updatePreferences({ theme, allowAPEColorChange })

            // Verify preferences were persisted
            expect(setDoc).toHaveBeenCalled()

            // Verify preferences were updated in state
            const state = useUserStore.getState()
            expect(state.preferences.theme).toBe(theme)
            expect(state.preferences.allowAPEColorChange).toBe(allowAPEColorChange)
            expect(state.error).toBeNull()
          }
        ),
        { numRuns: 50 }
      )
    })

    it('should handle nudge intensity updates (13.2.2: APE configuration - CANE intensity)', async () => {
      const { setDoc } = await import('firebase/firestore')
      
      await fc.assert(
        fc.asyncProperty(
          fc.integer({ min: 1, max: 5 }) as fc.Arbitrary<1 | 2 | 3 | 4 | 5>,
          async (nudgeIntensity) => {
            // Reset mocks for each iteration
            vi.clearAllMocks()
            vi.mocked(setDoc).mockResolvedValueOnce()

            const store = useUserStore.getState()
            
            // Ensure user is logged in
            store._setProfile({
              id: 'test-uid',
              uid: 'test-uid',
              name: 'Test User',
              avatar: '',
              bio: '',
              createdAt: Date.now()
            })

            // Update nudge intensity
            await store.updatePreferences({ nudgeIntensity })

            // Verify preference was persisted
            expect(setDoc).toHaveBeenCalled()

            // Verify nudge intensity was updated in state
            const state = useUserStore.getState()
            expect(state.preferences.nudgeIntensity).toBe(nudgeIntensity)
            expect(state.preferences.nudgeIntensity).toBeGreaterThanOrEqual(1)
            expect(state.preferences.nudgeIntensity).toBeLessThanOrEqual(5)
            expect(state.error).toBeNull()
          }
        ),
        { numRuns: 50 }
      )
    })

    it('should handle notification preference updates (13.2.2: APE configuration)', async () => {
      const { setDoc } = await import('firebase/firestore')
      
      await fc.assert(
        fc.asyncProperty(
          fc.boolean(),
          async (notifications) => {
            // Reset mocks for each iteration
            vi.clearAllMocks()
            vi.mocked(setDoc).mockResolvedValueOnce()

            const store = useUserStore.getState()
            
            // Ensure user is logged in
            store._setProfile({
              id: 'test-uid',
              uid: 'test-uid',
              name: 'Test User',
              avatar: '',
              bio: '',
              createdAt: Date.now()
            })

            // Update notification preference
            await store.updatePreferences({ notifications })

            // Verify preference was persisted
            expect(setDoc).toHaveBeenCalled()

            // Verify notification preference was updated in state
            const state = useUserStore.getState()
            expect(state.preferences.notifications).toBe(notifications)
            expect(state.error).toBeNull()
          }
        ),
        { numRuns: 50 }
      )
    })

    it('should handle multiple sequential preference updates', async () => {
      const { setDoc } = await import('firebase/firestore')
      
      await fc.assert(
        fc.asyncProperty(
          fc.array(userPreferencesArbitrary, { minLength: 2, maxLength: 5 }),
          async (preferenceUpdates) => {
            // Reset mocks for each iteration
            vi.clearAllMocks()
            vi.mocked(setDoc).mockResolvedValue()

            const store = useUserStore.getState()
            
            // Ensure user is logged in
            store._setProfile({
              id: 'test-uid',
              uid: 'test-uid',
              name: 'Test User',
              avatar: '',
              bio: '',
              createdAt: Date.now()
            })

            // Apply all preference updates sequentially
            for (const preferences of preferenceUpdates) {
              await store.updatePreferences(preferences)
            }

            // Verify Firestore write was called for each update
            expect(setDoc).toHaveBeenCalledTimes(preferenceUpdates.length)

            // Verify final state matches last update
            const state = useUserStore.getState()
            const lastUpdate = preferenceUpdates[preferenceUpdates.length - 1]
            expect(state.preferences.tone).toBe(lastUpdate.tone)
            expect(state.preferences.theme).toBe(lastUpdate.theme)
            expect(state.preferences.notifications).toBe(lastUpdate.notifications)
            expect(state.preferences.nudgeIntensity).toBe(lastUpdate.nudgeIntensity)
            expect(state.preferences.allowAPEColorChange).toBe(lastUpdate.allowAPEColorChange)
            expect(state.error).toBeNull()
          }
        ),
        { numRuns: 50 }
      )
    })

    it('should maintain preference persistence across store resets', async () => {
      const { setDoc } = await import('firebase/firestore')
      
      await fc.assert(
        fc.asyncProperty(
          userPreferencesArbitrary,
          async (preferences) => {
            // Reset mocks for each iteration
            vi.clearAllMocks()
            vi.mocked(setDoc).mockResolvedValueOnce()

            const store = useUserStore.getState()
            
            // Ensure user is logged in
            store._setProfile({
              id: 'test-uid',
              uid: 'test-uid',
              name: 'Test User',
              avatar: '',
              bio: '',
              createdAt: Date.now()
            })

            // Update preferences
            await store.updatePreferences(preferences)

            // Verify Firestore write was called (persistence)
            expect(setDoc).toHaveBeenCalled()

            // Simulate store reset (e.g., page refresh)
            // In real scenario, preferences would be loaded from Firestore
            // Here we verify that the update was persisted to Firestore
            const setDocCall = vi.mocked(setDoc).mock.calls[0]
            expect(setDocCall).toBeDefined()
            
            // Verify the persisted data matches the update
            const persistedData = setDocCall[1] as UserPreferences
            expect(persistedData.tone).toBe(preferences.tone)
            expect(persistedData.theme).toBe(preferences.theme)
            expect(persistedData.notifications).toBe(preferences.notifications)
            expect(persistedData.nudgeIntensity).toBe(preferences.nudgeIntensity)
            expect(persistedData.allowAPEColorChange).toBe(preferences.allowAPEColorChange)
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should handle preference updates when offline (graceful degradation)', async () => {
      const { setDoc } = await import('firebase/firestore')
      
      await fc.assert(
        fc.asyncProperty(
          userPreferencesArbitrary,
          async (preferences) => {
            // Reset mocks for each iteration
            vi.clearAllMocks()
            
            // Simulate offline error
            vi.mocked(setDoc).mockRejectedValueOnce({
              code: 'unavailable'
            })

            const store = useUserStore.getState()
            
            // Ensure user is logged in
            store._setProfile({
              id: 'test-uid',
              uid: 'test-uid',
              name: 'Test User',
              avatar: '',
              bio: '',
              createdAt: Date.now()
            })

            // Attempt to update preferences while offline
            try {
              await store.updatePreferences(preferences)
            } catch (error) {
              // Expected to throw
            }

            // Verify Firestore write was attempted
            expect(setDoc).toHaveBeenCalled()

            // Verify appropriate error message was set
            const state = useUserStore.getState()
            expect(state.error).toBe('Offline. Changes will sync when online.')
          }
        ),
        { numRuns: 50 }
      )
    })
  })
})
