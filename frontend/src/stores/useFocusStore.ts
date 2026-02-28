/**
 * Focus Store - Pomodoro Timer with Distraction Detection
 * 
 * Manages focus sessions with intelligent features:
 * - Pomodoro timer with customizable work/break durations
 * - Phase transitions: work → break → work → break → work → long break
 * - Distraction detection and logging
 * - Focus accuracy calculation
 * - Streak tracking (consecutive days with >= 30 min focus)
 * - Firestore sync with offline support via IndexedDB cache
 * 
 * Requirements: 5.2.1, 5.2.2, 5.2.3, 5.2.4, 5.2.5, 5.2.6
 */

import { create } from 'zustand'
import { doc, collection, onSnapshot, Unsubscribe, query, where, orderBy, limit } from 'firebase/firestore'
import { db } from '../firebase.config'
import { cacheRead, cacheWrite, cacheQuery } from '../lib/cache/operations'

/**
 * Focus Session Interface
 * 
 * Represents a single focus session with all tracking data
 */
export interface FocusSession {
  id: string
  userId: string
  startTime: number // Unix timestamp
  endTime?: number // Unix timestamp
  duration: number // minutes
  distractions: number // count of distraction events
  distractionTime: number // total minutes distracted
  accuracy: number // percentage (0-100)
  type: 'pomodoro' | 'custom'
  workDuration: number // minutes
  breakDuration: number // minutes
  phase: 'work' | 'break' | 'long-break'
  cycleCount: number // which pomodoro cycle (1-3)
}

/**
 * Distraction Event Interface
 * 
 * Represents a single distraction during a focus session
 */
export interface DistractionEvent {
  id: string
  sessionId: string
  timestamp: number // Unix timestamp
  appName: string
  duration: number // minutes
}

/**
 * Focus Store State Interface
 */
interface FocusStore {
  // State
  currentSession: FocusSession | null
  isActive: boolean
  isPaused: boolean
  timeRemaining: number // seconds
  phase: 'work' | 'break' | 'long-break' | 'idle'
  cycleCount: number // current cycle (1-3)
  streak: number // consecutive days with >= 30 min focus
  totalFocusTime: number // total minutes today
  sessions: FocusSession[]
  distractions: DistractionEvent[]

  // Internal state
  _timer: NodeJS.Timeout | null
  _unsubscribeSessions: Unsubscribe | null
  _userId: string | null
  _sessionStartTime: number | null
  _currentDistractionStart: number | null

  // Actions
  startFocus: (workDuration?: number, breakDuration?: number) => void
  pauseFocus: () => void
  resumeFocus: () => void
  endFocus: () => Promise<void>
  logDistraction: (appName: string) => void
  endDistraction: () => void
  calculateAccuracy: () => number
  calculateStreak: () => Promise<number>
  loadSessions: (userId: string) => Promise<void>
  startRealtimeSync: (userId: string) => void
  stopRealtimeSync: () => void

  // Internal actions
  _tick: () => void
  _transitionPhase: () => void
  _setCurrentSession: (session: FocusSession | null) => void
  _setActive: (isActive: boolean) => void
  _setPaused: (isPaused: boolean) => void
  _setTimeRemaining: (seconds: number) => void
  _setPhase: (phase: FocusStore['phase']) => void
  _setCycleCount: (count: number) => void
  _setStreak: (streak: number) => void
  _setTotalFocusTime: (minutes: number) => void
  _setSessions: (sessions: FocusSession[]) => void
  _setupRealtimeListener: (userId: string) => void
  _cleanupListener: () => void
  _cleanupTimer: () => void
}

/**
 * Generate a unique session ID
 */
