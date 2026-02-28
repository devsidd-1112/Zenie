/**
 * Attendance Store
 * 
 * Manages class attendance tracking with automatic percentage calculation
 * and visual indicators for attendance status.
 * 
 * Features:
 * - Subject management (create, update, delete)
 * - Attendance marking (present/absent)
 * - Automatic percentage calculation
 * - Classes needed for 75% calculation
 * - Visual indicator logic (red/yellow/green)
 * - Firestore sync with offline cache
 */

import { create } from 'zustand'
import { cacheRead, cacheWrite, cacheDelete, cacheQuery } from '../lib/cache/operations'

/**
 * Subject Interface
 */
export interface Subject {
  id: string
  userId: string
  name: string
  totalClasses: number
  presentClasses: number
  attendanceLog: Array<{
    date: number // timestamp
    status: 'present' | 'absent'
  }>
}

/**
 * Attendance Calculation Result
 */
export interface AttendanceCalculation {
  percentage: number
  needed: number // classes needed to reach 75%
  indicator: 'red' | 'yellow' | 'green'
}

/**
 * Attendance Store State
 */
interface AttendanceStore {
  subjects: Subject[]
  isLoading: boolean
  error: string | null
  
  // Actions
  createSubject: (name: string) => Promise<void>
  updateSubject: (id: string, updates: Partial<Subject>) => Promise<void>
  deleteSubject: (id: string) => Promise<void>
  markAttendance: (subjectId: string, date: number, status: 'present' | 'absent') => Promise<void>
  calculateAttendance: (subjectId: string) => AttendanceCalculation | null
  loadSubjects: (userId: string) => Promise<void>
}

/**
 * Calculate Attendance Percentage and Classes Needed
 * 
 * Formula:
 * - percentage = (presentClasses / totalClasses) * 100
 * - needed = ceil((0.75 * totalClasses) - presentClasses)
 * 
 * @param subject - Subject with attendance data
 * @returns AttendanceCalculation with percentage, needed, and indicator
 */
export function calculateAttendanceAlgorithm(subject: Subject): AttendanceCalculation {
  const { totalClasses, presentClasses } = subject
  
  if (totalClasses === 0) {
    return {
      percentage: 0,
      needed: 0,
      indicator: 'red'
    }
  }
  
  // Calculate percentage
  const percentage = (presentClasses / totalClasses) * 100
  
  // Calculate classes needed to reach 75%
  const needed = Math.max(0, Math.ceil((0.75 * totalClasses) - presentClasses))
  
  // Determine visual indicator
  let indicator: 'red' | 'yellow' | 'green'
  if (percentage < 65) {
    indicator = 'red'
  } else if (percentage >= 65 && percentage <= 75) {
    indicator = 'yellow'
  } else {
    indicator = 'green'
  }
  
  return { percentage, needed, indicator }
}

/**
 * Attendance Store Implementation
 */
