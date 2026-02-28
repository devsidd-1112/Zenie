/**
 * APE Store - Adaptive Personality Engine
 * 
 * The core intelligence of Zenie that continuously evaluates user state
 * and adapts the app's personality, tone, and behavior.
 * 
 * Features:
 * - Collects and processes 9 input signals (mood, laziness, focus, etc.)
 * - Applies rule-based algorithm to generate APE state
 * - Automatic evaluation every 15 minutes
 * - Event-based triggers (task completion, diary entry, app open, focus end)
 * - Firestore sync for cross-device consistency
 * - Offline support via IndexedDB cache
 * 
 * Requirements: 1.2.1, 1.2.2, 1.2.3, 1.2.4, 1.2.5, 1.2.6, 1.2.7, 1.2.8
 */

import { create } from 'zustand'
import { doc, onSnapshot, Unsubscribe, setDoc } from 'firebase/firestore'
import { db } from '../firebase.config'
import { cacheRead, cacheWrite } from '../lib/cache/operations'
import { applyColorScheme as applyColorSchemeToDOM } from '../lib/theme/colorSchemes'

/**
 * APE State Interface
 * 
 * The output of the APE algorithm that controls app behavior
 */
export interface APEState {
  tone: 'gentle' | 'motivational' | 'funny' | 'savage' | 'serious'
  colorScheme: 'coolBlue' | 'softYellow' | 'tealPurple' | 'amberAlert' | 'nightTheme' | 'morningTheme'
  nudgeIntensity: 1 | 2 | 3 | 4 | 5
  recommendedTaskSize: 'micro' | 'normal' | 'large'
  uiDensity: 'minimal' | 'default'
  focusDifficulty: 'easy' | 'strict'
  notificationStyle: 'soft' | 'aggressive'
  lastEvaluated: number // Unix timestamp
}

/**
 * APE Inputs Interface
 * 
 * The signals collected from user behavior and context
 */
export interface APEInputs {
  moodScore: number // 0-10, from diary sentiment analysis
  lazinessScore: number // 0-10, calculated from idle time and task delays
  focusScore: number // 0-10, ratio of focused vs distracted time
  timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night'
  productivityTrend: number // 7-day moving average (0-100)
  examProximity: number // days until next exam
  stressScore: number // 0-10, AI classification from diary
  genderCommunicationPreference: string
  deviceUsagePattern: Record<string, number>
}

/**
 * APE Store State Interface
 */
interface APEStore {
  // State
  state: APEState
  inputs: APEInputs
  isEvaluating: boolean
  error: string | null

  // Internal state
  _evaluationTimer: NodeJS.Timeout | null
  _unsubscribeState: Unsubscribe | null
  _userId: string | null

  // Actions
  evaluateAPE: () => Promise<void>
  updateInputs: (inputs: Partial<APEInputs>) => void
  applyColorScheme: (scheme: APEState['colorScheme']) => void
  startAutoEvaluation: (userId: string) => void
  stopAutoEvaluation: () => void
  triggerEvaluation: (reason: string) => Promise<void>

  // Internal actions
  _setAPEState: (state: APEState) => void
  _setInputs: (inputs: APEInputs) => void
  _setEvaluating: (isEvaluating: boolean) => void
  _setError: (error: string | null) => void
  _setupRealtimeListener: (userId: string) => void
  _cleanupListener: () => void
}

/**
 * Default APE state
 */
const defaultAPEState: APEState = {
  tone: 'motivational',
  colorScheme: 'softYellow',
  nudgeIntensity: 3,
  recommendedTaskSize: 'normal',
  uiDensity: 'default',
  focusDifficulty: 'easy',
  notificationStyle: 'soft',
  lastEvaluated: Date.now()
}

/**
 * Default APE inputs
 */
const defaultAPEInputs: APEInputs = {
  moodScore: 5,
  lazinessScore: 5,
  focusScore: 5,
  timeOfDay: 'afternoon',
  productivityTrend: 50,
  examProximity: 365,
  stressScore: 5,
  genderCommunicationPreference: 'neutral',
  deviceUsagePattern: {}
}

/**
 * Calculate laziness score from idle time and task delays
 * 
 * Formula: (idleMinutes / 60) + (taskDelays / 10)
 * Clamped to 0-10 range
 * 
 * @param idleMinutes - Total minutes with no app activity today
 * @param taskDelays - Sum of (actualCompletionTime - deadline) for all tasks
 * @returns Laziness score (0-10)
 */
export function calculateLazinessScore(idleMinutes: number, taskDelays: number): number {
  const score = (idleMinutes / 60) + (taskDelays / 10)
  return Math.max(0, Math.min(10, score))
}

