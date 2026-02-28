/**
 * Stores Index
 * 
 * Central export point for all Zustand stores
 */

export { useUserStore, initializeAuthListener } from './useUserStore'
export type { UserProfile, UserPreferences } from './useUserStore'

export { 
  useAPEStore, 
  initializeAPE, 
  cleanupAPE,
  calculateLazinessScore,
  calculateFocusScore,
  calculateStressScore,
  determineTimeOfDay,
  calculateProductivityTrend,
  calculateExamProximity,
  applyAPERules
} from './useAPEStore'
export type { APEState, APEInputs } from './useAPEStore'

export {
  useTaskStore,
  initializeTaskStore,
  cleanupTaskStore,
  breakdownTaskAlgorithm,
  calculatePriorityScore,
  generateDailyPlanAlgorithm,
  autoRescheduleAlgorithm
} from './useTaskStore'
export type { Task } from './useTaskStore'

export {
  useFocusStore,
  initializeFocusStore,
  cleanupFocusStore,
  calculateFocusAccuracy,
  calculateStreakFromSessions
} from './useFocusStore'
export type { FocusSession, DistractionEvent } from './useFocusStore'

export {
  useCANEStore,
  initializeCANE,
  cleanupCANE,
  generateRoast,
  generateGuiltTrip,
  generateReminder,
  generateMicroTaskSuggestion,
  canNudge
} from './useCANEStore'
export type { AppUsageEvent, NudgeEvent } from './useCANEStore'

export {
  useExamStore
} from './useExamStore'
export type { Exam, RevisionBlock, MockTest } from './useExamStore'

export {
  useDiaryStore,
  initializeDiaryStore,
  cleanupDiaryStore,
  analyzeSentiment
} from './useDiaryStore'
export type { DiaryEntry, WeeklySummary } from './useDiaryStore'

export {
  useAnalyticsStore,
  initializeAnalyticsStore,
  cleanupAnalyticsStore,
  calculateProductivityScoreFromData,
  shouldTriggerRoast
} from './useAnalyticsStore'
export type { DailyAnalytics, WeeklyAnalytics } from './useAnalyticsStore'

export {
  useAttendanceStore,
  initializeAttendanceStore,
  cleanupAttendanceStore,
  calculateAttendanceAlgorithm
} from './useAttendanceStore'
export type { Subject, AttendanceCalculation } from './useAttendanceStore'

export {
  useNotesStore,
  initializeNotesStore,
  cleanupNotesStore,
  getFilteredNotes
} from './useNotesStore'
export type { Note } from './useNotesStore'

export {
  useLazyModeStore,
  initializeLazyModeStore,
  cleanupLazyModeStore,
  shouldActivateLazyMode
} from './useLazyModeStore'
export type { MicroTask, LazyModeSession } from './useLazyModeStore'
