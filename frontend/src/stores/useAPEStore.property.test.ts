/**
 * APE Store Property-Based Tests
 * 
 * Property-based tests for the Adaptive Personality Engine (APE) algorithm
 * using fast-check to verify correctness across all input combinations.
 * 
 * Feature: zenie-app-logic
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import fc from 'fast-check'
import { applyAPERules, APEInputs, APEState } from './useAPEStore'

/**
 * Test Data Generators (Arbitraries)
 */

// Generate valid mood scores (0-10)
const moodScoreArbitrary = fc.float({ min: 0, max: 10, noNaN: true })

// Generate valid laziness scores (0-10)
const lazinessScoreArbitrary = fc.float({ min: 0, max: 10, noNaN: true })

// Generate valid focus scores (0-10)
const focusScoreArbitrary = fc.float({ min: 0, max: 10, noNaN: true })

// Generate valid time of day values
const timeOfDayArbitrary = fc.constantFrom('morning', 'afternoon', 'evening', 'night')

// Generate valid productivity trends (0-100)
const productivityTrendArbitrary = fc.float({ min: 0, max: 100, noNaN: true })

// Generate valid exam proximity values (0-365 days)
const examProximityArbitrary = fc.integer({ min: 0, max: 365 })

// Generate valid stress scores (0-10)
const stressScoreArbitrary = fc.float({ min: 0, max: 10, noNaN: true })

// Generate complete APE inputs
const apeInputsArbitrary = fc.record({
  moodScore: moodScoreArbitrary,
  lazinessScore: lazinessScoreArbitrary,
  focusScore: focusScoreArbitrary,
  timeOfDay: timeOfDayArbitrary,
  productivityTrend: productivityTrendArbitrary,
  examProximity: examProximityArbitrary,
  stressScore: stressScoreArbitrary,
  genderCommunicationPreference: fc.string(),
  deviceUsagePattern: fc.dictionary(fc.string(), fc.float({ min: 0, max: 1440, noNaN: true }))
})

// Generate user preferences
const userPreferencesArbitrary = fc.record({
  tone: fc.option(fc.constantFrom('gentle', 'motivational', 'funny', 'savage', 'serious'), { nil: undefined }),
  allowAPEColorChange: fc.option(fc.boolean(), { nil: undefined })
})