/**
 * Calculate focus score from focused and distracted time
 * 
 * Formula: (focusedMinutes / (focusedMinutes + distractedMinutes)) * 10
 * Clamped to 0-10 range
 * 
 * @param focusedMinutes - Total time in focus mode today
 * @param distractedMinutes - Total distraction time during focus sessions
 * @returns Focus score (0-10)
 */
export function calculateFocusScore(focusedMinutes: number, distractedMinutes: number): number {
  const totalTime = focusedMinutes + distractedMinutes
  
  if (totalTime === 0) {
    return 5 // Default neutral score if no focus data
  }
  
  const score = (focusedMinutes / totalTime) * 10
  return Math.max(0, Math.min(10, score))
}

/**
 * Calculate stress score from recent diary entries
 * 
 * Formula: (negativeSentiments / 3) * 10
 * Clamped to 0-10 range
 * 
 * @param recentEntries - Last 3 diary entries with sentiment scores
 * @returns Stress score (0-10)
 */
export function calculateStressScore(recentEntries: Array<{ sentiment: number }>): number {
  if (recentEntries.length === 0) {
    return 5 // Default neutral score if no diary data
  }
  
  const negativeSentiments = recentEntries.filter(entry => entry.sentiment < -0.3).length
  const score = (negativeSentiments / 3) * 10
  return Math.max(0, Math.min(10, score))
}

/**
 * Determine time of day from current hour
 * 
 * Buckets:
 * - morning: 5-11
 * - afternoon: 12-16
 * - evening: 17-20
 * - night: 21-4
 * 
 * @param hour - Current hour (0-23)
 * @returns Time of day bucket
 */
export function determineTimeOfDay(hour: number): APEInputs['timeOfDay'] {
  if (hour >= 5 && hour < 12) return 'morning'
  if (hour >= 12 && hour < 17) return 'afternoon'
  if (hour >= 17 && hour < 21) return 'evening'
  return 'night'
}

/**
 * Calculate productivity trend from last 7 days
 * 
 * Formula: sum(last7Days) / 7
 * 
 * @param last7DaysScores - Productivity scores for last 7 days
 * @returns 7-day moving average (0-100)
 */
export function calculateProductivityTrend(last7DaysScores: number[]): number {
  if (last7DaysScores.length === 0) {
    return 50 // Default neutral score
  }
  
  const sum = last7DaysScores.reduce((acc, score) => acc + score, 0)
  return sum / last7DaysScores.length
}

/**
 * Calculate exam proximity from exam date
 * 
 * Formula: floor((examDate - currentDate) / (24 * 60 * 60 * 1000))
 * 
 * @param examDate - Exam date timestamp
 * @param currentDate - Current date timestamp
 * @returns Days until exam
 */
export function calculateExamProximity(examDate: number, currentDate: number): number {
  const diffMs = examDate - currentDate
  const diffDays = Math.floor(diffMs / (24 * 60 * 60 * 1000))
  return Math.max(0, diffDays)
}

/**
 * Apply APE rule algorithm to generate new state
 * 
 * Implements the complete APE decision logic with priority:
 * 1. Exam proximity rules (highest priority)
 * 2. Mood-based rules
 * 3. Laziness-based adjustments
 * 4. Time-based theme selection
 * 5. User preference override
 * 
 * @param inputs - Current APE inputs
 * @param userPreferences - User preference overrides
 * @returns New APE state
 */
