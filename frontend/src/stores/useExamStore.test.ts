/**
 * Exam Store Tests
 * 
 * Tests for exam management and Exam Mode functionality
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { useExamStore } from './useExamStore'
import { Timestamp } from 'firebase/firestore'

// Mock cache operations
vi.mock('../lib/cache/operations', () => ({
  cacheRead: vi.fn(),
  cacheWrite: vi.fn(),
  cacheDelete: vi.fn(),
  cacheQuery: vi.fn().mockResolvedValue([])
}))

describe('useExamStore', () => {
  beforeEach(() => {
    // Reset store state before each test
    const store = useExamStore.getState()
    useExamStore.setState({
      exams: [],
      isLoading: false,
      error: null,
      isExamModeActive: false,
      examModeExamId: null
    })
  })

  describe('Exam Management', () => {
    it('should create an exam with revision schedule', async () => {
      const store = useExamStore.getState()
      
      const examDate = Timestamp.fromMillis(Date.now() + 10 * 24 * 60 * 60 * 1000) // 10 days from now
      
      await store.createExam({
        name: 'Math Final',
        date: examDate,
        syllabusUnits: ['Unit 1', 'Unit 2', 'Unit 3', 'Unit 4', 'Unit 5'],
        pyqs: [],
        mockTests: []
      })
      
      const { exams } = useExamStore.getState()
      
      expect(exams).toHaveLength(1)
      expect(exams[0].name).toBe('Math Final')
      expect(exams[0].revisionSchedule.length).toBeGreaterThan(0)
    })

    it('should calculate exam proximity correctly', () => {
      const store = useExamStore.getState()
      
      const examDate = Timestamp.fromMillis(Date.now() + 5 * 24 * 60 * 60 * 1000) // 5 days from now
      
      // Manually add exam to state
      useExamStore.setState({
        exams: [{
          id: 'exam1',
          userId: 'user1',
          name: 'Test Exam',
          date: examDate,
          syllabusUnits: [],
          revisionSchedule: [],
          pyqs: [],
          mockTests: []
        }]
      })
      
      const proximity = store.getExamProximity('exam1')
      
      expect(proximity).toBeGreaterThanOrEqual(4)
      expect(proximity).toBeLessThanOrEqual(5)
    })

    it('should get nearest upcoming exam', () => {
      const store = useExamStore.getState()
      
      const exam1Date = Timestamp.fromMillis(Date.now() + 10 * 24 * 60 * 60 * 1000) // 10 days
      const exam2Date = Timestamp.fromMillis(Date.now() + 3 * 24 * 60 * 60 * 1000) // 3 days (nearest)
      const exam3Date = Timestamp.fromMillis(Date.now() + 20 * 24 * 60 * 60 * 1000) // 20 days
      
      useExamStore.setState({
        exams: [
          {
            id: 'exam1',
            userId: 'user1',
            name: 'Exam 1',
            date: exam1Date,
            syllabusUnits: [],
            revisionSchedule: [],
            pyqs: [],
            mockTests: []
          },
          {
            id: 'exam2',
            userId: 'user1',
            name: 'Exam 2',
            date: exam2Date,
            syllabusUnits: [],
            revisionSchedule: [],
            pyqs: [],
            mockTests: []
          },
          {
            id: 'exam3',
            userId: 'user1',
            name: 'Exam 3',
            date: exam3Date,
            syllabusUnits: [],
            revisionSchedule: [],
            pyqs: [],
            mockTests: []
          }
        ]
      })
      
      const nearestExam = store.getNearestExam()
      
      expect(nearestExam).not.toBeNull()
      expect(nearestExam?.name).toBe('Exam 2')
    })
  })

  describe('Exam Mode', () => {
    it('should activate Exam Mode when exam is within 7 days', async () => {
      const store = useExamStore.getState()
      
      const examDate = Timestamp.fromMillis(Date.now() + 5 * 24 * 60 * 60 * 1000) // 5 days from now
      
      useExamStore.setState({
        exams: [{
          id: 'exam1',
          userId: 'user1',
          name: 'Urgent Exam',
          date: examDate,
          syllabusUnits: [],
          revisionSchedule: [],
          pyqs: [],
          mockTests: []
        }]
      })
      
      await store.checkAndActivateExamMode()
      
      const { isExamModeActive, examModeExamId } = useExamStore.getState()
      
      expect(isExamModeActive).toBe(true)
      expect(examModeExamId).toBe('exam1')
    })

    it('should not activate Exam Mode when exam is more than 7 days away', async () => {
      const store = useExamStore.getState()
      
      const examDate = Timestamp.fromMillis(Date.now() + 10 * 24 * 60 * 60 * 1000) // 10 days from now
      
      useExamStore.setState({
        exams: [{
          id: 'exam1',
          userId: 'user1',
          name: 'Future Exam',
          date: examDate,
          syllabusUnits: [],
          revisionSchedule: [],
          pyqs: [],
          mockTests: []
        }]
      })
      
      await store.checkAndActivateExamMode()
      
      const { isExamModeActive } = useExamStore.getState()
      
      expect(isExamModeActive).toBe(false)
    })

    it('should deactivate Exam Mode when exam date passes', async () => {
      const store = useExamStore.getState()
      
      const examDate = Timestamp.fromMillis(Date.now() - 1 * 24 * 60 * 60 * 1000) // 1 day ago (passed)
      
      useExamStore.setState({
        exams: [{
          id: 'exam1',
          userId: 'user1',
          name: 'Past Exam',
          date: examDate,
          syllabusUnits: [],
          revisionSchedule: [],
          pyqs: [],
          mockTests: []
        }],
        isExamModeActive: true,
        examModeExamId: 'exam1'
      })
      
      await store.checkAndActivateExamMode()
      
      const { isExamModeActive, examModeExamId } = useExamStore.getState()
      
      expect(isExamModeActive).toBe(false)
      expect(examModeExamId).toBeNull()
    })

    it('should check if in Exam Mode', () => {
      const store = useExamStore.getState()
      
      expect(store.isInExamMode()).toBe(false)
      
      useExamStore.setState({ isExamModeActive: true })
      
      expect(store.isInExamMode()).toBe(true)
    })
  })

  describe('Revision Schedule', () => {
    it('should generate revision schedule with even distribution', async () => {
      const store = useExamStore.getState()
      
      const examDate = Timestamp.fromMillis(Date.now() + 10 * 24 * 60 * 60 * 1000) // 10 days from now
      
      await store.createExam({
        name: 'Test Exam',
        date: examDate,
        syllabusUnits: ['Unit 1', 'Unit 2', 'Unit 3', 'Unit 4', 'Unit 5', 'Unit 6', 'Unit 7', 'Unit 8', 'Unit 9', 'Unit 10'],
        pyqs: [],
        mockTests: []
      })
      
      const { exams } = useExamStore.getState()
      const exam = exams[0]
      
      expect(exam.revisionSchedule.length).toBeGreaterThan(0)
      
      // Check that all units are covered
      const allUnits = exam.revisionSchedule.flatMap(block => block.units)
      expect(allUnits).toHaveLength(10)
      
      // Check that units are distributed (unitsPerDay = ceil(10 / 10) = 1)
      exam.revisionSchedule.forEach(block => {
        expect(block.units.length).toBeGreaterThanOrEqual(1)
        expect(block.units.length).toBeLessThanOrEqual(2) // Allow some variation
      })
    })

    it('should mark revision block as complete', async () => {
      const store = useExamStore.getState()
      
      const examDate = Timestamp.fromMillis(Date.now() + 5 * 24 * 60 * 60 * 1000)
      
      useExamStore.setState({
        exams: [{
          id: 'exam1',
          userId: 'user1',
          name: 'Test Exam',
          date: examDate,
          syllabusUnits: ['Unit 1', 'Unit 2'],
          revisionSchedule: [
            {
              date: Timestamp.fromMillis(Date.now()),
              units: ['Unit 1'],
              completed: false
            },
            {
              date: Timestamp.fromMillis(Date.now() + 24 * 60 * 60 * 1000),
              units: ['Unit 2'],
              completed: false
            }
          ],
          pyqs: [],
          mockTests: []
        }]
      })
      
      await store.markRevisionComplete('exam1', 0)
      
      const { exams } = useExamStore.getState()
      
      expect(exams[0].revisionSchedule[0].completed).toBe(true)
      expect(exams[0].revisionSchedule[1].completed).toBe(false)
    })
  })
})
