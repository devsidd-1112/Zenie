/**
 * CANE Store - Context-Aware Nudging Engine
 * 
 * Monitors app usage and triggers intelligent nudges based on:
 * - Social app usage during exam proximity
 * - Gaming with insufficient focus time
 * - Excessive messaging
 * - Idle time detection
 * - Social usage exceeding study time
 * 
 * Features:
 * - App usage tracking and categorization
 * - Rule-based nudge decision engine
 * - Nudge frequency control based on APE intensity
 * - Nudge message generation adapted to APE tone
 * - Event logging for analytics
 * - Firestore sync with offline support via IndexedDB cache
 * 
 * Requirements: 2.2.1, 2.2.2, 2.2.3, 2.2.4, 2.2.5, 2.2.6
 */

import { create } from 'zustand'
import { collection, onSnapshot, Unsubscribe, query, orderBy, limit } from 'firebase/firestore'
import { db } from '../firebase.config'
import { cacheWrite, cacheQuery } from '../lib/cache/operations'
import { APEState } from './useAPEStore'

/**
 * App Usage Event Interface
 * 
 * Tracks when and how long a user uses different apps
 */
export interface AppUsageEvent {
  id: string
  userId: string
  appName: string
  category: 'social' | 'games' | 'edu' | 'comm' | 'other'
  startTime: number // Unix timestamp
  endTime?: number // Unix timestamp
  duration: number // minutes
}

/**
 * Nudge Event Interface
 * 
 * Records when nudges are triggered and user responses
 */
export interface NudgeEvent {
  id: string
  userId: string
  appName: string
  message: string
  tone: APEState['tone']
  timestamp: number // Unix timestamp
  userResponse: 'dismissed' | 'accepted' | null
  ruleTriggered: string // Which CANE rule triggered this nudge
}

/**
 * CANE Store State Interface
 */
interface CANEStore {
  // State
  currentApp: string | null
  currentAppCategory: AppUsageEvent['category'] | null
  appUsageHistory: AppUsageEvent[]
  nudgeHistory: NudgeEvent[]
  lastNudgeTime: number | null
  deviceIdleTime: number // minutes since last activity
  isMonitoring: boolean

  // Internal state
  _unsubscribeUsage: Unsubscribe | null
  _unsubscribeNudges: Unsubscribe | null
  _userId: string | null
  _currentUsageStart: number | null

  // Actions
  logAppUsage: (appName: string, category: AppUsageEvent['category']) => void
  endAppUsage: () => void
  triggerNudge: (appName: string, apeState: APEState, examProximity: number, recentFocusTime: number) => Promise<void>
  dismissNudge: (nudgeId: string) => void
  acceptNudge: (nudgeId: string) => void
  updateIdleTime: (minutes: number) => void
  getTodayUsageStats: () => { socialAppTime: number; studyTime: number; gamingTime: number }
  startMonitoring: (userId: string) => void
  stopMonitoring: () => void

  // Internal actions
  _setCurrentApp: (app: string | null, category: AppUsageEvent['category'] | null) => void
  _setLastNudgeTime: (time: number | null) => void
  _setDeviceIdleTime: (minutes: number) => void
  _setMonitoring: (isMonitoring: boolean) => void
  _setupRealtimeListeners: (userId: string) => void
  _cleanupListeners: () => void
}

/**
 * Generate a unique usage event ID
 */
