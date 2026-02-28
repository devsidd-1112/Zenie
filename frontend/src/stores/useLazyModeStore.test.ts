/**
 * Lazy Mode Store Tests
 * 
 * Tests for Lazy Mode activation and progression logic including:
 * - Activation conditions
 * - Micro-task tracking
 * - Progression to normal tasks
 * - Daily activation limits
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { useLazyModeStore, shouldActivateLazyMode } from './useLazyModeStore'

describe('Lazy Mode Store', () => {
  beforeEach(() => {
    // Reset store state
    useLazyModeStore.setState({
      isActive: false,
      currentSession: null,
      microTasks: [],
      microTasksCompletedToday: 0,
      activationsToday: 0,
      lastActivationDate: ''
    })
  })

  describe('Activation Conditions', () => {
    it('should activate when idle time > 15 minutes', () => {
      const result = shouldActivateLazyMode(16, 7, 5)
      expect(result).toBe(true)
    })

    it('should not activate when idle time <= 15 minutes', () => {
      const result = shouldActivateLazyMode(15, 7, 5)
      expect(result).toBe(false)
    })

    it('should activate when mood score < 4', () => {
      const result = shouldActivateLazyMode(5, 3, 5)
      expect(result).toBe(true)
    })

    it('should not activate when mood score >= 4', () => {
      const result = shouldActivateLazyMode(5, 4, 5)
      expect(result).toBe(false)
    })

    it('should activate when no tasks completed today', () => {
      const result = shouldActivateLazyMode(5, 7, 0)
      expect(result).toBe(true)
    })

    it('should not activate when tasks completed today', () => {
      const result = shouldActivateLazyMode(5, 7, 1)
      expect(result).toBe(false)
    })

    it('should activate if ANY condition is true', () => {
      // Only idle condition true
      expect(shouldActivateLazyMode(20, 7, 5)).toBe(true)
      
      // Only mood condition true
      expect(shouldActivateLazyMode(5, 2, 5)).toBe(true)
      
      // Only no tasks condition true
      expect(shouldActivateLazyMode(5, 7, 0)).toBe(true)
    })

    it('should not activate if ALL conditions are false', () => {
      const result = shouldActivateLazyMode(10, 7, 5)
      expect(result).toBe(false)
    })
  })

  describe('Lazy Mode Activation', () => {
    it('should activate Lazy Mode', () => {
      const store = useLazyModeStore.getState()

      store.activateLazyMode('idle', 'user1')

      const state = useLazyModeStore.getState()
      expect(state.isActive).toBe(true)
      expect(state.currentSession).not.toBeNull()
      expect(state.currentSession?.trigger).toBe('idle')
    })

    it('should not activate if already active', () => {
      const store = useLazyModeStore.getState()

      store.activateLazyMode('idle', 'user1')
      const firstSession = useLazyModeStore.getState().currentSession

      store.activateLazyMode('low-mood', 'user1')
      const secondSession = useLazyModeStore.getState().currentSession

      expect(firstSession?.id).toBe(secondSession?.id)
    })

    it('should increment activations today counter', () => {
      const store = useLazyModeStore.getState()

      store.activateLazyMode('idle', 'user1')

      const state = useLazyModeStore.getState()
      expect(state.activationsToday).toBe(1)
    })

    it('should set last activation date', () => {
      const store = useLazyModeStore.getState()

      store.activateLazyMode('idle', 'user1')

      const state = useLazyModeStore.getState()
      const today = new Date().toISOString().split('T')[0]
      expect(state.lastActivationDate).toBe(today)
    })

    it('should deactivate Lazy Mode', () => {
      const store = useLazyModeStore.getState()

      store.activateLazyMode('idle', 'user1')
      store.deactivateLazyMode()

      const state = useLazyModeStore.getState()
      expect(state.isActive).toBe(false)
      expect(state.currentSession?.deactivatedAt).toBeDefined()
    })
  })

  describe('Daily Activation Limit', () => {
    it('should allow up to 3 activations per day', () => {
      const store = useLazyModeStore.getState()

      // First activation
      store.activateLazyMode('idle', 'user1')
      expect(useLazyModeStore.getState().isActive).toBe(true)
      store.deactivateLazyMode()

      // Second activation
      store.activateLazyMode('low-mood', 'user1')
      expect(useLazyModeStore.getState().isActive).toBe(true)
      store.deactivateLazyMode()

      // Third activation
      store.activateLazyMode('no-tasks-completed', 'user1')
      expect(useLazyModeStore.getState().isActive).toBe(true)
      store.deactivateLazyMode()

      expect(useLazyModeStore.getState().activationsToday).toBe(3)
    })

    it('should not activate more than 3 times per day', () => {
      const store = useLazyModeStore.getState()

      // Activate 3 times
      for (let i = 0; i < 3; i++) {
        store.activateLazyMode('idle', 'user1')
        store.deactivateLazyMode()
      }

      // Try 4th activation
      store.activateLazyMode('idle', 'user1')

      const state = useLazyModeStore.getState()
      expect(state.isActive).toBe(false)
      expect(state.activationsToday).toBe(3)
    })

    it('should check if can activate today', () => {
      const store = useLazyModeStore.getState()

      expect(store.canActivateToday()).toBe(true)

      // Activate 3 times
      for (let i = 0; i < 3; i++) {
        store.activateLazyMode('idle', 'user1')
        store.deactivateLazyMode()
      }

      expect(store.canActivateToday()).toBe(false)
    })

    it('should reset counters on new day', () => {
      const store = useLazyModeStore.getState()

      // Set yesterday's date
      const yesterday = new Date()
      yesterday.setDate(yesterday.getDate() - 1)
      const yesterdayStr = yesterday.toISOString().split('T')[0]

      useLazyModeStore.setState({
        activationsToday: 3,
        lastActivationDate: yesterdayStr
      })

      // Try to activate today
      store.activateLazyMode('idle', 'user1')

      const state = useLazyModeStore.getState()
      expect(state.isActive).toBe(true)
      expect(state.activationsToday).toBe(1)
    })
  })

  describe('Micro-Task Management', () => {
    beforeEach(() => {
      const store = useLazyModeStore.getState()
      store.activateLazyMode('idle', 'user1')
    })

    it('should add a micro-task', () => {
      const store = useLazyModeStore.getState()

      store.addMicroTask('Organize desk', 2)

      const state = useLazyModeStore.getState()
      expect(state.microTasks).toHaveLength(1)
      expect(state.microTasks[0].title).toBe('Organize desk')
      expect(state.microTasks[0].estimatedTime).toBe(2)
      expect(state.microTasks[0].completed).toBe(false)
    })

    it('should complete a micro-task', () => {
      const store = useLazyModeStore.getState()

      store.addMicroTask('Organize desk', 2)
      const taskId = useLazyModeStore.getState().microTasks[0].id

      store.completeMicroTask(taskId)

      const state = useLazyModeStore.getState()
      expect(state.microTasks[0].completed).toBe(true)
      expect(state.microTasksCompletedToday).toBe(1)
    })

    it('should update session micro-tasks completed count', () => {
      const store = useLazyModeStore.getState()

      store.addMicroTask('Task 1', 1)
      store.addMicroTask('Task 2', 2)

      const task1Id = useLazyModeStore.getState().microTasks[0].id
      const task2Id = useLazyModeStore.getState().microTasks[1].id

      store.completeMicroTask(task1Id)
      store.completeMicroTask(task2Id)

      const state = useLazyModeStore.getState()
      expect(state.currentSession?.microTasksCompleted).toBe(2)
    })
  })

  describe('Progression to Normal Tasks', () => {
    beforeEach(() => {
      const store = useLazyModeStore.getState()
      store.activateLazyMode('idle', 'user1')
    })

    it('should not suggest normal task before 3 completions', () => {
      const store = useLazyModeStore.getState()

      store.addMicroTask('Task 1', 1)
      const taskId = useLazyModeStore.getState().microTasks[0].id
      store.completeMicroTask(taskId)

      expect(store.shouldSuggestNormalTask()).toBe(false)
    })

    it('should suggest normal task after 3 completions', () => {
      const store = useLazyModeStore.getState()

      // Complete 3 micro-tasks
      for (let i = 0; i < 3; i++) {
        store.addMicroTask(`Task ${i + 1}`, 1)
        const taskId = useLazyModeStore.getState().microTasks[i].id
        store.completeMicroTask(taskId)
      }

      expect(store.shouldSuggestNormalTask()).toBe(true)
    })

    it('should suggest normal task after more than 3 completions', () => {
      const store = useLazyModeStore.getState()

      // Complete 5 micro-tasks
      for (let i = 0; i < 5; i++) {
        store.addMicroTask(`Task ${i + 1}`, 1)
        const taskId = useLazyModeStore.getState().microTasks[i].id
        store.completeMicroTask(taskId)
      }

      expect(store.shouldSuggestNormalTask()).toBe(true)
    })
  })

  describe('Integration Scenarios', () => {
    it('should handle complete Lazy Mode session', () => {
      const store = useLazyModeStore.getState()

      // Activate
      store.activateLazyMode('low-mood', 'user1')
      expect(useLazyModeStore.getState().isActive).toBe(true)

      // Add and complete micro-tasks
      for (let i = 0; i < 3; i++) {
        store.addMicroTask(`Micro Task ${i + 1}`, 2)
        const taskId = useLazyModeStore.getState().microTasks[i].id
        store.completeMicroTask(taskId)
      }

      // Check progression
      expect(store.shouldSuggestNormalTask()).toBe(true)

      // Deactivate
      store.deactivateLazyMode()
      expect(useLazyModeStore.getState().isActive).toBe(false)
    })

    it('should track multiple sessions in a day', () => {
      const store = useLazyModeStore.getState()

      // Session 1
      store.activateLazyMode('idle', 'user1')
      store.addMicroTask('Task 1', 1)
      store.deactivateLazyMode()

      // Session 2
      store.activateLazyMode('low-mood', 'user1')
      store.addMicroTask('Task 2', 2)
      store.deactivateLazyMode()

      const state = useLazyModeStore.getState()
      expect(state.activationsToday).toBe(2)
    })

    it('should handle edge case of exactly 15 minutes idle', () => {
      // Should not activate at exactly 15 minutes
      expect(shouldActivateLazyMode(15, 7, 5)).toBe(false)
      
      // Should activate at 15.1 minutes
      expect(shouldActivateLazyMode(15.1, 7, 5)).toBe(true)
    })

    it('should handle edge case of mood score exactly 4', () => {
      // Should not activate at exactly 4
      expect(shouldActivateLazyMode(5, 4, 5)).toBe(false)
      
      // Should activate at 3.9
      expect(shouldActivateLazyMode(5, 3.9, 5)).toBe(true)
    })
  })
})