export const useAttendanceStore = create<AttendanceStore>((set, get) => ({
  subjects: [],
  isLoading: false,
  error: null,
  
  /**
   * Create a new subject
   */
  createSubject: async (name: string) => {
    try {
      set({ isLoading: true, error: null })
      
      // Get current user (assuming from auth context)
      const userId = 'current-user-id' // TODO: Get from auth context
      
      const newSubject: Subject = {
        id: `subject-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        userId,
        name,
        totalClasses: 0,
        presentClasses: 0,
        attendanceLog: []
      }
      
      // Write to cache
      await cacheWrite('subjects', newSubject.id, newSubject)
      
      // Update state
      set(state => ({
        subjects: [...state.subjects, newSubject],
        isLoading: false
      }))
    } catch (error) {
      console.error('Error creating subject:', error)
      set({ error: 'Failed to create subject', isLoading: false })
    }
  },
  
  /**
   * Update an existing subject
   */
  updateSubject: async (id: string, updates: Partial<Subject>) => {
    try {
      set({ isLoading: true, error: null })
      
      const subjects = get().subjects
      const subject = subjects.find(s => s.id === id)
      
      if (!subject) {
        throw new Error('Subject not found')
      }
      
      const updatedSubject = { ...subject, ...updates }
      
      // Write to cache
      await cacheWrite('subjects', id, updatedSubject)
      
      // Update state
      set(state => ({
        subjects: state.subjects.map(s => s.id === id ? updatedSubject : s),
        isLoading: false
      }))
    } catch (error) {
      console.error('Error updating subject:', error)
      set({ error: 'Failed to update subject', isLoading: false })
    }
  },
  
  /**
   * Delete a subject
   */
  deleteSubject: async (id: string) => {
    try {
      set({ isLoading: true, error: null })
      
      // Delete from cache
      await cacheDelete('subjects', id)
      
      // Update state
      set(state => ({
        subjects: state.subjects.filter(s => s.id !== id),
        isLoading: false
      }))
    } catch (error) {
      console.error('Error deleting subject:', error)
      set({ error: 'Failed to delete subject', isLoading: false })
    }
  },
  
  /**
   * Mark attendance for a subject
   */
  markAttendance: async (subjectId: string, date: number, status: 'present' | 'absent') => {
    try {
      set({ isLoading: true, error: null })
      
      const subjects = get().subjects
      const subject = subjects.find(s => s.id === subjectId)
      
      if (!subject) {
        throw new Error('Subject not found')
      }
      
      // Check if attendance already marked for this date
      const existingIndex = subject.attendanceLog.findIndex(log => log.date === date)
      
      let updatedLog = [...subject.attendanceLog]
      let totalClasses = subject.totalClasses
      let presentClasses = subject.presentClasses
      
      if (existingIndex >= 0) {
        // Update existing attendance
        const oldStatus = updatedLog[existingIndex].status
        updatedLog[existingIndex] = { date, status }
        
        // Adjust counts
        if (oldStatus === 'present' && status === 'absent') {
          presentClasses--
        } else if (oldStatus === 'absent' && status === 'present') {
          presentClasses++
        }
      } else {
        // Add new attendance
        updatedLog.push({ date, status })
        totalClasses++
        if (status === 'present') {
          presentClasses++
        }
      }
      
      const updatedSubject: Subject = {
        ...subject,
        totalClasses,
        presentClasses,
        attendanceLog: updatedLog
      }
      
      // Write to cache
      await cacheWrite('subjects', subjectId, updatedSubject)
      
      // Update state
      set(state => ({
        subjects: state.subjects.map(s => s.id === subjectId ? updatedSubject : s),
        isLoading: false
      }))
    } catch (error) {
      console.error('Error marking attendance:', error)
      set({ error: 'Failed to mark attendance', isLoading: false })
    }
  },
  
  /**
   * Calculate attendance for a subject
   */
  calculateAttendance: (subjectId: string) => {
    const subject = get().subjects.find(s => s.id === subjectId)
    
    if (!subject) {
      return null
    }
    
    return calculateAttendanceAlgorithm(subject)
  },
  
  /**
   * Load subjects from cache
   */
  loadSubjects: async (userId: string) => {
    try {
      set({ isLoading: true, error: null })
      
      // Query subjects from cache
      const subjects = await cacheQuery<Subject>('subjects', 'by-userId', userId)
      
      set({ subjects, isLoading: false })
    } catch (error) {
      console.error('Error loading subjects:', error)
      set({ error: 'Failed to load subjects', isLoading: false })
    }
  }
}))

/**
 * Initialize Attendance Store
 * 
 * Sets up listeners and loads initial data
 */
export async function initializeAttendanceStore(userId: string): Promise<void> {
  const store = useAttendanceStore.getState()
  await store.loadSubjects(userId)
}

/**
 * Cleanup Attendance Store
 * 
 * Removes listeners and clears state
 */
export function cleanupAttendanceStore(): void {
  useAttendanceStore.setState({
    subjects: [],
    isLoading: false,
    error: null
  })
}
