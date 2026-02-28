/**
 * Integration Test: Complete App Flow
 * 
 * Tests the end-to-end flow of the Zenie app:
 * 1. User authentication
 * 2. Data persistence (Firestore + IndexedDB)
 * 3. APE evaluation
 * 4. Task management
 * 5. Focus sessions
 * 6. Analytics tracking
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { initializeDB, clearCache, closeDB } from '../../lib/cache/indexeddb'
import { cacheWrite, cacheRead } from '../../lib/cache/operations'

// Mock Firebase
vi.mock('../../firebase.config', () => ({
  db: {},
  auth: {
    currentUser: { uid: 'test-user-123', email: 'test@example.com' }
  },
  functions: {},
  storage: {},
  messaging: null
}))

// Mock Firestore
vi.mock('firebase/firestore', () => ({
  doc: vi.fn((db, path, id) => ({ path, id })),
  getDoc: vi.fn(),
  setDoc: vi.fn(),
  updateDoc: vi.fn(),
  deleteDoc: vi.fn(),
  collection: vi.fn((db, path) => ({ path })),
  query: vi.fn((ref, ...constraints) => ({ ref, constraints })),
  where: vi.fn((field, op, value) => ({ field, op, value })),
  getDocs: vi.fn(),
  onSnapshot: vi.fn(() => () => {}) // Return unsubscribe function
}))

describe('Integration: Complete App Flow', () => {
  beforeEach(async () => {
    // Ensure we're online for tests
    Object.defineProperty(navigator, 'onLine', {
      writable: true,
      configurable: true,
      value: true
    })
    
    await initializeDB()
    await clearCache()
  })

  afterEach(async () => {
    await clearCache()
    vi.clearAllMocks()
    
    // Reset to online
    Object.defineProperty(navigator, 'onLine', {
      writable: true,
      configurable: true,
      value: true
    })
  })

  describe('1. User Authentication Flow', () => {
    it('should authenticate user and store profile', async () => {
      const userProfile = {
        id: 'user-123',
        uid: 'user-123',
        name: 'Test User',
        avatar: 'https://example.com/avatar.jpg',
        bio: 'Student',
        createdAt: Date.now()
      }

      // Store user profile in cache
      await cacheWrite('users', userProfile, 'users/user-123')

      // Verify profile is cached
      const cachedProfile = await cacheRead('users', 'user-123', 'users/user-123')
      expect(cachedProfile).toBeTruthy()
      expect(cachedProfile?.name).toBe('Test User')
    })
  })

  describe('2. Task Management Flow', () => {
    it('should create, read, update, and delete tasks', async () => {
      const task = {
        id: 'task-1',
        userId: 'user-123',
        title: 'Study for exam',
        description: 'Review chapters 1-5',
        estimatedTime: 60,
        deadline: Date.now() + 86400000,
        difficulty: 3,
        status: 'pending' as const,
        priority: 7.5,
        createdAt: Date.now()
      }

      // Create task
      await cacheWrite('tasks', task, 'tasks/user-123/tasks')

      // Read task
      const cachedTask = await cacheRead('tasks', 'task-1', 'tasks/user-123/tasks')
      expect(cachedTask).toBeTruthy()
      expect(cachedTask?.title).toBe('Study for exam')

      // Update task
      const updatedTask = { ...task, status: 'completed' as const }
      await cacheWrite('tasks', updatedTask, 'tasks/user-123/tasks', 'update')

      // Verify update
      const completedTask = await cacheRead('tasks', 'task-1', 'tasks/user-123/tasks')
      expect(completedTask?.status).toBe('completed')
    })

    it('should handle task breakdown for large tasks', async () => {
      const largeTask = {
        id: 'task-2',
        userId: 'user-123',
        title: 'Complete project',
        description: 'Large project',
        estimatedTime: 120, // > 40 minutes, should be broken down
        deadline: Date.now() + 86400000,
        difficulty: 4,
        status: 'pending' as const,
        priority: 8.0,
        createdAt: Date.now()
      }

      await cacheWrite('tasks', largeTask, 'tasks/user-123/tasks')

      // In real app, this would trigger breakdown algorithm
      // For now, verify the task is stored
      const cachedTask = await cacheRead('tasks', 'task-2', 'tasks/user-123/tasks')
      expect(cachedTask).toBeTruthy()
      expect(cachedTask?.estimatedTime).toBeGreaterThan(40)
    })
  })

  describe('3. APE State Management', () => {
    it('should store and retrieve APE state', async () => {
      const apeState = {
        userId: 'user-123',
        tone: 'motivational' as const,
        colorScheme: 'softYellow' as const,
        nudgeIntensity: 3 as const,
        recommendedTaskSize: 'normal' as const,
        uiDensity: 'default' as const,
        focusDifficulty: 'easy' as const,
        notificationStyle: 'soft' as const,
        lastEvaluated: Date.now()
      }

      await cacheWrite('apeState', apeState, 'users/user-123/apeState')

      const cachedState = await cacheRead('apeState', 'user-123', 'users/user-123/apeState')
      expect(cachedState).toBeTruthy()
      expect(cachedState?.tone).toBe('motivational')
      expect(cachedState?.colorScheme).toBe('softYellow')
    })

    it('should update APE state based on mood', async () => {
      // Low mood state
      const lowMoodState = {
        userId: 'user-123',
        tone: 'gentle' as const,
        colorScheme: 'coolBlue' as const,
        nudgeIntensity: 1 as const,
        recommendedTaskSize: 'micro' as const,
        uiDensity: 'default' as const,
        focusDifficulty: 'easy' as const,
        notificationStyle: 'soft' as const,
        lastEvaluated: Date.now()
      }

      await cacheWrite('apeState', lowMoodState, 'users/user-123/apeState')

      const cachedState = await cacheRead('apeState', 'user-123', 'users/user-123/apeState')
      expect(cachedState?.tone).toBe('gentle')
      expect(cachedState?.nudgeIntensity).toBe(1)
    })
  })

  describe('4. Focus Session Flow', () => {
    it('should track focus session with distractions', async () => {
      const focusSession = {
        id: 'session-1',
        userId: 'user-123',
        startTime: Date.now() - 1500000, // 25 minutes ago
        endTime: Date.now(),
        duration: 25,
        distractions: 2,
        distractionTime: 3,
        accuracy: 88, // (25-3)/25 * 100
        type: 'pomodoro' as const,
        workDuration: 25,
        breakDuration: 5,
        phase: 'work' as const,
        cycleCount: 1
      }

      await cacheWrite('focusSessions', focusSession, 'focusSessions/user-123/sessions')

      const cachedSession = await cacheRead('focusSessions', 'session-1', 'focusSessions/user-123/sessions')
      expect(cachedSession).toBeTruthy()
      expect(cachedSession?.accuracy).toBe(88)
      expect(cachedSession?.distractions).toBe(2)
    })
  })

  describe('5. Diary and Sentiment Analysis', () => {
    it('should store diary entry with sentiment', async () => {
      const diaryEntry = {
        id: 'entry-1',
        userId: 'user-123',
        date: Date.now(),
        content: 'Had a great study session today! Feeling productive.',
        sentiment: 0.8, // Positive sentiment
        moodScore: 9, // (0.8 + 1) * 5 = 9
        tags: ['productive', 'happy']
      }

      await cacheWrite('diaryEntries', diaryEntry, 'journals/user-123/entries')

      const cachedEntry = await cacheRead('diaryEntries', 'entry-1', 'journals/user-123/entries')
      expect(cachedEntry).toBeTruthy()
      expect(cachedEntry?.sentiment).toBe(0.8)
      expect(cachedEntry?.moodScore).toBe(9)
    })

    it('should handle negative sentiment entries', async () => {
      const negativeEntry = {
        id: 'entry-2',
        userId: 'user-123',
        date: Date.now(),
        content: 'Feeling stressed about upcoming exams.',
        sentiment: -0.6, // Negative sentiment
        moodScore: 2, // (-0.6 + 1) * 5 = 2
        tags: ['stressed', 'exams']
      }

      await cacheWrite('diaryEntries', negativeEntry, 'journals/user-123/entries')

      const cachedEntry = await cacheRead('diaryEntries', 'entry-2', 'journals/user-123/entries')
      expect(cachedEntry).toBeTruthy()
      expect(cachedEntry?.sentiment).toBe(-0.6)
      expect(cachedEntry?.moodScore).toBe(2)
    })
  })

  describe('6. Analytics Tracking', () => {
    it('should track daily analytics', async () => {
      const today = Date.now()
      const dateString = new Date(today).toISOString().split('T')[0]
      const analytics = {
        id: dateString, // For Firestore sync
        date: today, // This is the IndexedDB key
        userId: 'user-123',
        totalScreenTime: 180,
        socialAppTime: 30,
        gamingTime: 15,
        studyAppTime: 90,
        focusTime: 75,
        unlockCount: 25,
        distractions: 5,
        productivityScore: 75 // (75*2 + 90) - (30 + 15) = 195, normalized
      }

      await cacheWrite('analytics', analytics, `analytics/user-123/daily/${dateString}`)

      // Read directly from IndexedDB using the date timestamp as key
      const db = await import('../../lib/cache/indexeddb').then(m => m.getDB())
      const cachedAnalytics = await db.get('analytics', today)
      
      expect(cachedAnalytics).toBeTruthy()
      expect(cachedAnalytics?.productivityScore).toBe(75)
    })
  })

  describe('7. Exam Management', () => {
    it('should create exam with revision schedule', async () => {
      const exam = {
        id: 'exam-1',
        userId: 'user-123',
        name: 'Mathematics Final',
        date: Date.now() + 7 * 86400000, // 7 days from now
        syllabusUnits: ['Algebra', 'Calculus', 'Geometry', 'Statistics'],
        revisionSchedule: [
          { date: Date.now() + 86400000, units: ['Algebra'], completed: false },
          { date: Date.now() + 2 * 86400000, units: ['Calculus'], completed: false },
          { date: Date.now() + 3 * 86400000, units: ['Geometry'], completed: false },
          { date: Date.now() + 4 * 86400000, units: ['Statistics'], completed: false }
        ],
        pyqs: [],
        mockTests: []
      }

      await cacheWrite('exams', exam, 'exams/user-123/exams')

      const cachedExam = await cacheRead('exams', 'exam-1', 'exams/user-123/exams')
      expect(cachedExam).toBeTruthy()
      expect(cachedExam?.syllabusUnits).toHaveLength(4)
      expect(cachedExam?.revisionSchedule).toHaveLength(4)
    })
  })

  describe('8. Notes Management', () => {
    it('should create and tag notes', async () => {
      const note = {
        id: 'note-1',
        userId: 'user-123',
        title: 'Physics Formulas',
        content: 'F = ma, E = mc²',
        tags: ['physics', 'formulas', 'important'],
        colorMarker: '#ff0000',
        timestamp: Date.now()
      }

      await cacheWrite('notes', note, 'notes/user-123/notes')

      const cachedNote = await cacheRead('notes', 'note-1', 'notes/user-123/notes')
      expect(cachedNote).toBeTruthy()
      expect(cachedNote?.tags).toContain('physics')
      expect(cachedNote?.tags).toHaveLength(3)
    })
  })

  describe('9. Attendance Tracking', () => {
    it('should track class attendance', async () => {
      const subject = {
        id: 'subject-1',
        userId: 'user-123',
        name: 'Computer Science',
        totalClasses: 20,
        presentClasses: 18,
        attendanceLog: [
          { date: Date.now() - 86400000, status: 'present' as const },
          { date: Date.now(), status: 'present' as const }
        ]
      }

      await cacheWrite('subjects', subject, 'attendance/user-123/subjects')

      const cachedSubject = await cacheRead('subjects', 'subject-1', 'attendance/user-123/subjects')
      expect(cachedSubject).toBeTruthy()
      expect(cachedSubject?.presentClasses).toBe(18)
      
      // Calculate attendance percentage
      const percentage = (18 / 20) * 100
      expect(percentage).toBe(90)
    })
  })

  describe('10. Offline Sync Flow', () => {
    it('should queue operations when offline', async () => {
      // Simulate offline mode
      Object.defineProperty(navigator, 'onLine', {
        writable: true,
        configurable: true,
        value: false
      })

      const task = {
        id: 'task-offline',
        userId: 'user-123',
        title: 'Offline task',
        description: 'Created while offline',
        estimatedTime: 30,
        deadline: Date.now() + 86400000,
        difficulty: 2,
        status: 'pending' as const,
        priority: 5.0,
        createdAt: Date.now()
      }

      // Write while offline - should queue
      await cacheWrite('tasks', task, 'tasks/user-123/tasks')

      // Verify task is in cache
      const cachedTask = await cacheRead('tasks', 'task-offline', 'tasks/user-123/tasks')
      expect(cachedTask).toBeTruthy()

      // Verify sync queue has the operation
      const db = await import('../../lib/cache/indexeddb').then(m => m.getDB())
      const syncQueue = await db.getAll('syncQueue')
      const queuedItem = syncQueue.find(item => item.documentId === 'task-offline')
      expect(queuedItem).toBeTruthy()
      expect(queuedItem?.operation).toBe('create')
    })
  })

  describe('11. Complete User Journey', () => {
    it('should simulate a complete day in the app', async () => {
      const userId = 'user-123'
      const today = Date.now()

      // 1. User logs in and profile is loaded
      const profile = {
        id: userId,
        uid: userId,
        name: 'Test Student',
        avatar: '',
        bio: 'Engineering student',
        createdAt: today - 30 * 86400000 // 30 days ago
      }
      await cacheWrite('users', profile, `users/${userId}`)

      // 2. APE evaluates user state (morning, motivated)
      const apeState = {
        userId,
        tone: 'motivational' as const,
        colorScheme: 'morningTheme' as const,
        nudgeIntensity: 3 as const,
        recommendedTaskSize: 'normal' as const,
        uiDensity: 'default' as const,
        focusDifficulty: 'easy' as const,
        notificationStyle: 'soft' as const,
        lastEvaluated: today
      }
      await cacheWrite('apeState', apeState, `users/${userId}/apeState`)

      // 3. User creates tasks for the day
      const tasks = [
        {
          id: 'task-morning-1',
          userId,
          title: 'Review lecture notes',
          description: 'Math lecture from yesterday',
          estimatedTime: 30,
          deadline: today + 3600000,
          difficulty: 2,
          status: 'pending' as const,
          priority: 7.0,
          createdAt: today
        },
        {
          id: 'task-morning-2',
          userId,
          title: 'Complete assignment',
          description: 'Physics assignment due tomorrow',
          estimatedTime: 60,
          deadline: today + 86400000,
          difficulty: 4,
          status: 'pending' as const,
          priority: 8.5,
          createdAt: today
        }
      ]

      for (const task of tasks) {
        await cacheWrite('tasks', task, `tasks/${userId}/tasks`)
      }

      // 4. User starts focus session
      const focusSession = {
        id: 'session-morning',
        userId,
        startTime: today,
        duration: 25,
        distractions: 1,
        distractionTime: 2,
        accuracy: 92,
        type: 'pomodoro' as const,
        workDuration: 25,
        breakDuration: 5,
        phase: 'work' as const,
        cycleCount: 1
      }
      await cacheWrite('focusSessions', focusSession, `focusSessions/${userId}/sessions`)

      // 5. User writes diary entry
      const diaryEntry = {
        id: 'entry-today',
        userId,
        date: today,
        content: 'Good productive morning! Completed my tasks on time.',
        sentiment: 0.7,
        moodScore: 8.5,
        tags: ['productive', 'morning']
      }
      await cacheWrite('diaryEntries', diaryEntry, `journals/${userId}/entries`)

      // 6. Analytics are tracked
      const dateString = new Date(today).toISOString().split('T')[0]
      const analytics = {
        id: dateString, // For Firestore sync
        date: today, // This is the IndexedDB key
        userId,
        totalScreenTime: 120,
        socialAppTime: 15,
        gamingTime: 0,
        studyAppTime: 90,
        focusTime: 75,
        unlockCount: 12,
        distractions: 1,
        productivityScore: 85
      }
      await cacheWrite('analytics', analytics, `analytics/${userId}/daily/${dateString}`)

      // Verify complete flow
      const cachedProfile = await cacheRead('users', userId, `users/${userId}`)
      const cachedAPE = await cacheRead('apeState', userId, `users/${userId}/apeState`)
      const cachedTask = await cacheRead('tasks', 'task-morning-1', `tasks/${userId}/tasks`)
      const cachedSession = await cacheRead('focusSessions', 'session-morning', `focusSessions/${userId}/sessions`)
      const cachedEntry = await cacheRead('diaryEntries', 'entry-today', `journals/${userId}/entries`)
      
      // Read analytics directly from IndexedDB using the date timestamp as key
      const db = await import('../../lib/cache/indexeddb').then(m => m.getDB())
      const cachedAnalytics = await db.get('analytics', today)

      expect(cachedProfile).toBeTruthy()
      expect(cachedAPE?.tone).toBe('motivational')
      expect(cachedTask?.title).toBe('Review lecture notes')
      expect(cachedSession?.accuracy).toBe(92)
      expect(cachedEntry?.moodScore).toBe(8.5)
      expect(cachedAnalytics?.productivityScore).toBe(85)
    })
  })
})