export function applyAPERules(
  inputs: APEInputs,
  userPreferences?: { tone?: APEState['tone']; allowAPEColorChange?: boolean }
): APEState {
  // Initialize with defaults
  let tone: APEState['tone'] = 'motivational'
  let colorScheme: APEState['colorScheme'] = 'softYellow'
  let nudgeIntensity: APEState['nudgeIntensity'] = 3
  let recommendedTaskSize: APEState['recommendedTaskSize'] = 'normal'
  let uiDensity: APEState['uiDensity'] = 'default'
  let focusDifficulty: APEState['focusDifficulty'] = 'easy'
  let notificationStyle: APEState['notificationStyle'] = 'soft'

  // Rule 1: Mood-based rules (base layer)
  if (inputs.moodScore < 3) {
    tone = 'gentle'
    colorScheme = 'coolBlue'
    nudgeIntensity = 1
    notificationStyle = 'soft'
  } else if (inputs.moodScore >= 3 && inputs.moodScore <= 6) {
    tone = 'motivational'
    colorScheme = 'softYellow'
    nudgeIntensity = 3
  } else if (inputs.moodScore > 7) {
    tone = 'funny'
    colorScheme = 'tealPurple'
    nudgeIntensity = 2
  }

  // Rule 2: Laziness-based adjustments
  if (inputs.lazinessScore > 7) {
    recommendedTaskSize = 'micro'
    nudgeIntensity = Math.min(nudgeIntensity + 1, 5) as APEState['nudgeIntensity']
  } else if (inputs.lazinessScore < 3) {
    recommendedTaskSize = 'large'
  }

  // Rule 3: Exam proximity rules (OVERRIDE mood if exam is close)
  if (inputs.examProximity <= 3) {
    // Critical exam mode - override everything
    tone = 'serious'
    colorScheme = 'amberAlert'
    uiDensity = 'minimal'
    focusDifficulty = 'strict'
    nudgeIntensity = 5
    notificationStyle = 'aggressive'
  } else if (inputs.examProximity <= 7) {
    // Exam approaching - increase intensity
    nudgeIntensity = Math.min(nudgeIntensity + 1, 5) as APEState['nudgeIntensity']
    focusDifficulty = 'strict'
  }

  // Rule 4: Time-based theme selection (unless exam proximity overrides)
  if (inputs.examProximity > 3) {
    if (inputs.timeOfDay === 'night') {
      colorScheme = 'nightTheme'
    } else if (inputs.timeOfDay === 'morning') {
      colorScheme = 'morningTheme'
    }
  }

  // Rule 5: User preference override (unless exam proximity <= 3)
  if (userPreferences?.tone && inputs.examProximity > 3) {
    tone = userPreferences.tone
  }

  if (userPreferences?.allowAPEColorChange === false) {
    // User has locked theme - don't change color scheme
    // (This would need to be handled by reading previous state)
  }

  return {
    tone,
    colorScheme,
    nudgeIntensity,
    recommendedTaskSize,
    uiDensity,
    focusDifficulty,
    notificationStyle,
    lastEvaluated: Date.now()
  }
}

/**
 * APE Store
 * 
 * Zustand store for managing the Adaptive Personality Engine
 */
