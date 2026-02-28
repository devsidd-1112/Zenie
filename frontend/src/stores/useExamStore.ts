import { create } from 'zustand'
import { Timestamp } from 'firebase/firestore'
import { cacheRead, cacheWrite, cacheDelete, cacheQuery } from '../lib/cache/operations'

// ============================================================================
// INTERFACES
// ============================================================================

export interface Exam {
  id: string
  userId: string
  name: string
  date: Timestamp
  syllabusUnits: string[]
  revisionSchedule: RevisionBlock[]
  pyqs: string[]
  mockTests: MockTest[]
}

export interface RevisionBlock {
  date: Timestamp
  units: string[]
  completed: boolean
}

export interface MockTest {
  id: string
  name: string
  score?: number
  completedAt?: Timestamp
}

interface ExamStore {
  // State
  exams: Exam[]
  isLoading: boolean
  error: string | null
  
  // Actions
  loadExams: () => Promise<void>
  createExam: (exam: Omit<Exam, 'id' | 'userId' | 'revisionSchedule'>) => Promise<void>
  updateExam: (id: string, updates: Partial<Exam>) => Promise<void>
  deleteExam: (id: string) => Promise<void>
  generateRevisionSchedule: (examId: string) => Promise<void>
  markRevisionComplete: (examId: string, blockIndex: number) => Promise<void>
  getExamProximity: (examId: string) => number
  getNearestExam: () => Exam | null

  // Exam Mode state
  isExamModeActive: boolean
  examModeExamId: string | null