function generateSessionId(): string {
  return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

/**
 * Generate a unique distraction ID
 */
function generateDistractionId(): string {
  return `distraction_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

/**
 * Default Pomodoro settings
 */
const DEFAULT_WORK_DURATION = 25 // minutes
const DEFAULT_BREAK_DURATION = 5 // minutes
const DEFAULT_LONG_BREAK_DURATION = 15 // minutes

/**
 * Calculate focus accuracy
 * 
 * Formula: (focusedMinutes / totalSessionTime) * 100
 * focusedMinutes = totalSessionTime - distractionTime
 * 
 * Requirements: 5.2.4
 * 
 * @param session - The focus session
 * @returns Accuracy percentage (0-100)
 */
export function calculateFocusAccuracy(session: FocusSession): number {
  if (session.duration === 0) {
    return 100 // No time elapsed = perfect accuracy
  }

  const focusedMinutes = session.duration - session.distractionTime
  const accuracy = (focusedMinutes / session.duration) * 100

  return Math.max(0, Math.min(100, accuracy))
}

/**
 * Calculate streak from focus sessions
 * 
 * Counts consecutive days with focus time >= 30 minutes.
 * Resets to 0 if any day has < 30 minutes.
 * 
 * Requirements: 5.2.5
 * 
 * @param sessions - All focus sessions
 * @returns Streak count (consecutive days)
 */
export function calculateStreakFromSessions(sessions: FocusSession[]): number {
  if (sessions.length === 0) {
    return 0
  }

  // Group sessions by day
  const sessionsByDay = new Map<string, number>()

  for (const session of sessions) {
    const date = new Date(session.startTime)
    const dateKey = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`

    const currentTotal = sessionsByDay.get(dateKey) || 0
    sessionsByDay.set(dateKey, currentTotal + session.duration)
  }

  // Sort days in descending order (most recent first)
  const sortedDays = Array.from(sessionsByDay.entries())
    .sort((a, b) => {
      const dateA = new Date(a[0])
      const dateB = new Date(b[0])
      return dateB.getTime() - dateA.getTime()
    })

  // Count consecutive days with >= 30 minutes
  let streak = 0
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  for (let i = 0; i < sortedDays.length; i++) {
    const [dateKey, totalMinutes] = sortedDays[i]
    const date = new Date(dateKey)
    date.setHours(0, 0, 0, 0)

    // Check if this is the expected day in the streak
    const expectedDate = new Date(today)
    expectedDate.setDate(expectedDate.getDate() - i)
    expectedDate.setHours(0, 0, 0, 0)

    if (date.getTime() !== expectedDate.getTime()) {
      // Gap in streak
      break
    }

    if (totalMinutes >= 30) {
      streak++
    } else {
      // Day with < 30 minutes breaks the streak
      break
    }
  }

  return streak
}

/**
 * Focus Store
 * 
 * Zustand store for managing focus sessions with Pomodoro timer
 */