export const useAPEStore = create<APEStore>((set, get) => ({
  // Initial state
  state: defaultAPEState,
  inputs: defaultAPEInputs,
  isEvaluating: false,
  error: null,
  _evaluationTimer: null,
  _unsubscribeState: null,
  _userId: null,

  /**
   * Evaluate APE algorithm
   * 
   * Runs the complete APE algorithm:
   * 1. Collects current inputs
   * 2. Applies rule-based algorithm
   * 3. Updates state
   * 4. Syncs to Firestore
   * 
   * This is the core function that makes Zenie adaptive!
   */
  evaluateAPE: async () => {
    try {
      set({ isEvaluating: true, error: null })

      const { inputs, _userId } = get()

      if (!_userId) {
        console.warn('Cannot evaluate APE: No user ID set')
        set({ isEvaluating: false })
        return
      }

      // TODO: In a real implementation, we would fetch fresh data here:
      // - Latest diary entries for mood/stress
      // - Today's analytics for laziness/focus
      // - Upcoming exams for proximity
      // - User preferences
      
      // For now, use current inputs
      const newState = applyAPERules(inputs)

      // Update local state
      set({ state: newState })

      // Apply color scheme to DOM
      get().applyColorScheme(newState.colorScheme)

      // Sync to Firestore via cache
      const stateWithUserId = { ...newState, userId: _userId }
      await cacheWrite('apeState', stateWithUserId, `users/${_userId}/apeState`, 'update')

      console.log('APE evaluation complete:', newState)
      set({ isEvaluating: false })
    } catch (error: any) {
      console.error('APE evaluation error:', error)
      set({ 
        error: 'Failed to evaluate APE. Using cached state.',
        isEvaluating: false 
      })
    }
  },

  /**
   * Update APE inputs
   * 
   * Manually update input signals. This is called by other stores
   * when relevant data changes (e.g., diary entry added, task completed)
   * 
   * @param inputs - Partial input updates
   */
  updateInputs: (inputs: Partial<APEInputs>) => {
    set(state => ({
      inputs: { ...state.inputs, ...inputs }
    }))
  },

  /**
   * Apply color scheme to CSS variables
   * 
   * Updates the app's theme by setting CSS custom properties
   * 
   * @param scheme - Color scheme to apply
   */
  applyColorScheme: (scheme: APEState['colorScheme']) => {
    // Apply color scheme to DOM with smooth transition
    applyColorSchemeToDOM(scheme, true)
    console.log(`Applied color scheme: ${scheme}`)
  },

  /**
   * Start automatic APE evaluation
   * 
   * Sets up:
   * - 15-minute interval timer for background evaluation
   * - Real-time Firestore listener for cross-device sync
   * 
   * @param userId - User ID to evaluate for
   */
  startAutoEvaluation: (userId: string) => {
    const store = get()

    // Stop any existing timer
    if (store._evaluationTimer) {
      clearInterval(store._evaluationTimer)
    }

    // Cleanup existing listener
    store._cleanupListener()

    // Set user ID
    set({ _userId: userId })

    // Setup real-time listener
    store._setupRealtimeListener(userId)

    // Run initial evaluation
    store.evaluateAPE()

    // Setup 15-minute interval timer
    const timer = setInterval(() => {
      console.log('Auto-evaluation triggered (15-minute interval)')
      store.evaluateAPE()
    }, 15 * 60 * 1000) // 15 minutes

    set({ _evaluationTimer: timer })
    console.log('APE auto-evaluation started for user:', userId)
  },

  /**
   * Stop automatic APE evaluation
   * 
   * Cleans up timer and listeners
   */
  stopAutoEvaluation: () => {
    const { _evaluationTimer } = get()

    if (_evaluationTimer) {
      clearInterval(_evaluationTimer)
      set({ _evaluationTimer: null })
    }

    get()._cleanupListener()
    set({ _userId: null })
    console.log('APE auto-evaluation stopped')
  },

  /**
   * Trigger APE evaluation manually
   * 
   * Called by other parts of the app when significant events occur:
   * - Task completion
   * - Diary entry creation
   * - App open/resume
   * - Focus session end
   * 
   * @param reason - Why the evaluation was triggered (for logging)
   */
  triggerEvaluation: async (reason: string) => {
    console.log(`APE evaluation triggered: ${reason}`)
    await get().evaluateAPE()
  },

  /**
   * Internal: Set APE state
   */
  _setAPEState: (state: APEState) => {
    set({ state })
  },

  /**
   * Internal: Set APE inputs
   */
  _setInputs: (inputs: APEInputs) => {
    set({ inputs })
  },

  /**
   * Internal: Set evaluating state
   */
  _setEvaluating: (isEvaluating: boolean) => {
    set({ isEvaluating })
  },

  /**
   * Internal: Set error state
   */
  _setError: (error: string | null) => {
    set({ error })
  },

  /**
   * Internal: Setup real-time Firestore listener
   * 
   * Listens for APE state changes from other devices
   * 
   * @param userId - User ID to listen to
   */
  _setupRealtimeListener: (userId: string) => {
    const stateRef = doc(db, 'users', userId, 'apeState', 'current')
    
    const unsubscribe = onSnapshot(
      stateRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data()
          const state: APEState = {
            tone: data.tone || 'motivational',
            colorScheme: data.colorScheme || 'softYellow',
            nudgeIntensity: data.nudgeIntensity || 3,
            recommendedTaskSize: data.recommendedTaskSize || 'normal',
            uiDensity: data.uiDensity || 'default',
            focusDifficulty: data.focusDifficulty || 'easy',
            notificationStyle: data.notificationStyle || 'soft',
            lastEvaluated: data.lastEvaluated?.toMillis?.() || Date.now()
          }
          set({ state })
          console.log('APE state updated from Firestore:', state)
        }
      },
      (error) => {
        console.error('APE state listener error:', error)
      }
    )

    set({ _unsubscribeState: unsubscribe })
  },

  /**
   * Internal: Cleanup real-time listener
   */
  _cleanupListener: () => {
    const { _unsubscribeState } = get()

    if (_unsubscribeState) {
      _unsubscribeState()
      set({ _unsubscribeState: null })
    }
  }
}))

/**
 * Initialize APE for a user
 * 
 * Call this when a user logs in to start the APE engine
 * 
 * @param userId - User ID to initialize APE for
 */
export async function initializeAPE(userId: string) {
  const store = useAPEStore.getState()

  // Try to load cached APE state
  const cachedState = await cacheRead('apeState', userId, `users/${userId}/apeState`)

  if (cachedState) {
    store._setAPEState(cachedState as APEState)
    console.log('Loaded cached APE state:', cachedState)
  }

  // Start auto-evaluation
  store.startAutoEvaluation(userId)
}

/**
 * Cleanup APE on logout
 * 
 * Call this when a user logs out
 */
export function cleanupAPE() {
  const store = useAPEStore.getState()
  store.stopAutoEvaluation()
  store._setAPEState(defaultAPEState)
  store._setInputs(defaultAPEInputs)
}