function generateUsageId(): string {
  return `usage_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

/**
 * Generate a unique nudge event ID
 */
function generateNudgeId(): string {
  return `nudge_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

/**
 * Generate roast message based on tone and context
 * 
 * Requirements: 2.2.3
 * 
 * @param appName - Name of the app being used
 * @param tone - Current APE tone
 * @param context - Context for the roast (exam-urgent, social-excess, etc.)
 * @returns Roast message
 */
export function generateRoast(
  appName: string,
  tone: APEState['tone'],
  context: 'exam-urgent' | 'social-excess' | 'gaming-focus'
): string {
  if (context === 'exam-urgent') {
    switch (tone) {
      case 'savage':
        return `Seriously? ${appName} right now? Your exam is in days 💀`
      case 'funny':
        return `Bro, ${appName} can wait. Your future can't 😅`
      case 'serious':
        return `Focus required. Close ${appName} and return to studying.`
      case 'gentle':
        return `Hey, maybe take a break from ${appName}? Your exam is coming up.`
      default:
        return `Time to focus! Your exam is approaching. Close ${appName}.`
    }
  } else if (context === 'social-excess') {
    switch (tone) {
      case 'savage':
        return `Bro… your phone is winning 💀📱📚`
      case 'funny':
        return `Your social apps are getting more attention than your books 😬`
      case 'serious':
        return `Social media usage exceeds study time. Adjust your priorities.`
      case 'gentle':
        return `You've spent more time on social apps than studying today. Maybe balance it out?`
      default:
        return `Social app time > Study time. Time to refocus!`
    }
  } else if (context === 'gaming-focus') {
    switch (tone) {
      case 'savage':
        return `Gaming without focus time? Bold strategy 💀🎮`
      case 'funny':
        return `Maybe earn some focus time before the gaming session? 😅`
      case 'serious':
        return `Insufficient focus time today. Complete a focus session first.`
      case 'gentle':
        return `How about a quick focus session before gaming?`
      default:
        return `Focus first, game later!`
    }
  }

  return `Time to refocus!`
}

/**
 * Generate guilt trip message
 * 
 * Requirements: 2.2.3
 * 
 * @param appName - Name of the app being used
 * @param tone - Current APE tone
 * @returns Guilt trip message
 */
export function generateGuiltTrip(appName: string, tone: APEState['tone']): string {
  switch (tone) {
    case 'savage':
      return `${appName}? Really? Your tasks are crying 😭`
    case 'funny':
      return `Your to-do list is feeling neglected while you're on ${appName} 😢`
    case 'serious':
      return `You have pending tasks. ${appName} can wait.`
    case 'gentle':
      return `You have some tasks waiting. Maybe check them out?`
    default:
      return `Don't forget about your tasks!`
  }
}

/**
 * Generate reminder message
 * 
 * Requirements: 2.2.3
 * 
 * @param tone - Current APE tone
 * @param context - Context for the reminder
 * @returns Reminder message
 */
export function generateReminder(tone: APEState['tone'], context: string): string {
  if (context === 'messaging-excessive') {
    switch (tone) {
      case 'savage':
        return `Bro, you've opened messages 3 times in 10 minutes 💀`
      case 'funny':
        return `Your messaging app is getting a workout today 😅`
      case 'serious':
        return `Excessive messaging detected. Focus on your priorities.`
      case 'gentle':
        return `You've been checking messages a lot. Everything okay?`
      default:
        return `Frequent messaging detected. Stay focused!`
    }
  }

  return `Stay focused on your goals!`
}

/**
 * Generate micro-task suggestion
 * 
 * Requirements: 2.2.3
 * 
 * @returns Micro-task suggestion message
 */
export function generateMicroTaskSuggestion(): string {
  const suggestions = [
    'Quick task: Organize your desk (2 min)',
    'Micro-task: Review today\'s notes (3 min)',
    'Quick win: Complete one flashcard (1 min)',
    'Mini-task: Write down tomorrow\'s top 3 priorities (2 min)',
    'Quick task: Stretch and hydrate (2 min)'
  ]

  return suggestions[Math.floor(Math.random() * suggestions.length)]
}

/**
 * Check if enough time has passed since last nudge
 * 
 * Formula: minimumInterval = (6 - nudgeIntensity) * 10 minutes
 * 
 * Requirements: 2.2.5
 * 
 * @param lastNudgeTime - Timestamp of last nudge
 * @param nudgeIntensity - Current nudge intensity (1-5)
 * @returns True if enough time has passed
 */
export function canNudge(lastNudgeTime: number | null, nudgeIntensity: number): boolean {
  if (!lastNudgeTime) {
    return true // No previous nudge
  }

  const now = Date.now()
  const timeSinceLastNudge = (now - lastNudgeTime) / (60 * 1000) // minutes
  const minimumInterval = (6 - nudgeIntensity) * 10 // minutes

  return timeSinceLastNudge >= minimumInterval
}

/**
 * CANE Store
 * 
 * Zustand store for managing the Context-Aware Nudging Engine
 */
export const useCANEStore = create<CANEStore>((set, get) => ({
  // Initial state
  currentApp: null,
  currentAppCategory: null,
  appUsageHistory: [],
  nudgeHistory: [],
  lastNudgeTime: null,
  deviceIdleTime: 0,
  isMonitoring: false,
  _unsubscribeUsage: null,
  _unsubscribeNudges: null,
  _userId: null,
  _currentUsageStart: null,

  /**
   * Log app usage
   * 
   * Called when user switches to a different app.
   * Ends previous usage and starts tracking new app.
   * 
   * Requirements: 2.2.1
   * 
   * @param appName - Name of the app
   * @param category - App category
   */
  logAppUsage: (appName, category) => {
    const { _userId, currentApp, _currentUsageStart, endAppUsage } = get()

    if (!_userId) {
      console.warn('Cannot log app usage: No user ID set')
      return
    }

    // End previous app usage if exists
    if (currentApp && _currentUsageStart) {
      endAppUsage()
    }

    // Start tracking new app
    set({
      currentApp: appName,
      currentAppCategory: category,
      _currentUsageStart: Date.now(),
      deviceIdleTime: 0 // Reset idle time on app usage
    })

    console.log(`Started tracking: ${appName} (${category})`)
  },

  /**
   * End current app usage
   * 
   * Saves the usage event to Firestore and updates history.
   * 
   * Requirements: 2.2.1
   */
  endAppUsage: async () => {
    const { _userId, currentApp, currentAppCategory, _currentUsageStart, appUsageHistory } = get()

    if (!currentApp || !_currentUsageStart || !_userId) {
      return
    }

    const endTime = Date.now()
    const duration = Math.floor((endTime - _currentUsageStart) / (60 * 1000)) // minutes

    const usageEvent: AppUsageEvent = {
      id: generateUsageId(),
      userId: _userId,
      appName: currentApp,
      category: currentAppCategory || 'other',
      startTime: _currentUsageStart,
      endTime,
      duration
    }

    // Save to Firestore via cache
    await cacheWrite('appUsage', usageEvent, `appUsage/${_userId}/events`, 'create')

    // Update local state
    set({
      appUsageHistory: [...appUsageHistory, usageEvent],
      currentApp: null,
      currentAppCategory: null,
      _currentUsageStart: null
    })

    console.log(`Ended tracking: ${currentApp} (${duration} min)`)
  },

  /**
   * Trigger nudge based on CANE rules
   * 
   * Evaluates all CANE rules and triggers appropriate nudge if conditions are met.
   * 
   * Requirements: 2.2.2, 2.2.3, 2.2.4, 2.2.5, 2.2.6
   * 
   * @param appName - Current app name
   * @param apeState - Current APE state
   * @param examProximity - Days until next exam
   * @param recentFocusTime - Minutes of focus in last session
   */
  triggerNudge: async (appName, apeState, examProximity, recentFocusTime) => {
    const {
      _userId,
      currentAppCategory,
      lastNudgeTime,
      deviceIdleTime,
      nudgeHistory,
      getTodayUsageStats
    } = get()

    if (!_userId) {
      console.warn('Cannot trigger nudge: No user ID set')
      return
    }

    // Check if enough time has passed since last nudge
    if (!canNudge(lastNudgeTime, apeState.nudgeIntensity)) {
      console.log('Nudge suppressed: Too soon since last nudge')
      return
    }

    let shouldNudge = false
    let nudgeMessage = ''
    let ruleTriggered = ''

    const stats = getTodayUsageStats()

    // Rule 1: Social apps during exam proximity
    if (currentAppCategory === 'social' && examProximity <= 3) {
      shouldNudge = true
      nudgeMessage = generateRoast(appName, apeState.tone, 'exam-urgent')
      ruleTriggered = 'social-exam-urgency'
    }
    // Rule 2: Gaming with insufficient focus time
    else if (currentAppCategory === 'games' && recentFocusTime < 30) {
      shouldNudge = true
      nudgeMessage = generateRoast(appName, apeState.tone, 'gaming-focus')
      ruleTriggered = 'gaming-insufficient-focus'
    }
    // Rule 3: Educational content (no nudge)
    else if (currentAppCategory === 'edu') {
      shouldNudge = false
      console.log('Educational content detected - no nudge')
    }
    // Rule 4: Excessive messaging (check recent usage)
    else if (currentAppCategory === 'comm') {
      // Count messaging app opens in last 10 minutes
      const tenMinutesAgo = Date.now() - (10 * 60 * 1000)
      const recentCommUsage = get().appUsageHistory.filter(
        event => event.category === 'comm' && event.startTime >= tenMinutesAgo
      )

      if (recentCommUsage.length > 3) {
        shouldNudge = true
        nudgeMessage = generateReminder(apeState.tone, 'messaging-excessive')
        ruleTriggered = 'excessive-messaging'
      }
    }
    // Rule 5: Idle time
    else if (deviceIdleTime > 10) {
      shouldNudge = true
      nudgeMessage = generateMicroTaskSuggestion()
      ruleTriggered = 'idle-time'
    }

    // Rule 6: Social usage exceeds study time (roast)
    if (stats.socialAppTime > stats.studyTime && stats.socialAppTime > 60) {
      shouldNudge = true
      nudgeMessage = generateRoast(appName, apeState.tone, 'social-excess')
      ruleTriggered = 'social-exceeds-study'
    }

    if (shouldNudge) {
      // Create nudge event
      const nudgeEvent: NudgeEvent = {
        id: generateNudgeId(),
        userId: _userId,
        appName,
        message: nudgeMessage,
        tone: apeState.tone,
        timestamp: Date.now(),
        userResponse: null,
        ruleTriggered
      }

      // Save to Firestore via cache
      await cacheWrite('nudges', nudgeEvent, `nudges/${_userId}/events`, 'create')

      // Update local state
      set({
        nudgeHistory: [...nudgeHistory, nudgeEvent],
        lastNudgeTime: Date.now()
      })

      console.log(`Nudge triggered: ${ruleTriggered} - "${nudgeMessage}"`)

      // TODO: Display nudge modal in UI
      // This would be handled by the UI layer listening to nudgeHistory changes
    }
  },

  /**
   * Dismiss a nudge
   * 
   * Records that user dismissed the nudge without taking action.
   * 
   * Requirements: 2.2.6
   * 
   * @param nudgeId - ID of the nudge to dismiss
   */
  dismissNudge: async (nudgeId) => {
    const { _userId, nudgeHistory } = get()

    if (!_userId) {
      return
    }

    const nudge = nudgeHistory.find(n => n.id === nudgeId)

    if (!nudge) {
      console.warn(`Nudge not found: ${nudgeId}`)
      return
    }

    // Update nudge with user response
    const updatedNudge: NudgeEvent = {
      ...nudge,
      userResponse: 'dismissed'
    }

    // Save to Firestore via cache
    await cacheWrite('nudges', updatedNudge, `nudges/${_userId}/events`, 'update')

    // Update local state
    set({
      nudgeHistory: nudgeHistory.map(n => n.id === nudgeId ? updatedNudge : n)
    })

    console.log(`Nudge dismissed: ${nudgeId}`)
  },

  /**
   * Accept a nudge
   * 
   * Records that user accepted the nudge and took action.
   * 
   * Requirements: 2.2.6
   * 
   * @param nudgeId - ID of the nudge to accept
   */
  acceptNudge: async (nudgeId) => {
    const { _userId, nudgeHistory } = get()

    if (!_userId) {
      return
    }

    const nudge = nudgeHistory.find(n => n.id === nudgeId)

    if (!nudge) {
      console.warn(`Nudge not found: ${nudgeId}`)
      return
    }

    // Update nudge with user response
    const updatedNudge: NudgeEvent = {
      ...nudge,
      userResponse: 'accepted'
    }

    // Save to Firestore via cache
    await cacheWrite('nudges', updatedNudge, `nudges/${_userId}/events`, 'update')

    // Update local state
    set({
      nudgeHistory: nudgeHistory.map(n => n.id === nudgeId ? updatedNudge : n)
    })

    console.log(`Nudge accepted: ${nudgeId}`)
  },

  /**
   * Update device idle time
   * 
   * Called periodically to track how long the device has been idle.
   * 
   * @param minutes - Minutes of idle time
   */
  updateIdleTime: (minutes) => {
    set({ deviceIdleTime: minutes })
  },

  /**
   * Get today's usage statistics
   * 
   * Calculates total time spent on different app categories today.
   * 
   * @returns Usage stats for today
   */
  getTodayUsageStats: () => {
    const { appUsageHistory } = get()
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const todayUsage = appUsageHistory.filter(event => {
      const eventDate = new Date(event.startTime)
      return eventDate >= today
    })

    const socialAppTime = todayUsage
      .filter(e => e.category === 'social')
      .reduce((total, e) => total + e.duration, 0)

    const studyTime = todayUsage
      .filter(e => e.category === 'edu')
      .reduce((total, e) => total + e.duration, 0)

    const gamingTime = todayUsage
      .filter(e => e.category === 'games')
      .reduce((total, e) => total + e.duration, 0)

    return { socialAppTime, studyTime, gamingTime }
  },

  /**
   * Start monitoring app usage
   * 
   * Sets up real-time listeners and begins tracking.
   * 
   * @param userId - User ID to monitor for
   */
  startMonitoring: (userId) => {
    const store = get()

    // Cleanup existing listeners
    store._cleanupListeners()

    // Set user ID
    set({ _userId: userId, isMonitoring: true })

    // Setup real-time listeners
    store._setupRealtimeListeners(userId)

    console.log('Started CANE monitoring for user:', userId)
  },

  /**
   * Stop monitoring app usage
   * 
   * Cleans up listeners and stops tracking.
   */
  stopMonitoring: () => {
    const { endAppUsage, _cleanupListeners } = get()

    // End current usage if exists
    endAppUsage()

    // Cleanup listeners
    _cleanupListeners()

    set({
      _userId: null,
      isMonitoring: false,
      currentApp: null,
      currentAppCategory: null,
      appUsageHistory: [],
      nudgeHistory: [],
      lastNudgeTime: null,
      deviceIdleTime: 0
    })

    console.log('Stopped CANE monitoring')
  },

  /**
   * Internal: Set current app
   */
  _setCurrentApp: (app, category) => {
    set({ currentApp: app, currentAppCategory: category })
  },

  /**
   * Internal: Set last nudge time
   */
  _setLastNudgeTime: (time) => {
    set({ lastNudgeTime: time })
  },

  /**
   * Internal: Set device idle time
   */
  _setDeviceIdleTime: (minutes) => {
    set({ deviceIdleTime: minutes })
  },

  /**
   * Internal: Set monitoring state
   */
  _setMonitoring: (isMonitoring) => {
    set({ isMonitoring })
  },

  /**
   * Internal: Setup real-time Firestore listeners
   * 
   * @param userId - User ID to listen to
   */
  _setupRealtimeListeners: (userId) => {
    // Listen to app usage events
    const usageRef = collection(db, 'appUsage', userId, 'events')
    const usageQuery = query(usageRef, orderBy('startTime', 'desc'), limit(100))

    const unsubscribeUsage = onSnapshot(
      usageQuery,
      (snapshot) => {
        const events: AppUsageEvent[] = []

        snapshot.forEach((doc) => {
          const data = doc.data()
          const event: AppUsageEvent = {
            id: doc.id,
            userId: data.userId || userId,
            appName: data.appName || '',
            category: data.category || 'other',
            startTime: data.startTime?.toMillis?.() || Date.now(),
            endTime: data.endTime?.toMillis?.(),
            duration: data.duration || 0
          }
          events.push(event)
        })

        set({ appUsageHistory: events })
        console.log(`Real-time update: ${events.length} usage events`)
      },
      (error) => {
        console.error('App usage listener error:', error)
      }
    )

    // Listen to nudge events
    const nudgesRef = collection(db, 'nudges', userId, 'events')
    const nudgesQuery = query(nudgesRef, orderBy('timestamp', 'desc'), limit(50))

    const unsubscribeNudges = onSnapshot(
      nudgesQuery,
      (snapshot) => {
        const events: NudgeEvent[] = []

        snapshot.forEach((doc) => {
          const data = doc.data()
          const event: NudgeEvent = {
            id: doc.id,
            userId: data.userId || userId,
            appName: data.appName || '',
            message: data.message || '',
            tone: data.tone || 'motivational',
            timestamp: data.timestamp?.toMillis?.() || Date.now(),
            userResponse: data.userResponse || null,
            ruleTriggered: data.ruleTriggered || ''
          }
          events.push(event)
        })

        set({ nudgeHistory: events })
        console.log(`Real-time update: ${events.length} nudge events`)
      },
      (error) => {
        console.error('Nudge events listener error:', error)
      }
    )

    set({
      _unsubscribeUsage: unsubscribeUsage,
      _unsubscribeNudges: unsubscribeNudges
    })
  },

  /**
   * Internal: Cleanup real-time listeners
   */
  _cleanupListeners: () => {
    const { _unsubscribeUsage, _unsubscribeNudges } = get()

    if (_unsubscribeUsage) {
      _unsubscribeUsage()
      set({ _unsubscribeUsage: null })
    }

    if (_unsubscribeNudges) {
      _unsubscribeNudges()
      set({ _unsubscribeNudges: null })
    }
  }
}))

/**
 * Initialize CANE for a user
 * 
 * Call this when a user logs in to start the CANE engine
 * 
 * @param userId - User ID to initialize CANE for
 */
export async function initializeCANE(userId: string) {
  const store = useCANEStore.getState()
  store.startMonitoring(userId)
}

/**
 * Cleanup CANE on logout
 * 
 * Call this when a user logs out
 */
export function cleanupCANE() {
  const store = useCANEStore.getState()
  store.stopMonitoring()
}