export const useFocusStore = create<FocusStore>((set, get) => ({
  // Initial state
  currentSession: null,
  isActive: false,
  isPaused: false,
  timeRemaining: 0,
  phase: 'idle',
  cycleCount: 0,
  streak: 0,
  totalFocusTime: 0,
  sessions: [],
  distractions: [],
  _timer: null,
  _unsubscribeSessions: null,
  _userId: null,
  _sessionStartTime: null,
  _currentDistractionStart: null,

  /**
   * Start a focus session
   * 
   * Begins a new Pomodoro or custom timer session.
   * Defaults to 25-minute work, 5-minute break.
   * In Exam Mode: 30-minute work, 3-minute break.
   * 
   * Requirements: 5.2.1, 5.2.2, 3.2.6
   * 
   * @param workDuration - Work duration in minutes (1-120)
   * @param breakDuration - Break duration in minutes (1-30)
   */
  startFocus: (workDuration = DEFAULT_WORK_DURATION, breakDuration = DEFAULT_BREAK_DURATION) => {
    const { _userId, _cleanupTimer } = get()

    if (!_userId) {
      console.warn('Cannot start focus: No user ID set')
      return
    }

    // Check if Exam Mode is active and adjust durations
    // Import useExamStore dynamically to avoid circular dependency
    try {
      const { useExamStore } = require('./useExamStore')
      const examStore = useExamStore.getState()
      
      if (examStore.isInExamMode()) {
        // Exam Mode adjustments: 30min work, 3min break
        workDuration = 30
        breakDuration = 3
        console.log('Exam Mode active: Adjusted Pomodoro to 30min work / 3min break')
      }
    } catch (error) {
      console.warn('Could not check Exam Mode status:', error)
    }

    // Validate durations
    const validWorkDuration = Math.max(1, Math.min(120, workDuration))
    const validBreakDuration = Math.max(1, Math.min(30, breakDuration))

    // Cleanup any existing timer
    _cleanupTimer()

    // Create new session
    const session: FocusSession = {
      id: generateSessionId(),
      userId: _userId,
      startTime: Date.now(),
      duration: 0,
      distractions: 0,
      distractionTime: 0,
      accuracy: 100,
      type: (workDuration === DEFAULT_WORK_DURATION && breakDuration === DEFAULT_BREAK_DURATION) ? 'pomodoro' : 'custom',
      workDuration: validWorkDuration,
      breakDuration: validBreakDuration,
      phase: 'work',
      cycleCount: 1
    }

    // Start timer
    const timer = setInterval(() => {
      get()._tick()
    }, 1000) // Tick every second

    set({
      currentSession: session,
      isActive: true,
      isPaused: false,
      timeRemaining: validWorkDuration * 60, // Convert to seconds
      phase: 'work',
      cycleCount: 1,
      _timer: timer,
      _sessionStartTime: Date.now()
    })

    console.log(`Started focus session: ${session.id} (${validWorkDuration}min work, ${validBreakDuration}min break)`)
  },

  /**
   * Pause the current focus session
   * 
   * Requirements: 5.2.1
   */
  pauseFocus: () => {
    const { isActive, _cleanupTimer } = get()

    if (!isActive) {
      console.warn('Cannot pause: No active session')
      return
    }

    _cleanupTimer()

    set({ isPaused: true })
    console.log('Focus session paused')
  },

  /**
   * Resume a paused focus session
   * 
   * Requirements: 5.2.1
   */
  resumeFocus: () => {
    const { isActive, isPaused, _cleanupTimer } = get()

    if (!isActive || !isPaused) {
      console.warn('Cannot resume: No paused session')
      return
    }

    _cleanupTimer()

    // Restart timer
    const timer = setInterval(() => {
      get()._tick()
    }, 1000)

    set({
      isPaused: false,
      _timer: timer,
      _sessionStartTime: Date.now()
    })

    console.log('Focus session resumed')
  },

  /**
   * End the current focus session
   * 
   * Saves the session to Firestore and updates statistics.
   * Triggers APE evaluation.
   * 
   * Requirements: 5.2.1, 5.2.6
   */
  endFocus: async () => {
    const { currentSession, _userId, _cleanupTimer, sessions } = get()

    if (!currentSession || !_userId) {
      console.warn('Cannot end focus: No active session')
      return
    }

    _cleanupTimer()

    // Calculate final session data
    const endTime = Date.now()
    const totalDuration = Math.floor((endTime - currentSession.startTime) / (60 * 1000)) // minutes
    const accuracy = calculateFocusAccuracy({
      ...currentSession,
      duration: totalDuration
    })

    const completedSession: FocusSession = {
      ...currentSession,
      endTime,
      duration: totalDuration,
      accuracy
    }

    // Save to Firestore via cache
    await cacheWrite('focusSessions', completedSession, `focusSessions/${_userId}/sessions`, 'create')

    // Update local state
    const updatedSessions = [...sessions, completedSession]
    const newStreak = calculateStreakFromSessions(updatedSessions)
    const todayFocusTime = updatedSessions
      .filter(s => {
        const sessionDate = new Date(s.startTime)
        const today = new Date()
        return sessionDate.toDateString() === today.toDateString()
      })
      .reduce((total, s) => total + s.duration, 0)

    set({
      currentSession: null,
      isActive: false,
      isPaused: false,
      timeRemaining: 0,
      phase: 'idle',
      cycleCount: 0,
      sessions: updatedSessions,
      streak: newStreak,
      totalFocusTime: todayFocusTime,
      _sessionStartTime: null
    })

    console.log(`Ended focus session: ${completedSession.id} (${totalDuration}min, ${accuracy.toFixed(1)}% accuracy)`)

    // Trigger APE evaluation (focus session end is a major event)
    // This would be done by calling useAPEStore.getState().triggerEvaluation('focus-end')
  },

  /**
   * Log a distraction event
   * 
   * Called when the user switches to a non-Zenie app during focus.
   * 
   * Requirements: 5.2.3
   * 
   * @param appName - Name of the distracting app
   */
  logDistraction: (appName: string) => {
    const { currentSession, isActive, _currentDistractionStart } = get()

    if (!isActive || !currentSession) {
      console.warn('Cannot log distraction: No active session')
      return
    }

    if (_currentDistractionStart) {
      console.warn('Distraction already in progress')
      return
    }

    set({ _currentDistractionStart: Date.now() })
    console.log(`Distraction started: ${appName}`)
  },

  /**
   * End the current distraction
   * 
   * Called when the user returns to Zenie.
   * 
   * Requirements: 5.2.3
   */
  endDistraction: () => {
    const { currentSession, _currentDistractionStart } = get()

    if (!currentSession || !_currentDistractionStart) {
      console.warn('Cannot end distraction: No active distraction')
      return
    }

    const distractionDuration = Math.floor((Date.now() - _currentDistractionStart) / (60 * 1000)) // minutes

    // Update session
    const updatedSession: FocusSession = {
      ...currentSession,
      distractions: currentSession.distractions + 1,
      distractionTime: currentSession.distractionTime + distractionDuration
    }

    set({
      currentSession: updatedSession,
      _currentDistractionStart: null
    })

    console.log(`Distraction ended: ${distractionDuration} minutes`)
  },

  /**
   * Calculate accuracy for current session
   * 
   * Requirements: 5.2.4
   * 
   * @returns Accuracy percentage (0-100)
   */
  calculateAccuracy: () => {
    const { currentSession } = get()

    if (!currentSession) {
      return 100
    }

    return calculateFocusAccuracy(currentSession)
  },

  /**
   * Calculate current streak
   * 
   * Requirements: 5.2.5
   * 
   * @returns Streak count (consecutive days)
   */
  calculateStreak: async () => {
    const { sessions } = get()
    const streak = calculateStreakFromSessions(sessions)
    set({ streak })
    return streak
  },

  /**
   * Load focus sessions from cache/Firestore
   * 
   * @param userId - User ID to load sessions for
   */
  loadSessions: async (userId) => {
    try {
      // Query sessions from last 30 days
      const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000)

      const sessions = await cacheQuery(
        'focusSessions',
        'by-userId',
        userId,
        `focusSessions/${userId}/sessions`
      )

      // Filter to last 30 days
      const recentSessions = (sessions as FocusSession[]).filter(
        s => s.startTime >= thirtyDaysAgo
      )

      // Calculate streak and today's focus time
      const streak = calculateStreakFromSessions(recentSessions)
      const today = new Date()
      const todayFocusTime = recentSessions
        .filter(s => {
          const sessionDate = new Date(s.startTime)
          return sessionDate.toDateString() === today.toDateString()
        })
        .reduce((total, s) => total + s.duration, 0)

      set({
        sessions: recentSessions,
        streak,
        totalFocusTime: todayFocusTime
      })

      console.log(`Loaded ${recentSessions.length} focus sessions for user ${userId}`)
    } catch (error: any) {
      console.error('Load sessions error:', error)
    }
  },

  /**
   * Start real-time sync for focus sessions
   * 
   * @param userId - User ID to sync for
   */
  startRealtimeSync: (userId) => {
    const store = get()

    // Cleanup existing listener
    store._cleanupListener()

    // Set user ID
    set({ _userId: userId })

    // Setup real-time listener
    store._setupRealtimeListener(userId)

    // Load initial sessions
    store.loadSessions(userId)

    console.log('Started real-time sync for focus sessions:', userId)
  },

  /**
   * Stop real-time sync
   */
  stopRealtimeSync: () => {
    const { _cleanupListener, _cleanupTimer } = get()

    _cleanupListener()
    _cleanupTimer()

    set({
      _userId: null,
      currentSession: null,
      isActive: false,
      isPaused: false,
      timeRemaining: 0,
      phase: 'idle',
      cycleCount: 0,
      sessions: [],
      distractions: [],
      streak: 0,
      totalFocusTime: 0
    })

    console.log('Stopped real-time sync for focus sessions')
  },

  /**
   * Internal: Timer tick (called every second)
   * 
   * Decrements timeRemaining and handles phase transitions
   */
  _tick: () => {
    const { timeRemaining, currentSession, _transitionPhase } = get()

    if (!currentSession) {
      return
    }

    // Update session duration
    const elapsedMinutes = Math.floor((Date.now() - currentSession.startTime) / (60 * 1000))
    const updatedSession: FocusSession = {
      ...currentSession,
      duration: elapsedMinutes
    }

    set({ currentSession: updatedSession })

    // Decrement time remaining
    const newTimeRemaining = timeRemaining - 1

    if (newTimeRemaining <= 0) {
      // Phase complete - transition to next phase
      _transitionPhase()
    } else {
      set({ timeRemaining: newTimeRemaining })
    }
  },

  /**
   * Internal: Transition to next phase
   * 
   * Implements Pomodoro phase transitions:
   * work → break → work → break → work → long break
   * 
   * Requirements: 5.2.1
   */
  _transitionPhase: () => {
    const { currentSession, phase, cycleCount } = get()

    if (!currentSession) {
      return
    }

    let newPhase: FocusStore['phase']
    let newCycleCount = cycleCount
    let newTimeRemaining: number

    if (phase === 'work') {
      // Work phase complete
      if (cycleCount >= 3) {
        // After 3rd work session → long break
        newPhase = 'long-break'
        newTimeRemaining = DEFAULT_LONG_BREAK_DURATION * 60
        newCycleCount = 0 // Reset cycle
      } else {
        // Regular break
        newPhase = 'break'
        newTimeRemaining = currentSession.breakDuration * 60
      }
    } else {
      // Break complete → back to work
      newPhase = 'work'
      newTimeRemaining = currentSession.workDuration * 60
      newCycleCount = cycleCount + 1
    }

    // Update session phase
    const updatedSession: FocusSession = {
      ...currentSession,
      phase: newPhase === 'idle' ? 'work' : newPhase,
      cycleCount: newCycleCount
    }

    set({
      currentSession: updatedSession,
      phase: newPhase,
      cycleCount: newCycleCount,
      timeRemaining: newTimeRemaining
    })

    console.log(`Phase transition: ${phase} → ${newPhase} (cycle ${newCycleCount})`)
  },

  /**
   * Internal: Set current session
   */
  _setCurrentSession: (session) => {
    set({ currentSession: session })
  },

  /**
   * Internal: Set active state
   */
  _setActive: (isActive) => {
    set({ isActive })
  },

  /**
   * Internal: Set paused state
   */
  _setPaused: (isPaused) => {
    set({ isPaused })
  },

  /**
   * Internal: Set time remaining
   */
  _setTimeRemaining: (seconds) => {
    set({ timeRemaining: seconds })
  },

  /**
   * Internal: Set phase
   */
  _setPhase: (phase) => {
    set({ phase })
  },

  /**
   * Internal: Set cycle count
   */
  _setCycleCount: (count) => {
    set({ cycleCount: count })
  },

  /**
   * Internal: Set streak
   */
  _setStreak: (streak) => {
    set({ streak })
  },

  /**
   * Internal: Set total focus time
   */
  _setTotalFocusTime: (minutes) => {
    set({ totalFocusTime: minutes })
  },

  /**
   * Internal: Set sessions
   */
  _setSessions: (sessions) => {
    set({ sessions })
  },

  /**
   * Internal: Setup real-time Firestore listener
   * 
   * @param userId - User ID to listen to
   */
  _setupRealtimeListener: (userId) => {
    const sessionsRef = collection(db, 'focusSessions', userId, 'sessions')
    const sessionsQuery = query(
      sessionsRef,
      orderBy('startTime', 'desc'),
      limit(100)
    )

    const unsubscribe = onSnapshot(
      sessionsQuery,
      (snapshot) => {
        const sessions: FocusSession[] = []

        snapshot.forEach((doc) => {
          const data = doc.data()
          const session: FocusSession = {
            id: doc.id,
            userId: data.userId || userId,
            startTime: data.startTime?.toMillis?.() || Date.now(),
            endTime: data.endTime?.toMillis?.(),
            duration: data.duration || 0,
            distractions: data.distractions || 0,
            distractionTime: data.distractionTime || 0,
            accuracy: data.accuracy || 100,
            type: data.type || 'pomodoro',
            workDuration: data.workDuration || DEFAULT_WORK_DURATION,
            breakDuration: data.breakDuration || DEFAULT_BREAK_DURATION,
            phase: data.phase || 'work',
            cycleCount: data.cycleCount || 1
          }
          sessions.push(session)
        })

        // Calculate streak and today's focus time
        const streak = calculateStreakFromSessions(sessions)
        const today = new Date()
        const todayFocusTime = sessions
          .filter(s => {
            const sessionDate = new Date(s.startTime)
            return sessionDate.toDateString() === today.toDateString()
          })
          .reduce((total, s) => total + s.duration, 0)

        set({
          sessions,
          streak,
          totalFocusTime: todayFocusTime
        })

        console.log(`Real-time update: ${sessions.length} focus sessions`)
      },
      (error) => {
        console.error('Focus sessions listener error:', error)
      }
    )

    set({ _unsubscribeSessions: unsubscribe })
  },

  /**
   * Internal: Cleanup real-time listener
   */
  _cleanupListener: () => {
    const { _unsubscribeSessions } = get()

    if (_unsubscribeSessions) {
      _unsubscribeSessions()
      set({ _unsubscribeSessions: null })
    }
  },

  /**
   * Internal: Cleanup timer
   */
  _cleanupTimer: () => {
    const { _timer } = get()

    if (_timer) {
      clearInterval(_timer)
      set({ _timer: null })
    }
  }
}))

/**
 * Initialize focus store for a user
 * 
 * Call this when a user logs in
 * 
 * @param userId - User ID to initialize for
 */
export async function initializeFocusStore(userId: string) {
  const store = useFocusStore.getState()
  store.startRealtimeSync(userId)
}

/**
 * Cleanup focus store on logout
 * 
 * Call this when a user logs out
 */
export function cleanupFocusStore() {
  const store = useFocusStore.getState()
  store.stopRealtimeSync()
}
