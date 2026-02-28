/**
 * Attendance Store Tests
 * 
 * Tests for attendance tracking functionality including:
 * - Subject management (create, update, delete)
 * - Attendance marking
 * - Percentage calculation
 * - Visual indicator logic
 * - Classes needed calculation
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { useAttendanceStore, calculateAttendanceAlgorithm, Subject } from './useAttendanceStore'

// Mock cache operations
vi.mock('../lib/cache/operations', () => ({
  cacheRead: vi.fn(),
  cacheWrite: vi.fn(),
  cacheDelete: vi.fn(),
  cacheQuery: vi.fn().mockResolvedValue([])
}))

describe('Attendance Store', () => {
  beforeEach(() => {
    // Reset store state
    useAttendanceStore.setState({
      subjects: [],
      isLoading: false,
      error: null
    })
  })

  describe('calculateAttendanceAlgorithm', () => {
    it('should calculate 0% for subject with no classes', () => {
      const subject: Subject = {
        id: 'sub1',
        userId: 'user1',
        name: 'Math',
        totalClasses: 0,
        presentClasses: 0,
        attendanceLog: []
      }

      const result = calculateAttendanceAlgorithm(subject)

      expect(result.percentage).toBe(0)
      expect(result.needed).toBe(0)
      expect(result.indicator).toBe('red')
    })

    it('should calculate 100% for perfect attendance', () => {
      const subject: Subject = {
        id: 'sub1',
        userId: 'user1',
        name: 'Math',
        totalClasses: 10,
        presentClasses: 10,
        attendanceLog: []
      }

      const result = calculateAttendanceAlgorithm(subject)

      expect(result.percentage).toBe(100)
      expect(result.needed).toBe(0)
      expect(result.indicator).toBe('green')
    })

    it('should calculate 50% for half attendance', () => {
      const subject: Subject = {
        id: 'sub1',
        userId: 'user1',
        name: 'Math',
        totalClasses: 10,
        presentClasses: 5,
        attendanceLog: []
      }

      const result = calculateAttendanceAlgorithm(subject)

      expect(result.percentage).toBe(50)
      expect(result.needed).toBeGreaterThan(0)
      expect(result.indicator).toBe('red')
    })

    it('should calculate classes needed to reach 75%', () => {
      const subject: Subject = {
        id: 'sub1',
        userId: 'user1',
        name: 'Math',
        totalClasses: 20,
        presentClasses: 10,
        attendanceLog: []
      }

      const result = calculateAttendanceAlgorithm(subject)

      // 75% of 20 = 15, currently at 10, need 5 more
      expect(result.needed).toBe(5)
    })

    it('should return 0 needed when already above 75%', () => {
      const subject: Subject = {
        id: 'sub1',
        userId: 'user1',
        name: 'Math',
        totalClasses: 20,
        presentClasses: 16,
        attendanceLog: []
      }

      const result = calculateAttendanceAlgorithm(subject)

      expect(result.percentage).toBe(80)
      expect(result.needed).toBe(0)
      expect(result.indicator).toBe('green')
    })

    describe('Visual Indicator Logic', () => {
      it('should show red indicator for attendance < 65%', () => {
        const subject: Subject = {
          id: 'sub1',
          userId: 'user1',
          name: 'Math',
          totalClasses: 100,
          presentClasses: 60,
          attendanceLog: []
        }

        const result = calculateAttendanceAlgorithm(subject)

        expect(result.percentage).toBe(60)
        expect(result.indicator).toBe('red')
      })

      it('should show yellow indicator for attendance = 65%', () => {
        const subject: Subject = {
          id: 'sub1',
          userId: 'user1',
          name: 'Math',
          totalClasses: 100,
          presentClasses: 65,
          attendanceLog: []
        }

        const result = calculateAttendanceAlgorithm(subject)

        expect(result.percentage).toBe(65)
        expect(result.indicator).toBe('yellow')
      })

      it('should show yellow indicator for attendance = 75%', () => {
        const subject: Subject = {
          id: 'sub1',
          userId: 'user1',
          name: 'Math',
          totalClasses: 100,
          presentClasses: 75,
          attendanceLog: []
        }

        const result = calculateAttendanceAlgorithm(subject)

        expect(result.percentage).toBe(75)
        expect(result.indicator).toBe('yellow')
      })

      it('should show green indicator for attendance > 75%', () => {
        const subject: Subject = {
          id: 'sub1',
          userId: 'user1',
          name: 'Math',
          totalClasses: 100,
          presentClasses: 80,
          attendanceLog: []
        }

        const result = calculateAttendanceAlgorithm(subject)

        expect(result.percentage).toBe(80)
        expect(result.indicator).toBe('green')
      })

      it('should show yellow indicator for attendance between 65% and 75%', () => {
        const subject: Subject = {
          id: 'sub1',
          userId: 'user1',
          name: 'Math',
          totalClasses: 100,
          presentClasses: 70,
          attendanceLog: []
        }

        const result = calculateAttendanceAlgorithm(subject)

        expect(result.percentage).toBe(70)
        expect(result.indicator).toBe('yellow')
      })
    })

    describe('Edge Cases', () => {
      it('should handle fractional percentages correctly', () => {
        const subject: Subject = {
          id: 'sub1',
          userId: 'user1',
          name: 'Math',
          totalClasses: 3,
          presentClasses: 2,
          attendanceLog: []
        }

        const result = calculateAttendanceAlgorithm(subject)

        expect(result.percentage).toBeCloseTo(66.67, 1)
        expect(result.indicator).toBe('yellow')
      })

      it('should ceil classes needed calculation', () => {
        const subject: Subject = {
          id: 'sub1',
          userId: 'user1',
          name: 'Math',
          totalClasses: 10,
          presentClasses: 6,
          attendanceLog: []
        }

        const result = calculateAttendanceAlgorithm(subject)

        // 75% of 10 = 7.5, ceil to 8, currently at 6, need 2 more
        expect(result.needed).toBe(2)
      })

      it('should handle exactly 75% attendance', () => {
        const subject: Subject = {
          id: 'sub1',
          userId: 'user1',
          name: 'Math',
          totalClasses: 100,
          presentClasses: 75,
          attendanceLog: []
        }

        const result = calculateAttendanceAlgorithm(subject)

        expect(result.percentage).toBe(75)
        expect(result.needed).toBe(0)
        expect(result.indicator).toBe('yellow')
      })
    })
  })

  describe('Store Actions', () => {
    it('should create a new subject', async () => {
      const store = useAttendanceStore.getState()

      await store.createSubject('Physics')

      const subjects = useAttendanceStore.getState().subjects
      expect(subjects).toHaveLength(1)
      expect(subjects[0].name).toBe('Physics')
      expect(subjects[0].totalClasses).toBe(0)
      expect(subjects[0].presentClasses).toBe(0)
    })

    it('should mark attendance as present', async () => {
      const store = useAttendanceStore.getState()

      // Create subject first
      await store.createSubject('Chemistry')
      const subjectId = useAttendanceStore.getState().subjects[0].id

      // Mark attendance
      const date = Date.now()
      await store.markAttendance(subjectId, date, 'present')

      const subject = useAttendanceStore.getState().subjects[0]
      expect(subject.totalClasses).toBe(1)
      expect(subject.presentClasses).toBe(1)
      expect(subject.attendanceLog).toHaveLength(1)
      expect(subject.attendanceLog[0].status).toBe('present')
    })

    it('should mark attendance as absent', async () => {
      const store = useAttendanceStore.getState()

      // Create subject first
      await store.createSubject('Biology')
      const subjectId = useAttendanceStore.getState().subjects[0].id

      // Mark attendance
      const date = Date.now()
      await store.markAttendance(subjectId, date, 'absent')

      const subject = useAttendanceStore.getState().subjects[0]
      expect(subject.totalClasses).toBe(1)
      expect(subject.presentClasses).toBe(0)
      expect(subject.attendanceLog).toHaveLength(1)
      expect(subject.attendanceLog[0].status).toBe('absent')
    })

    it('should update existing attendance', async () => {
      const store = useAttendanceStore.getState()

      // Create subject
      await store.createSubject('English')
      const subjectId = useAttendanceStore.getState().subjects[0].id

      // Mark as absent
      const date = Date.now()
      await store.markAttendance(subjectId, date, 'absent')

      // Update to present
      await store.markAttendance(subjectId, date, 'present')

      const subject = useAttendanceStore.getState().subjects[0]
      expect(subject.totalClasses).toBe(1)
      expect(subject.presentClasses).toBe(1)
      expect(subject.attendanceLog).toHaveLength(1)
      expect(subject.attendanceLog[0].status).toBe('present')
    })

    it('should calculate attendance for a subject', async () => {
      const store = useAttendanceStore.getState()

      // Create subject
      await store.createSubject('History')
      const subjectId = useAttendanceStore.getState().subjects[0].id

      // Mark some attendance
      for (let i = 0; i < 10; i++) {
        const status = i < 7 ? 'present' : 'absent'
        await store.markAttendance(subjectId, Date.now() + i, status)
      }

      const calculation = store.calculateAttendance(subjectId)

      expect(calculation).not.toBeNull()
      expect(calculation!.percentage).toBe(70)
      expect(calculation!.indicator).toBe('yellow')
    })

    it('should delete a subject', async () => {
      const store = useAttendanceStore.getState()

      // Create subject
      await store.createSubject('Geography')
      const subjectId = useAttendanceStore.getState().subjects[0].id

      // Delete subject
      await store.deleteSubject(subjectId)

      const subjects = useAttendanceStore.getState().subjects
      expect(subjects).toHaveLength(0)
    })

    it('should update subject name', async () => {
      const store = useAttendanceStore.getState()

      // Create subject
      await store.createSubject('Computer Science')
      const subjectId = useAttendanceStore.getState().subjects[0].id

      // Update name
      await store.updateSubject(subjectId, { name: 'CS 101' })

      const subject = useAttendanceStore.getState().subjects[0]
      expect(subject.name).toBe('CS 101')
    })
  })

  describe('Integration Scenarios', () => {
    it('should track attendance over multiple days', async () => {
      const store = useAttendanceStore.getState()

      await store.createSubject('Mathematics')
      const subjectId = useAttendanceStore.getState().subjects[0].id

      // Simulate 20 days of attendance
      const baseDate = Date.now()
      for (let i = 0; i < 20; i++) {
        const status = i % 4 === 0 ? 'absent' : 'present' // Miss every 4th class
        await store.markAttendance(subjectId, baseDate + i * 86400000, status)
      }

      const subject = useAttendanceStore.getState().subjects[0]
      const calculation = store.calculateAttendance(subjectId)

      expect(subject.totalClasses).toBe(20)
      expect(subject.presentClasses).toBe(15) // 20 - 5 absences
      expect(calculation!.percentage).toBe(75)
      expect(calculation!.indicator).toBe('yellow')
      expect(calculation!.needed).toBe(0)
    })

    it('should show correct classes needed when attendance is low', async () => {
      const store = useAttendanceStore.getState()

      await store.createSubject('Physics')
      const subjectId = useAttendanceStore.getState().subjects[0].id

      // Attend 10 out of 20 classes (50%)
      const baseDate = Date.now()
      for (let i = 0; i < 20; i++) {
        const status = i < 10 ? 'present' : 'absent'
        await store.markAttendance(subjectId, baseDate + i * 86400000, status)
      }

      const calculation = store.calculateAttendance(subjectId)

      expect(calculation!.percentage).toBe(50)
      expect(calculation!.needed).toBe(5) // Need 5 more to reach 75% of 20
      expect(calculation!.indicator).toBe('red')
    })
  })
})
