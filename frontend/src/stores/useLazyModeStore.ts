/**
 * Lazy Mode Store
 * 
 * Manages Lazy Mode activation and progression logic for users experiencing
 * low motivation. Provides micro-tasks to build momentum.
 * 
 * Features:
 * - Automatic activation based on conditions (idle time, mood, task completion)
 * - Micro-task tracking
 * - Progression to normal tasks after 3 completions
 * - Daily activation limit (max 3 per day)
 * - Integration with APE state
 */

import { create } from 'zustand'

/**
 * Micro Task Interface
 */
export interface MicroTask {
  id: string
  title: string
  estimatedTime: number // 1-3 minutes
  completed: boolean
  timestamp: number
}

/**
 * Lazy Mode Session Interface
 */
export interface LazyModeSession {
  id: string
  userId: string
  activatedAt: number
  deactivatedAt?: number
  trigger: 'idle' | 'low-mood' | 'no-tasks-completed'
  microTasksCompleted: number
  transitionedToNormalTask: boolean
}

/**
 * Lazy Mode Store State
 */
interface LazyModeStore {
  isActive: boolean
  currentSession: LazyModeSession | null
  microTasks: MicroTask[]
  microTasksCompletedToday: number
  activationsToday: number
  lastActivationDate: string // YYYY-MM-DD
  
  // Actions
  checkActivationConditions: (idleMinutes: number, moodScore: number, tasksCompletedToday: number) => boolean
  activateLazyMode: (trigger: 'idle' | 'low-mood' | 'no-tasks-completed', userId: string) => void
  deactivateLazyMode: () => void
  addMicroTask: (title: string, estimatedTime: number) => void
  completeMicroTask: (taskId: string) => void
  shouldSuggestNormalTask: () => boolean
  canActivateToday: () => boolean
  resetDailyCounters: () => void
}

/**
 * Check if Lazy Mode should activate based on conditions
 * 
 * Conditions:
 * - idle > 15 minutes
 * - moodScore < 4
 * - no tasks completed today
 * 
 * @param idleMinutes - Minutes of idle time
 * @param moodScore - Current mood score (0-10)
 * @param tasksCompletedToday - Number of tasks completed today
 * @returns true if Lazy Mode should activate
 */
export function shouldActivateLazyMode(
  idleMinutes: number,
  moodScore: number,
  tasksCompletedToday: number
): boolean {
  // Condition 1: Idle time > 15 minutes
  if (idleMinutes > 15) {
    return true
  }
  
  // Condition 2: Low mood (< 4)
  if (moodScore < 4) {
    return true
  }
  
  // Condition 3: No tasks completed today
  if (tasksCompletedToday === 0) {
    return true
  }
  
  return false
}

/**
 * Lazy Mode Store Implementation
 */
export const useLazyModeStore = create<LazyModeStore>((set, get) => ({
  isActive: false,
  currentSession: null,
  microTasks: [],
  microTasksCompletedToday: 0,
  activationsToday: 0,
  lastActivationDate: '',
  
  /**
   * Check if Lazy Mode should activate
   */
  checkActivationConditions: (idleMinutes: number, moodScore: number, tasksCompletedToday: number) => {
    return shouldActivateLazyMode(idleMinutes, moodScore, tasksCompletedToday)
  },
  
  /**
   * Activate Lazy Mode
   */
  activateLazyMode: (trigger: 'idle' | 'low-mood' | 'no-tasks-completed', userId: string) => {
    const state = get()
    
    // Check if already active
    if (state.isActive) {
      return
    }
    
    // Check if we need to reset daily counters (new day)
    const today = new Date().toISOString().split('T')[0]
    if (state.lastActivationDate !== today && state.lastActivationDate !== '') {
      get().resetDailyCounters()
    }
    
    // Check daily limit (after potential reset)
    const currentState = get()
    if (!currentState.canActivateToday()) {
      console.log('Lazy Mode: Daily activation limit reached (3 per day)')
      return
    }
    
    // Create new session
    const session: LazyModeSession = {
      id: `lazy-session-${Date.now()}`,
      userId,
      activatedAt: Date.now(),
      trigger,
      microTasksCompleted: 0,
      transitionedToNormalTask: false
    }
    
    set(state => ({
      isActive: true,
      currentSession: session,
      microTasks: [],
      activationsToday: state.activationsToday + 1,
      lastActivationDate: today
    }))
    
    console.log(`Lazy Mode activated: ${trigger}`)
  },
  
  /**
   * Deactivate Lazy Mode
   */
  deactivateLazyMode: () => {
    const state = get()
    
    if (!state.isActive || !state.currentSession) {
      return
    }
    
    // Update session
    const updatedSession: LazyModeSession = {
      ...state.currentSession,
      deactivatedAt: Date.now()
    }
    
    set({
      isActive: false,
      currentSession: updatedSession,
      microTasks: []
    })
    
    console.log('Lazy Mode deactivated')
  },
  
  /**
   * Add a micro-task
   */
  addMicroTask: (title: string, estimatedTime: number) => {
    const newTask: MicroTask = {
      id: `micro-task-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      title,
      estimatedTime,
      completed: false,
      timestamp: Date.now()
    }
    
    set(state => ({
      microTasks: [...state.microTasks, newTask]
    }))
  },
  
  /**
   * Complete a micro-task
   */
  completeMicroTask: (taskId: string) => {
    const state = get()
    
    set(state => {
      const updatedTasks = state.microTasks.map(task =>
        task.id === taskId ? { ...task, completed: true } : task
      )
      
      const completedCount = updatedTasks.filter(t => t.completed).length
      
      // Update session
      const updatedSession = state.currentSession
        ? { ...state.currentSession, microTasksCompleted: completedCount }
        : null
      
      return {
        microTasks: updatedTasks,
        currentSession: updatedSession,
        microTasksCompletedToday: state.microTasksCompletedToday + 1
      }
    })
    
    console.log('Micro-task completed:', taskId)
  },
  
  /**
   * Check if should suggest normal task (after 3 micro-tasks)
   */
  shouldSuggestNormalTask: () => {
    const state = get()
    
    if (!state.currentSession) {
      return false
    }
    
    return state.currentSession.microTasksCompleted >= 3
  },
  
  /**
   * Check if can activate Lazy Mode today (max 3 per day)
   */
  canActivateToday: () => {
    const state = get()
    const today = new Date().toISOString().split('T')[0]
    
    // Reset if different day
    if (state.lastActivationDate !== today) {
      return true
    }
    
    return state.activationsToday < 3
  },
  
  /**
   * Reset daily counters
   */
  resetDailyCounters: () => {
    const today = new Date().toISOString().split('T')[0]
    
    set({
      activationsToday: 0,
      microTasksCompletedToday: 0,
      lastActivationDate: today
    })
  }
}))

/**
 * Initialize Lazy Mode Store
 */
export function initializeLazyModeStore(): void {
  const store = useLazyModeStore.getState()
  store.resetDailyCounters()
}

/**
 * Cleanup Lazy Mode Store
 */
export function cleanupLazyModeStore(): void {
  useLazyModeStore.setState({
    isActive: false,
    currentSession: null,
    microTasks: [],
    microTasksCompletedToday: 0,
    activationsToday: 0,
    lastActivationDate: ''
  })
}