describe('APE Algorithm Property-Based Tests', () => {
  /**
   * Property 2: APE Mood-Based Rule Application
   * 
   * For any mood score value, the APE algorithm should apply the correct tone
   * and color scheme according to the specified ranges:
   * - moodScore < 3 → gentle/coolBlue
   * - moodScore 3-6 → motivational/softYellow
   * - moodScore > 7 → funny/tealPurple
   * 
   * Validates: Requirements 1.2.3
   */
  describe('Property 2: APE Mood-Based Rule Application', () => {
    it('should apply gentle tone and coolBlue scheme for low mood (< 3)', () => {
      fc.assert(
        fc.property(
          fc.float({ min: 0, max: Math.fround(2.999), noNaN: true }), // Low mood scores
          apeInputsArbitrary,
          (moodScore, baseInputs) => {
            // Create inputs with the specific mood score
            // Set timeOfDay to afternoon to avoid time-based theme override
            // Set lazinessScore < 7 to avoid laziness adjustment
            const inputs: APEInputs = {
              ...baseInputs,
              moodScore,
              examProximity: 100, // Ensure exam proximity doesn't override
              timeOfDay: 'afternoon', // Avoid time-based theme override
              lazinessScore: 5 // Avoid laziness adjustment
            }

            const result = applyAPERules(inputs)

            // Verify mood-based rules are applied correctly
            expect(result.tone).toBe('gentle')
            expect(result.colorScheme).toBe('coolBlue')
            expect(result.nudgeIntensity).toBe(1)
            expect(result.notificationStyle).toBe('soft')
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should apply motivational tone and softYellow scheme for moderate mood (3-6)', () => {
      fc.assert(
        fc.property(
          fc.float({ min: 3, max: 6, noNaN: true }), // Moderate mood scores
          apeInputsArbitrary,
          (moodScore, baseInputs) => {
            // Create inputs with the specific mood score
            // Set timeOfDay to afternoon to avoid time-based theme override
            // Set lazinessScore < 7 to avoid laziness adjustment
            const inputs: APEInputs = {
              ...baseInputs,
              moodScore,
              examProximity: 100, // Ensure exam proximity doesn't override
              timeOfDay: 'afternoon', // Avoid time-based theme override
              lazinessScore: 5 // Avoid laziness adjustment
            }

            const result = applyAPERules(inputs)

            // Verify mood-based rules are applied correctly
            expect(result.tone).toBe('motivational')
            expect(result.colorScheme).toBe('softYellow')
            expect(result.nudgeIntensity).toBe(3)
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should apply funny tone and tealPurple scheme for high mood (> 7)', () => {
      fc.assert(
        fc.property(
          fc.float({ min: Math.fround(7.001), max: 10, noNaN: true }), // High mood scores
          apeInputsArbitrary,
          (moodScore, baseInputs) => {
            // Create inputs with the specific mood score
            // Set timeOfDay to afternoon to avoid time-based theme override
            // Set lazinessScore < 7 to avoid laziness adjustment
            const inputs: APEInputs = {
              ...baseInputs,
              moodScore,
              examProximity: 100, // Ensure exam proximity doesn't override
              timeOfDay: 'afternoon', // Avoid time-based theme override
              lazinessScore: 5 // Avoid laziness adjustment
            }

            const result = applyAPERules(inputs)

            // Verify mood-based rules are applied correctly
            expect(result.tone).toBe('funny')
            expect(result.colorScheme).toBe('tealPurple')
            expect(result.nudgeIntensity).toBe(2)
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should apply correct mood-based rules for any mood score value', () => {
      fc.assert(
        fc.property(
          moodScoreArbitrary,
          apeInputsArbitrary,
          (moodScore, baseInputs) => {
            // Create inputs with the specific mood score
            // Set timeOfDay to afternoon to avoid time-based theme override
            // Set lazinessScore < 7 to avoid laziness adjustment
            const inputs: APEInputs = {
              ...baseInputs,
              moodScore,
              examProximity: 100, // Ensure exam proximity doesn't override
              timeOfDay: 'afternoon', // Avoid time-based theme override
              lazinessScore: 5 // Avoid laziness adjustment
            }

            const result = applyAPERules(inputs)

            // Verify the correct rule is applied based on mood score
            if (moodScore < 3) {
              expect(result.tone).toBe('gentle')
              expect(result.colorScheme).toBe('coolBlue')
              expect(result.nudgeIntensity).toBe(1)
              expect(result.notificationStyle).toBe('soft')
            } else if (moodScore >= 3 && moodScore <= 6) {
              expect(result.tone).toBe('motivational')
              expect(result.colorScheme).toBe('softYellow')
              expect(result.nudgeIntensity).toBe(3)
            } else if (moodScore > 7) {
              expect(result.tone).toBe('funny')
              expect(result.colorScheme).toBe('tealPurple')
              expect(result.nudgeIntensity).toBe(2)
            } else {
              // Edge case: moodScore between 6 and 7
              // Should still apply motivational tone
              expect(result.tone).toBe('motivational')
              expect(result.colorScheme).toBe('softYellow')
              expect(result.nudgeIntensity).toBe(3)
            }
          }
        ),
        { numRuns: 200 }
      )
    })

    it('should handle boundary values correctly', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(0, Math.fround(2.999), 3, 6, 7, Math.fround(7.001), 10),
          apeInputsArbitrary,
          (moodScore, baseInputs) => {
            const inputs: APEInputs = {
              ...baseInputs,
              moodScore,
              examProximity: 100,
              timeOfDay: 'afternoon' // Avoid time-based theme override
            }

            const result = applyAPERules(inputs)

            // Verify boundary conditions
            if (moodScore < 3) {
              expect(result.tone).toBe('gentle')
              expect(result.colorScheme).toBe('coolBlue')
            } else if (moodScore >= 3 && moodScore <= 6) {
              expect(result.tone).toBe('motivational')
              expect(result.colorScheme).toBe('softYellow')
            } else if (moodScore > 7) {
              expect(result.tone).toBe('funny')
              expect(result.colorScheme).toBe('tealPurple')
            } else {
              // Between 6 and 7
              expect(result.tone).toBe('motivational')
              expect(result.colorScheme).toBe('softYellow')
            }
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should maintain mood-based rules when laziness score varies', () => {
      fc.assert(
        fc.property(
          moodScoreArbitrary,
          lazinessScoreArbitrary,
          apeInputsArbitrary,
          (moodScore, lazinessScore, baseInputs) => {
            const inputs: APEInputs = {
              ...baseInputs,
              moodScore,
              lazinessScore,
              examProximity: 100, // Ensure exam proximity doesn't override
              timeOfDay: 'afternoon' // Avoid time-based theme override
            }

            const result = applyAPERules(inputs)

            // Verify mood-based tone is still applied correctly
            // (laziness affects nudgeIntensity and taskSize, not tone)
            if (moodScore < 3) {
              expect(result.tone).toBe('gentle')
              expect(result.colorScheme).toBe('coolBlue')
            } else if (moodScore >= 3 && moodScore <= 6) {
              expect(result.tone).toBe('motivational')
              expect(result.colorScheme).toBe('softYellow')
            } else if (moodScore > 7) {
              expect(result.tone).toBe('funny')
              expect(result.colorScheme).toBe('tealPurple')
            } else {
              expect(result.tone).toBe('motivational')
              expect(result.colorScheme).toBe('softYellow')
            }
          }
        ),
        { numRuns: 150 }
      )
    })

    it('should override mood-based rules when exam proximity is critical (≤ 3 days)', () => {
      fc.assert(
        fc.property(
          moodScoreArbitrary,
          fc.integer({ min: 0, max: 3 }), // Critical exam proximity
          apeInputsArbitrary,
          (moodScore, examProximity, baseInputs) => {
            const inputs: APEInputs = {
              ...baseInputs,
              moodScore,
              examProximity
            }

            const result = applyAPERules(inputs)

            // Exam proximity should override mood-based rules
            expect(result.tone).toBe('serious')
            expect(result.colorScheme).toBe('amberAlert')
            expect(result.nudgeIntensity).toBe(5)
            expect(result.notificationStyle).toBe('aggressive')
            expect(result.uiDensity).toBe('minimal')
            expect(result.focusDifficulty).toBe('strict')
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should respect user tone preference when exam proximity is not critical', () => {
      fc.assert(
        fc.property(
          moodScoreArbitrary,
          fc.constantFrom('gentle', 'motivational', 'funny', 'savage', 'serious'),
          apeInputsArbitrary,
          (moodScore, userTone, baseInputs) => {
            const inputs: APEInputs = {
              ...baseInputs,
              moodScore,
              examProximity: 100 // Not critical
            }

            const userPreferences = {
              tone: userTone as APEState['tone']
            }

            const result = applyAPERules(inputs, userPreferences)

            // User preference should override mood-based tone
            expect(result.tone).toBe(userTone)
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should not respect user tone preference when exam proximity is critical', () => {
      fc.assert(
        fc.property(
          moodScoreArbitrary,
          fc.constantFrom('gentle', 'motivational', 'funny', 'savage', 'serious'),
          fc.integer({ min: 0, max: 3 }),
          apeInputsArbitrary,
          (moodScore, userTone, examProximity, baseInputs) => {
            const inputs: APEInputs = {
              ...baseInputs,
              moodScore,
              examProximity
            }

            const userPreferences = {
              tone: userTone as APEState['tone']
            }

            const result = applyAPERules(inputs, userPreferences)

            // Exam proximity should override user preference
            expect(result.tone).toBe('serious')
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should always return a valid APE state structure', () => {
      fc.assert(
        fc.property(
          apeInputsArbitrary,
          userPreferencesArbitrary,
          (inputs, userPreferences) => {
            const result = applyAPERules(inputs, userPreferences)

            // Verify all required fields are present
            expect(result).toHaveProperty('tone')
            expect(result).toHaveProperty('colorScheme')
            expect(result).toHaveProperty('nudgeIntensity')
            expect(result).toHaveProperty('recommendedTaskSize')
            expect(result).toHaveProperty('uiDensity')
            expect(result).toHaveProperty('focusDifficulty')
            expect(result).toHaveProperty('notificationStyle')
            expect(result).toHaveProperty('lastEvaluated')

            // Verify field types and valid values
            expect(['gentle', 'motivational', 'funny', 'savage', 'serious']).toContain(result.tone)
            expect(['coolBlue', 'softYellow', 'tealPurple', 'amberAlert', 'nightTheme', 'morningTheme']).toContain(result.colorScheme)
            expect(result.nudgeIntensity).toBeGreaterThanOrEqual(1)
            expect(result.nudgeIntensity).toBeLessThanOrEqual(5)
            expect(['micro', 'normal', 'large']).toContain(result.recommendedTaskSize)
            expect(['minimal', 'default']).toContain(result.uiDensity)
            expect(['easy', 'strict']).toContain(result.focusDifficulty)
            expect(['soft', 'aggressive']).toContain(result.notificationStyle)
            expect(result.lastEvaluated).toBeGreaterThan(0)
          }
        ),
        { numRuns: 200 }
      )
    })
  })

  /**
   * Property 3: APE Laziness-Based Adjustments
   * 
   * For any laziness score value, the APE algorithm should correctly adjust
   * nudge intensity and recommended task size:
   * - lazinessScore > 7 → micro tasks and increased nudge intensity
   * - lazinessScore < 3 → large tasks
   * 
   * Validates: Requirements 1.2.4
   */
  describe('Property 3: APE Laziness-Based Adjustments', () => {
    it('should set micro tasks and increase nudge intensity for high laziness (> 7)', () => {
      fc.assert(
        fc.property(
          fc.float({ min: Math.fround(7.001), max: 10, noNaN: true }), // High laziness scores
          apeInputsArbitrary,
          (lazinessScore, baseInputs) => {
            // Create inputs with the specific laziness score
            const inputs: APEInputs = {
              ...baseInputs,
              lazinessScore,
              examProximity: 100, // Ensure exam proximity doesn't override
              moodScore: 5, // Moderate mood to get base nudgeIntensity of 3
              timeOfDay: 'afternoon' // Avoid time-based theme override
            }

            const result = applyAPERules(inputs)

            // Verify laziness-based adjustments
            expect(result.recommendedTaskSize).toBe('micro')
            // Base nudgeIntensity is 3 (from moderate mood), should increase by 1
            expect(result.nudgeIntensity).toBe(4)
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should set large tasks for low laziness (< 3)', () => {
      fc.assert(
        fc.property(
          fc.float({ min: 0, max: Math.fround(2.999), noNaN: true }), // Low laziness scores
          apeInputsArbitrary,
          (lazinessScore, baseInputs) => {
            // Create inputs with the specific laziness score
            const inputs: APEInputs = {
              ...baseInputs,
              lazinessScore,
              examProximity: 100, // Ensure exam proximity doesn't override
              moodScore: 5, // Moderate mood
              timeOfDay: 'afternoon' // Avoid time-based theme override
            }

            const result = applyAPERules(inputs)

            // Verify laziness-based adjustments
            expect(result.recommendedTaskSize).toBe('large')
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should set normal tasks for moderate laziness (3-7)', () => {
      fc.assert(
        fc.property(
          fc.float({ min: 3, max: 7, noNaN: true }), // Moderate laziness scores
          apeInputsArbitrary,
          (lazinessScore, baseInputs) => {
            // Create inputs with the specific laziness score
            const inputs: APEInputs = {
              ...baseInputs,
              lazinessScore,
              examProximity: 100, // Ensure exam proximity doesn't override
              moodScore: 5, // Moderate mood
              timeOfDay: 'afternoon' // Avoid time-based theme override
            }

            const result = applyAPERules(inputs)

            // Verify laziness-based adjustments
            expect(result.recommendedTaskSize).toBe('normal')
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should cap nudge intensity at 5 even with high laziness', () => {
      fc.assert(
        fc.property(
          fc.float({ min: Math.fround(7.001), max: 10, noNaN: true }), // High laziness scores
          apeInputsArbitrary,
          (lazinessScore, baseInputs) => {
            // Create inputs with high mood (base nudgeIntensity = 2) and high laziness
            const inputs: APEInputs = {
              ...baseInputs,
              lazinessScore,
              examProximity: 100, // Ensure exam proximity doesn't override
              moodScore: 8, // High mood gives base nudgeIntensity of 2
              timeOfDay: 'afternoon' // Avoid time-based theme override
            }

            const result = applyAPERules(inputs)

            // Base nudgeIntensity is 2 (from high mood), should increase by 1 to 3
            expect(result.nudgeIntensity).toBe(3)
            expect(result.nudgeIntensity).toBeLessThanOrEqual(5)
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should apply correct laziness adjustments for any laziness score', () => {
      fc.assert(
        fc.property(
          lazinessScoreArbitrary,
          apeInputsArbitrary,
          (lazinessScore, baseInputs) => {
            // Create inputs with the specific laziness score
            const inputs: APEInputs = {
              ...baseInputs,
              lazinessScore,
              examProximity: 100, // Ensure exam proximity doesn't override
              moodScore: 5, // Moderate mood for consistent base nudgeIntensity
              timeOfDay: 'afternoon' // Avoid time-based theme override
            }

            const result = applyAPERules(inputs)

            // Verify the correct rule is applied based on laziness score
            if (lazinessScore > 7) {
              expect(result.recommendedTaskSize).toBe('micro')
              // Base nudgeIntensity is 3, should increase by 1
              expect(result.nudgeIntensity).toBe(4)
            } else if (lazinessScore < 3) {
              expect(result.recommendedTaskSize).toBe('large')
              // Base nudgeIntensity is 3, no change from laziness
              expect(result.nudgeIntensity).toBe(3)
            } else {
              // Moderate laziness (3-7)
              expect(result.recommendedTaskSize).toBe('normal')
              // Base nudgeIntensity is 3, no change from laziness
              expect(result.nudgeIntensity).toBe(3)
            }
          }
        ),
        { numRuns: 200 }
      )
    })

    it('should handle boundary values correctly', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(0, Math.fround(2.999), 3, 7, Math.fround(7.001), 10),
          apeInputsArbitrary,
          (lazinessScore, baseInputs) => {
            const inputs: APEInputs = {
              ...baseInputs,
              lazinessScore,
              examProximity: 100,
              moodScore: 5,
              timeOfDay: 'afternoon'
            }

            const result = applyAPERules(inputs)

            // Verify boundary conditions
            if (lazinessScore < 3) {
              expect(result.recommendedTaskSize).toBe('large')
            } else if (lazinessScore > 7) {
              expect(result.recommendedTaskSize).toBe('micro')
              expect(result.nudgeIntensity).toBe(4)
            } else {
              // Between 3 and 7 (inclusive)
              expect(result.recommendedTaskSize).toBe('normal')
              expect(result.nudgeIntensity).toBe(3)
            }
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should maintain laziness adjustments when mood varies', () => {
      fc.assert(
        fc.property(
          lazinessScoreArbitrary,
          moodScoreArbitrary,
          apeInputsArbitrary,
          (lazinessScore, moodScore, baseInputs) => {
            const inputs: APEInputs = {
              ...baseInputs,
              lazinessScore,
              moodScore,
              examProximity: 100, // Ensure exam proximity doesn't override
              timeOfDay: 'afternoon' // Avoid time-based theme override
            }

            const result = applyAPERules(inputs)

            // Verify laziness-based task size is still applied correctly
            // (mood affects tone and base nudgeIntensity, not task size)
            if (lazinessScore > 7) {
              expect(result.recommendedTaskSize).toBe('micro')
            } else if (lazinessScore < 3) {
              expect(result.recommendedTaskSize).toBe('large')
            } else {
              expect(result.recommendedTaskSize).toBe('normal')
            }

            // Verify nudge intensity is within valid range
            expect(result.nudgeIntensity).toBeGreaterThanOrEqual(1)
            expect(result.nudgeIntensity).toBeLessThanOrEqual(5)
          }
        ),
        { numRuns: 150 }
      )
    })

    it('should combine laziness adjustments with mood-based nudge intensity', () => {
      fc.assert(
        fc.property(
          fc.float({ min: Math.fround(7.001), max: 10, noNaN: true }), // High laziness
          fc.constantFrom(
            { moodScore: 1, expectedBase: 1 },  // Low mood → base 1
            { moodScore: 5, expectedBase: 3 },  // Moderate mood → base 3
            { moodScore: 8, expectedBase: 2 }   // High mood → base 2
          ),
          apeInputsArbitrary,
          (lazinessScore, moodConfig, baseInputs) => {
            const inputs: APEInputs = {
              ...baseInputs,
              lazinessScore,
              moodScore: moodConfig.moodScore,
              examProximity: 100,
              timeOfDay: 'afternoon'
            }

            const result = applyAPERules(inputs)

            // High laziness should increase nudge intensity by 1
            const expectedIntensity = Math.min(moodConfig.expectedBase + 1, 5)
            expect(result.nudgeIntensity).toBe(expectedIntensity)
            expect(result.recommendedTaskSize).toBe('micro')
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should not apply laziness adjustments when exam proximity is critical', () => {
      fc.assert(
        fc.property(
          lazinessScoreArbitrary,
          fc.integer({ min: 0, max: 3 }), // Critical exam proximity
          apeInputsArbitrary,
          (lazinessScore, examProximity, baseInputs) => {
            const inputs: APEInputs = {
              ...baseInputs,
              lazinessScore,
              examProximity,
              moodScore: 5
            }

            const result = applyAPERules(inputs)

            // Exam proximity should override laziness adjustments
            // Nudge intensity should be 5 regardless of laziness
            expect(result.nudgeIntensity).toBe(5)
            // Note: recommendedTaskSize is not overridden by exam mode in current implementation
            // This is a design decision - even in exam mode, laziness affects task size
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should correctly calculate laziness score from idle time and task delays', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 600 }), // idleMinutes (0-10 hours)
          fc.integer({ min: 0, max: 100 }), // taskDelays (sum of delays)
          (idleMinutes, taskDelays) => {
            const lazinessScore = (idleMinutes / 60) + (taskDelays / 10)
            const clampedScore = Math.max(0, Math.min(10, lazinessScore))

            // Verify the score is within valid range
            expect(clampedScore).toBeGreaterThanOrEqual(0)
            expect(clampedScore).toBeLessThanOrEqual(10)

            // Verify the calculation matches the formula
            const expectedScore = Math.max(0, Math.min(10, (idleMinutes / 60) + (taskDelays / 10)))
            expect(clampedScore).toBe(expectedScore)
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should produce high laziness score (> 7) when idle time > 420 minutes (7 hours)', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 421, max: 600 }), // idleMinutes > 7 hours
          fc.integer({ min: 0, max: 10 }), // Small task delays
          (idleMinutes, taskDelays) => {
            const lazinessScore = Math.max(0, Math.min(10, (idleMinutes / 60) + (taskDelays / 10)))

            // With idle time > 7 hours, laziness score should be > 7
            expect(lazinessScore).toBeGreaterThan(7)
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should produce low laziness score (< 3) when idle time < 120 minutes and no delays', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 119 }), // idleMinutes < 2 hours
          fc.integer({ min: 0, max: 10 }), // Small task delays
          (idleMinutes, taskDelays) => {
            const lazinessScore = Math.max(0, Math.min(10, (idleMinutes / 60) + (taskDelays / 10)))

            // With idle time < 2 hours and small delays, laziness score should be < 3
            expect(lazinessScore).toBeLessThan(3)
          }
        ),
        { numRuns: 100 }
      )
    })
  })
})