  // Exam Mode actions
  checkAndActivateExamMode: () => Promise<void>
  deactivateExamMode: () => Promise<void>
  isInExamMode: () => boolean
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Calculate exam proximity in days
 * Formula: floor((examDate - currentDate) / (24 * 60 * 60 * 1000))
 */
function calculateExamProximity(examDate: Timestamp): number {
  const now = Date.now()
  const examTime = examDate.toMillis()
  const diffMs = examTime - now
  const diffDays = Math.floor(diffMs / (24 * 60 * 60 * 1000))
  return Math.max(0, diffDays) // Return 0 if exam has passed
}

/**
 * Generate revision schedule for an exam
 * Distributes syllabus units evenly across remaining days
 * Formula: unitsPerDay = ceil(syllabusUnits.length / daysLeft)
 */
function generateRevisionScheduleForExam(exam: Exam): RevisionBlock[] {
  const daysLeft = calculateExamProximity(exam.date)
  
  if (daysLeft <= 0) {
    return [] // Exam has passed
  }
  
  const syllabusUnits = exam.syllabusUnits
  const unitsPerDay = Math.ceil(syllabusUnits.length / daysLeft)
  
  const schedule: RevisionBlock[] = []
  let unitIndex = 0
  
  for (let day = 0; day < daysLeft; day++) {
    const revisionDate = Timestamp.fromMillis(Date.now() + (day * 24 * 60 * 60 * 1000))
    const unitsForDay: string[] = []
    
    for (let i = 0; i < unitsPerDay && unitIndex < syllabusUnits.length; i++) {
      unitsForDay.push(syllabusUnits[unitIndex])
      unitIndex++
    }
    
    schedule.push({
      date: revisionDate,
      units: unitsForDay,
      completed: false
    })
  }
  
  return schedule
}

/**
 * Generate unique ID for exam
 */
function generateExamId(): string {
  return `exam_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

// ============================================================================
// ZUSTAND STORE
// ============================================================================

export const useExamStore = create<ExamStore>((set, get) => ({
  // Initial state
  exams: [],
  isLoading: false,
  error: null,
  isExamModeActive: false,
  examModeExamId: null,
  
  // Load exams from cache
  loadExams: async () => {
    set({ isLoading: true, error: null })
    
    try {
      // TODO: Get userId from auth context
      const userId = 'current-user-id' // Placeholder
      
      const cachedExams = await cacheQuery<Exam>('exams', 'userId', userId)
      set({ exams: cachedExams, isLoading: false })
    } catch (error) {
      console.error('Failed to load exams:', error)
      set({ error: 'Failed to load exams', isLoading: false })
    }
  },
  
  // Create new exam
  createExam: async (examData) => {
    set({ isLoading: true, error: null })
    
    try {
      // TODO: Get userId from auth context
      const userId = 'current-user-id' // Placeholder
      
      const examId = generateExamId()
      
      const newExam: Exam = {
        ...examData,
        id: examId,
        userId,
        revisionSchedule: [], // Will be generated separately
        pyqs: examData.pyqs || [],
        mockTests: examData.mockTests || []
      }
      
      // Generate revision schedule
      newExam.revisionSchedule = generateRevisionScheduleForExam(newExam)
      
      // Save to cache
      await cacheWrite('exams', examId, newExam)
      
      // Update state
      set(state => ({
        exams: [...state.exams, newExam],
        isLoading: false
      }))
    } catch (error) {
      console.error('Failed to create exam:', error)
      set({ error: 'Failed to create exam', isLoading: false })
    }
  },
  
  // Update exam
  updateExam: async (id, updates) => {
    set({ isLoading: true, error: null })
    
    try {
      const { exams } = get()
      const examIndex = exams.findIndex(e => e.id === id)
      
      if (examIndex === -1) {
        throw new Error('Exam not found')
      }
      
      const updatedExam = {
        ...exams[examIndex],
        ...updates
      }
      
      // If date or syllabus changed, regenerate revision schedule
      if (updates.date || updates.syllabusUnits) {
        updatedExam.revisionSchedule = generateRevisionScheduleForExam(updatedExam)
      }
      
      // Save to cache
      await cacheWrite('exams', id, updatedExam)
      
      // Update state
      const newExams = [...exams]
      newExams[examIndex] = updatedExam
      set({ exams: newExams, isLoading: false })
    } catch (error) {
      console.error('Failed to update exam:', error)
      set({ error: 'Failed to update exam', isLoading: false })
    }
  },
  
  // Delete exam
  deleteExam: async (id) => {
    set({ isLoading: true, error: null })
    
    try {
      // Delete from cache
      await cacheDelete('exams', id)
      
      // Update state
      set(state => ({
        exams: state.exams.filter(e => e.id !== id),
        isLoading: false
      }))
    } catch (error) {
      console.error('Failed to delete exam:', error)
      set({ error: 'Failed to delete exam', isLoading: false })
    }
  },
  
  // Generate revision schedule for an exam
  generateRevisionSchedule: async (examId) => {
    set({ isLoading: true, error: null })
    
    try {
      const { exams } = get()
      const exam = exams.find(e => e.id === examId)
      
      if (!exam) {
        throw new Error('Exam not found')
      }
      
      const newSchedule = generateRevisionScheduleForExam(exam)
      
      await get().updateExam(examId, { revisionSchedule: newSchedule })
    } catch (error) {
      console.error('Failed to generate revision schedule:', error)
      set({ error: 'Failed to generate revision schedule', isLoading: false })
    }
  },
  
  // Mark revision block as complete
  markRevisionComplete: async (examId, blockIndex) => {
    set({ isLoading: true, error: null })
    
    try {
      const { exams } = get()
      const exam = exams.find(e => e.id === examId)
      
      if (!exam) {
        throw new Error('Exam not found')
      }
      
      if (blockIndex < 0 || blockIndex >= exam.revisionSchedule.length) {
        throw new Error('Invalid revision block index')
      }
      
      const updatedSchedule = [...exam.revisionSchedule]
      updatedSchedule[blockIndex] = {
        ...updatedSchedule[blockIndex],
        completed: true
      }
      
      await get().updateExam(examId, { revisionSchedule: updatedSchedule })
    } catch (error) {
      console.error('Failed to mark revision complete:', error)
      set({ error: 'Failed to mark revision complete', isLoading: false })
    }
  },
  
  // Get exam proximity in days
  getExamProximity: (examId) => {
    const { exams } = get()
    const exam = exams.find(e => e.id === examId)
    
    if (!exam) {
      return Infinity
    }
    
    return calculateExamProximity(exam.date)
  },
  
  // Get nearest upcoming exam
  getNearestExam: () => {
    const { exams } = get()
    
    if (exams.length === 0) {
      return null
    }
    
    // Filter upcoming exams
    const upcomingExams = exams.filter(exam => {
      const proximity = calculateExamProximity(exam.date)
      return proximity > 0
    })
    
    if (upcomingExams.length === 0) {
      return null
    }
    
    // Find exam with minimum proximity
    return upcomingExams.reduce((nearest, current) => {
      const nearestProximity = calculateExamProximity(nearest.date)
      const currentProximity = calculateExamProximity(current.date)
      return currentProximity < nearestProximity ? current : nearest
    })
  },
  
  // ============================================================================
  // EXAM MODE ACTIONS
  // ============================================================================
  
  /**
   * Check if Exam Mode should be activated and activate if needed
   * Triggers when exam proximity <= 7 days
   * Requirements: 3.2.1
   */
  checkAndActivateExamMode: async () => {
    try {
      const nearestExam = get().getNearestExam()
      
      if (!nearestExam) {
        // No upcoming exams, deactivate if active
        if (get().isExamModeActive) {
          await get().deactivateExamMode()
        }
        return
      }
      
      const proximity = calculateExamProximity(nearestExam.date)
      
      // Activate Exam Mode if proximity <= 7 days
      if (proximity <= 7 && proximity > 0) {
        if (!get().isExamModeActive) {
          console.log(`Activating Exam Mode for exam: ${nearestExam.name} (${proximity} days away)`)
          set({
            isExamModeActive: true,
            examModeExamId: nearestExam.id
          })
          
          // Trigger APE evaluation to apply Exam Mode settings
          // This will be handled by APE store integration
        }
      } else if (proximity === 0) {
        // Exam date has passed, deactivate Exam Mode
        await get().deactivateExamMode()
      } else if (get().isExamModeActive && proximity > 7) {
        // Exam is now more than 7 days away, deactivate
        await get().deactivateExamMode()
      }
    } catch (error) {
      console.error('Failed to check/activate Exam Mode:', error)
      set({ error: 'Failed to check Exam Mode status' })
    }
  },
  
  /**
   * Deactivate Exam Mode
   * Requirements: 3.2.7
   */
  deactivateExamMode: async () => {
    try {
      if (get().isExamModeActive) {
        console.log('Deactivating Exam Mode')
        set({
          isExamModeActive: false,
          examModeExamId: null
        })
        
        // Trigger APE evaluation to restore normal settings
        // This will be handled by APE store integration
      }
    } catch (error) {
      console.error('Failed to deactivate Exam Mode:', error)
      set({ error: 'Failed to deactivate Exam Mode' })
    }
  },
  
  /**
   * Check if currently in Exam Mode
   */
  isInExamMode: () => {
    return get().isExamModeActive
  }
}))
