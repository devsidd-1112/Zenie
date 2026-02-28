/**
 * APE Store Tests
 * 
 * Tests for the Adaptive Personality Engine store and algorithms
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'

// Mock Firebase before importing the store
vi.mock('../firebase.config', () => ({
  db: {},
  auth: {},
  storage: {},
  messaging: {}
}))

// Mock cache operations
vi.mock('../lib/cache/operations', () => ({
  cacheRead: vi.fn(),
  cacheWrite: vi.fn(),
  cacheDelete: vi.fn(),
  cacheQuery: vi.fn()
}))

import {
  calculateLazinessScore,
  calculateFocusScore,
  calculateStressScore,
  determineTimeOfDay,
  calculateProductivityTrend,
  calculateExamProximity,
  applyAPERules,
  APEInputs,
  APEState
} from './useAPEStore'

describe('APE Calculation Functions', () => {
  describe('calculateLazinessScore', () => {
    it('should calculate laziness score from idle time and task delays', () => {
      // Formula: (idleMinutes / 60) + (taskDelays / 10)
      expect(calculateLazinessScore(0, 0)).toBe(0)
      expect(calculateLazinessScore(60, 0)).toBe(1)
      expect(calculateLazinessScore(0, 10)).toBe(1)
      expect(calculateLazinessScore(120, 30)).toBe(5) // (120/60) + (30/10) = 2 + 3 = 5
    })

    it('should clamp laziness score to 0-10 range', () => {
      expect(calculateLazinessScore(600, 100)).toBe(10) // Would be 20, clamped to 10
      expect(calculateLazinessScore(-100, -50)).toBe(0) // Negative values clamped to 0
    })
  })

  describe('calculateFocusScore', () => {
    it('should calculate focus score from focused and distracted time', () => {
      // Formula: (focusedMinutes / (focusedMinutes + distractedMinutes)) * 10
      expect(calculateFocusScore(100, 0)).toBe(10) // Perfect focus
      expect(calculateFocusScore(50, 50)).toBe(5) // 50% focus
      expect(calculateFocusScore(75, 25)).toBe(7.5) // 75% focus
      expect(calculateFocusScore(0, 100)).toBe(0) // No focus
    })

    it('should return neutral score when no focus data', () => {
      expect(calculateFocusScore(0, 0)).toBe(5)
    })

    it('should clamp focus score to 0-10 range', () => {
      expect(calculateFocusScore(100, 0)).toBe(10)
      expect(calculateFocusScore(0, 100)).toBe(0)
    })
  })

  describe('calculateStressScore', () => {
    it('should calculate stress score from recent diary entries', () => {
      // Formula: (negativeSentiments / 3) * 10
      const noNegative = [{ sentiment: 0.5 }, { sentiment: 0.3 }, { sentiment: 0.1 }]
      expect(calculateStressScore(noNegative)).toBe(0)

      const oneNegative = [{ sentiment: -0.5 }, { sentiment: 0.3 }, { sentiment: 0.1 }]
      expect(calculateStressScore(oneNegative)).toBeCloseTo(3.33, 1)

      const twoNegative = [{ sentiment: -0.5 }, { sentiment: -0.4 }, { sentiment: 0.1 }]
      expect(calculateStressScore(twoNegative)).toBeCloseTo(6.67, 1)

      const allNegative = [{ sentiment: -0.5 }, { sentiment: -0.4 }, { sentiment: -0.6 }]
      expect(calculateStressScore(allNegative)).toBe(10)
    })

    it('should return neutral score when no diary entries', () => {
      expect(calculateStressScore([])).toBe(5)
    })

    it('should clamp stress score to 0-10 range', () => {
      const allNegative = [{ sentiment: -0.5 }, { sentiment: -0.4 }, { sentiment: -0.6 }]
      expect(calculateStressScore(allNegative)).toBe(10)
    })
  })

  describe('determineTimeOfDay', () => {
    it('should determine morning (5-11)', () => {
      expect(determineTimeOfDay(5)).toBe('morning')
      expect(determineTimeOfDay(8)).toBe('morning')
      expect(determineTimeOfDay(11)).toBe('morning')
    })

    it('should determine afternoon (12-16)', () => {
      expect(determineTimeOfDay(12)).toBe('afternoon')
      expect(determineTimeOfDay(14)).toBe('afternoon')
      expect(determineTimeOfDay(16)).toBe('afternoon')
    })

    it('should determine evening (17-20)', () => {
      expect(determineTimeOfDay(17)).toBe('evening')
      expect(determineTimeOfDay(19)).toBe('evening')
      expect(determineTimeOfDay(20)).toBe('evening')
    })

    it('should determine night (21-4)', () => {
      expect(determineTimeOfDay(21)).toBe('night')
      expect(determineTimeOfDay(23)).toBe('night')
      expect(determineTimeOfDay(0)).toBe('night')
      expect(determineTimeOfDay(3)).toBe('night')
      expect(determineTimeOfDay(4)).toBe('night')
    })
  })

  describe('calculateProductivityTrend', () => {
    it('should calculate 7-day moving average', () => {
      const scores = [50, 60, 70, 80, 90, 100, 50]
      expect(calculateProductivityTrend(scores)).toBe(71.42857142857143)
    })

    it('should handle fewer than 7 days', () => {
      const scores = [50, 60, 70]
      expect(calculateProductivityTrend(scores)).toBe(60)
    })

    it('should return neutral score when no data', () => {
      expect(calculateProductivityTrend([])).toBe(50)
    })
  })

  describe('calculateExamProximity', () => {
    it('should calculate days until exam', () => {
      const now = Date.now()
      const oneDayLater = now + (24 * 60 * 60 * 1000)
      const threeDaysLater = now + (3 * 24 * 60 * 60 * 1000)
      const sevenDaysLater = now + (7 * 24 * 60 * 60 * 1000)

      expect(calculateExamProximity(oneDayLater, now)).toBe(1)
      expect(calculateExamProximity(threeDaysLater, now)).toBe(3)
      expect(calculateExamProximity(sevenDaysLater, now)).toBe(7)
    })

    it('should return 0 for past exams', () => {
      const now = Date.now()
      const yesterday = now - (24 * 60 * 60 * 1000)

      expect(calculateExamProximity(yesterday, now)).toBe(0)
    })
  })
})

describe('APE Rule Application', () => {
  let baseInputs: APEInputs

  beforeEach(() => {
    baseInputs = {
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
  })

  describe('Mood-based rules', () => {
    it('should apply gentle tone for low mood (< 3)', () => {
      const inputs = { ...baseInputs, moodScore: 2 }
      const state = applyAPERules(inputs)

      expect(state.tone).toBe('gentle')
      expect(state.colorScheme).toBe('coolBlue')
      expect(state.nudgeIntensity).toBe(1)
      expect(state.notificationStyle).toBe('soft')
    })

    it('should apply motivational tone for moderate mood (3-6)', () => {
      const inputs = { ...baseInputs, moodScore: 5 }
      const state = applyAPERules(inputs)

      expect(state.tone).toBe('motivational')
      expect(state.colorScheme).toBe('softYellow')
      expect(state.nudgeIntensity).toBe(3)
    })

    it('should apply funny tone for high mood (> 7)', () => {
      const inputs = { ...baseInputs, moodScore: 8 }
      const state = applyAPERules(inputs)

      expect(state.tone).toBe('funny')
      expect(state.colorScheme).toBe('tealPurple')
      expect(state.nudgeIntensity).toBe(2)
    })
  })

  describe('Laziness-based adjustments', () => {
    it('should recommend micro tasks for high laziness (> 7)', () => {
      const inputs = { ...baseInputs, lazinessScore: 8 }
      const state = applyAPERules(inputs)

      expect(state.recommendedTaskSize).toBe('micro')
      expect(state.nudgeIntensity).toBeGreaterThan(3) // Increased from base
    })

    it('should recommend large tasks for low laziness (< 3)', () => {
      const inputs = { ...baseInputs, lazinessScore: 2 }
      const state = applyAPERules(inputs)

      expect(state.recommendedTaskSize).toBe('large')
    })

    it('should recommend normal tasks for moderate laziness', () => {
      const inputs = { ...baseInputs, lazinessScore: 5 }
      const state = applyAPERules(inputs)

      expect(state.recommendedTaskSize).toBe('normal')
    })
  })

  describe('Exam proximity rules', () => {
    it('should activate critical exam mode when exam <= 3 days', () => {
      const inputs = { ...baseInputs, examProximity: 2, moodScore: 8 }
      const state = applyAPERules(inputs)

      // Should override mood-based settings
      expect(state.tone).toBe('serious')
      expect(state.colorScheme).toBe('amberAlert')
      expect(state.uiDensity).toBe('minimal')
      expect(state.focusDifficulty).toBe('strict')
      expect(state.nudgeIntensity).toBe(5)
      expect(state.notificationStyle).toBe('aggressive')
    })

    it('should increase intensity when exam <= 7 days', () => {
      const inputs = { ...baseInputs, examProximity: 5, moodScore: 5 }
      const state = applyAPERules(inputs)

      expect(state.nudgeIntensity).toBeGreaterThan(3)
      expect(state.focusDifficulty).toBe('strict')
      // Should not override tone/color for 4-7 days
      expect(state.tone).toBe('motivational')
    })

    it('should not apply exam rules when exam > 7 days', () => {
      const inputs = { ...baseInputs, examProximity: 10, moodScore: 5 }
      const state = applyAPERules(inputs)

      expect(state.tone).toBe('motivational')
      expect(state.colorScheme).not.toBe('amberAlert')
      expect(state.uiDensity).toBe('default')
    })
  })

  describe('Time-based theme selection', () => {
    it('should apply night theme during night hours', () => {
      const inputs = { ...baseInputs, timeOfDay: 'night' as const }
      const state = applyAPERules(inputs)

      expect(state.colorScheme).toBe('nightTheme')
    })

    it('should apply morning theme during morning hours', () => {
      const inputs = { ...baseInputs, timeOfDay: 'morning' as const }
      const state = applyAPERules(inputs)

      expect(state.colorScheme).toBe('morningTheme')
    })

    it('should not override exam proximity theme', () => {
      const inputs = { ...baseInputs, timeOfDay: 'night' as const, examProximity: 2 }
      const state = applyAPERules(inputs)

      // Exam proximity should override time-based theme
      expect(state.colorScheme).toBe('amberAlert')
    })
  })

  describe('User preference override', () => {
    it('should respect user tone preference when exam > 3 days', () => {
      const inputs = { ...baseInputs, moodScore: 5, examProximity: 10 }
      const userPreferences = { tone: 'savage' as const }
      const state = applyAPERules(inputs, userPreferences)

      expect(state.tone).toBe('savage')
    })

    it('should not override tone during critical exam mode', () => {
      const inputs = { ...baseInputs, examProximity: 2 }
      const userPreferences = { tone: 'funny' as const }
      const state = applyAPERules(inputs, userPreferences)

      // Exam proximity should override user preference
      expect(state.tone).toBe('serious')
    })
  })

  describe('Combined rules', () => {
    it('should handle low mood + high laziness', () => {
      const inputs = { ...baseInputs, moodScore: 2, lazinessScore: 8 }
      const state = applyAPERules(inputs)

      expect(state.tone).toBe('gentle')
      expect(state.colorScheme).toBe('coolBlue')
      expect(state.recommendedTaskSize).toBe('micro')
      expect(state.nudgeIntensity).toBe(2) // 1 (from mood) + 1 (from laziness)
    })

    it('should handle high mood + low laziness + night time', () => {
      const inputs = { 
        ...baseInputs, 
        moodScore: 9, 
        lazinessScore: 2, 
        timeOfDay: 'night' as const 
      }
      const state = applyAPERules(inputs)

      expect(state.tone).toBe('funny')
      expect(state.colorScheme).toBe('nightTheme')
      expect(state.recommendedTaskSize).toBe('large')
      expect(state.nudgeIntensity).toBe(2)
    })

    it('should prioritize exam proximity over all other rules', () => {
      const inputs = { 
        ...baseInputs, 
        moodScore: 9, 
        lazinessScore: 2, 
        timeOfDay: 'night' as const,
        examProximity: 1
      }
      const state = applyAPERules(inputs)

      // Exam proximity should override everything
      expect(state.tone).toBe('serious')
      expect(state.colorScheme).toBe('amberAlert')
      expect(state.uiDensity).toBe('minimal')
      expect(state.focusDifficulty).toBe('strict')
      expect(state.nudgeIntensity).toBe(5)
    })
  })

  describe('Edge cases', () => {
    it('should handle boundary mood scores', () => {
      expect(applyAPERules({ ...baseInputs, moodScore: 3 }).tone).toBe('motivational')
      expect(applyAPERules({ ...baseInputs, moodScore: 6 }).tone).toBe('motivational')
      expect(applyAPERules({ ...baseInputs, moodScore: 7 }).tone).toBe('motivational')
      expect(applyAPERules({ ...baseInputs, moodScore: 7.1 }).tone).toBe('funny')
    })

    it('should handle boundary laziness scores', () => {
      expect(applyAPERules({ ...baseInputs, lazinessScore: 2.9 }).recommendedTaskSize).toBe('large')
      expect(applyAPERules({ ...baseInputs, lazinessScore: 3 }).recommendedTaskSize).toBe('normal')
      expect(applyAPERules({ ...baseInputs, lazinessScore: 7 }).recommendedTaskSize).toBe('normal')
      expect(applyAPERules({ ...baseInputs, lazinessScore: 7.1 }).recommendedTaskSize).toBe('micro')
    })

    it('should handle boundary exam proximity', () => {
      expect(applyAPERules({ ...baseInputs, examProximity: 3 }).tone).toBe('serious')
      expect(applyAPERules({ ...baseInputs, examProximity: 4 }).tone).toBe('motivational')
      expect(applyAPERules({ ...baseInputs, examProximity: 7 }).focusDifficulty).toBe('strict')
      expect(applyAPERules({ ...baseInputs, examProximity: 8 }).focusDifficulty).toBe('easy')
    })

    it('should cap nudge intensity at 5', () => {
      const inputs = { 
        ...baseInputs, 
        moodScore: 5, // nudgeIntensity = 3
        lazinessScore: 9, // +1
        examProximity: 5 // +1
      }
      const state = applyAPERules(inputs)

      expect(state.nudgeIntensity).toBe(5) // Should be capped at 5
    })
  })
})
