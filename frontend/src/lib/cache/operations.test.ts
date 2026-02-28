/**
 * Unit Tests for Cache Operations
 * 
 * Tests cache-first read, write-through caching, delete operations,
 * and sync queue functionality.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import {
  cacheRead,
  cacheWrite,
  cacheDelete,
  cacheQuery,
  processSyncQueue,
  setupSyncListeners
} from './operations'
import { initializeDB, clearCache, closeDB } from './indexeddb'
import type { TaskCache, NoteCache } from './indexeddb'

// Mock Firebase
vi.mock('../../firebase.config', () => ({
  db: {},
  auth: {},
  functions: {},
  storage: {},
  messaging: null
}))

// Mock Firestore functions
vi.mock('firebase/firestore', () => ({
  doc: vi.fn((db, path, id) => ({ path, id })),
  getDoc: vi.fn(),
  setDoc: vi.fn(),
  updateDoc: vi.fn(),
  deleteDoc: vi.fn(),
  collection: vi.fn((db, path) => ({ path })),
  query: vi.fn((ref, ...constraints) => ({ ref, constraints })),
  where: vi.fn((field, op, value) => ({ field, op, value })),
  getDocs: vi.fn()
}))

describe('Cache Operations', () => {
  beforeEach(async () => {
    // Initialize database before each test
    await initializeDB()
    await clearCache()

    // Mock navigator.onLine
    Object.defineProperty(navigator, 'onLine', {
      writable: true,
      value: true
    })
  })

  afterEach(async () => {
    // Clean up after each test
    await clearCache()
    vi.clearAllMocks()
  })

  describe('cacheRead', () => {
    it('should return cached data when available', async () => {
      // Arrange
      const taskData: TaskCache = {
        id: 'task-1',
        userId: 'user-1',
        title: 'Test Task',
        description: 'Test description',
        estimatedTime: 30,
        deadline: Date.now() + 86400000,
        difficulty: 3,
        status: 'pending',
        priority: 5,
        createdAt: Date.now()
      }

      // Write to cache first
      await cacheWrite('tasks', taskData, 'tasks/user-1/tasks')

      // Act
      const result = await cacheRead('tasks', 'task-1', 'tasks/user-1/tasks')

      // Assert
      expect(result).toEqual(taskData)
    })

    it('should return null when data not in cache and offline', async () => {
      // Arrange
      Object.defineProperty(navigator, 'onLine', { value: false })

      // Act
      const result = await cacheRead('tasks', 'nonexistent', 'tasks/user-1/tasks')

      // Assert
      expect(result).toBeNull()
    })

    it('should fetch from Firestore when cache miss and online', async () => {
      // Arrange
      const { getDoc } = await import('firebase/firestore')
      const mockFirestoreData = {
        title: 'Firestore Task',
        userId: 'user-1',
        description: 'From Firestore',
        estimatedTime: 45,
        deadline: { toMillis: () => Date.now() + 86400000 },
        difficulty: 4,
        status: 'pending',
        priority: 7,
        createdAt: { toMillis: () => Date.now() }
      }

      vi.mocked(getDoc).mockResolvedValue({
        exists: () => true,
        data: () => mockFirestoreData,
        id: 'task-2'
      } as any)

      // Act
      const result = await cacheRead('tasks', 'task-2', 'tasks/user-1/tasks')

      // Assert
      expect(result).toBeTruthy()
      expect(result?.title).toBe('Firestore Task')
      expect(result?.id).toBe('task-2')

      // Verify it was cached
      const cachedResult = await cacheRead('tasks', 'task-2', 'tasks/user-1/tasks')
      expect(cachedResult).toEqual(result)
    })

    it('should return null when document not found in Firestore', async () => {
      // Arrange
      const { getDoc } = await import('firebase/firestore')
      vi.mocked(getDoc).mockResolvedValue({
        exists: () => false
      } as any)

      // Act
      const result = await cacheRead('tasks', 'nonexistent', 'tasks/user-1/tasks')

      // Assert
      expect(result).toBeNull()
    })
  })

  describe('cacheWrite', () => {
    it('should write to cache immediately', async () => {
      // Arrange
      const noteData: NoteCache = {
        id: 'note-1',
        userId: 'user-1',
        title: 'Test Note',
        content: 'Note content',
        tags: ['test', 'important'],
        colorMarker: '#ff0000',
        timestamp: Date.now()
      }

      // Act
      await cacheWrite('notes', noteData, 'notes/user-1/notes')

      // Assert - verify it's in cache
      const cached = await cacheRead('notes', 'note-1', 'notes/user-1/notes')
      expect(cached).toEqual(noteData)
    })

    it('should queue operation for Firestore sync', async () => {
      // Arrange
      const { setDoc } = await import('firebase/firestore')
      const taskData: TaskCache = {
        id: 'task-3',
        userId: 'user-1',
        title: 'Queued Task',
        description: 'Should be queued',
        estimatedTime: 20,
        deadline: Date.now() + 86400000,
        difficulty: 2,
        status: 'pending',
        priority: 3,
        createdAt: Date.now()
      }

      // Act
      await cacheWrite('tasks', taskData, 'tasks/user-1/tasks')

      // Assert - operation was queued and synced (when online, it syncs immediately and removes from queue)
      expect(setDoc).toHaveBeenCalled()
      
      // Verify the data is in cache
      const cached = await cacheRead('tasks', 'task-3', 'tasks/user-1/tasks')
      expect(cached).toEqual(taskData)
    })

    it('should attempt immediate sync when online', async () => {
      // Arrange
      const { setDoc } = await import('firebase/firestore')
      const taskData: TaskCache = {
        id: 'task-4',
        userId: 'user-1',
        title: 'Sync Task',
        description: 'Should sync immediately',
        estimatedTime: 15,
        deadline: Date.now() + 86400000,
        difficulty: 1,
        status: 'pending',
        priority: 2,
        createdAt: Date.now()
      }

      // Act
      await cacheWrite('tasks', taskData, 'tasks/user-1/tasks')

      // Assert - setDoc should have been called
      expect(setDoc).toHaveBeenCalled()
    })

    it('should not sync immediately when offline', async () => {
      // Arrange
      Object.defineProperty(navigator, 'onLine', { value: false })
      const { setDoc } = await import('firebase/firestore')
      const taskData: TaskCache = {
        id: 'task-5',
        userId: 'user-1',
        title: 'Offline Task',
        description: 'Should not sync',
        estimatedTime: 25,
        deadline: Date.now() + 86400000,
        difficulty: 3,
        status: 'pending',
        priority: 4,
        createdAt: Date.now()
      }

      // Act
      await cacheWrite('tasks', taskData, 'tasks/user-1/tasks')

      // Assert - setDoc should not have been called
      expect(setDoc).not.toHaveBeenCalled()

      // But should be in sync queue
      const db = await import('./indexeddb').then(m => m.getDB())
      const syncItems = await db.getAll('syncQueue')
      const syncItem = syncItems.find(item => item.documentId === 'task-5')
      expect(syncItem).toBeTruthy()
    })
  })

  describe('cacheDelete', () => {
    it('should delete from cache', async () => {
      // Arrange
      const taskData: TaskCache = {
        id: 'task-6',
        userId: 'user-1',
        title: 'To Delete',
        description: 'Will be deleted',
        estimatedTime: 10,
        deadline: Date.now() + 86400000,
        difficulty: 1,
        status: 'pending',
        priority: 1,
        createdAt: Date.now()
      }

      await cacheWrite('tasks', taskData, 'tasks/user-1/tasks')

      // Act
      await cacheDelete('tasks', 'task-6', 'tasks/user-1/tasks')

      // Assert
      const result = await cacheRead('tasks', 'task-6', 'tasks/user-1/tasks')
      expect(result).toBeNull()
    })

    it('should queue delete operation for sync', async () => {
      // Arrange
      const { deleteDoc } = await import('firebase/firestore')
      const taskData: TaskCache = {
        id: 'task-7',
        userId: 'user-1',
        title: 'To Delete and Sync',
        description: 'Delete should be queued',
        estimatedTime: 10,
        deadline: Date.now() + 86400000,
        difficulty: 1,
        status: 'pending',
        priority: 1,
        createdAt: Date.now()
      }

      await cacheWrite('tasks', taskData, 'tasks/user-1/tasks')

      // Act
      await cacheDelete('tasks', 'task-7', 'tasks/user-1/tasks')

      // Assert - delete operation was queued and synced (when online, it syncs immediately)
      expect(deleteDoc).toHaveBeenCalled()
      
      // Verify it's deleted from cache
      const result = await cacheRead('tasks', 'task-7', 'tasks/user-1/tasks')
      expect(result).toBeNull()
    })

    it('should attempt immediate sync when online', async () => {
      // Arrange
      const { deleteDoc } = await import('firebase/firestore')
      const taskData: TaskCache = {
        id: 'task-8',
        userId: 'user-1',
        title: 'Delete Sync',
        description: 'Should sync delete',
        estimatedTime: 10,
        deadline: Date.now() + 86400000,
        difficulty: 1,
        status: 'pending',
        priority: 1,
        createdAt: Date.now()
      }

      await cacheWrite('tasks', taskData, 'tasks/user-1/tasks')
      vi.clearAllMocks()

      // Act
      await cacheDelete('tasks', 'task-8', 'tasks/user-1/tasks')

      // Assert
      expect(deleteDoc).toHaveBeenCalled()
    })
  })

  describe('cacheQuery', () => {
    it('should return cached results when available', async () => {
      // Arrange
      const tasks: TaskCache[] = [
        {
          id: 'task-9',
          userId: 'user-1',
          title: 'Task 9',
          description: 'Test',
          estimatedTime: 30,
          deadline: Date.now() + 86400000,
          difficulty: 3,
          status: 'pending',
          priority: 5,
          createdAt: Date.now()
        },
        {
          id: 'task-10',
          userId: 'user-1',
          title: 'Task 10',
          description: 'Test',
          estimatedTime: 20,
          deadline: Date.now() + 86400000,
          difficulty: 2,
          status: 'pending',
          priority: 4,
          createdAt: Date.now()
        }
      ]

      for (const task of tasks) {
        await cacheWrite('tasks', task, 'tasks/user-1/tasks')
      }

      // Act
      const results = await cacheQuery(
        'tasks',
        'by-userId',
        'user-1',
        'tasks/user-1/tasks'
      )

      // Assert
      expect(results.length).toBeGreaterThanOrEqual(2)
      expect(results.some(t => t.id === 'task-9')).toBe(true)
      expect(results.some(t => t.id === 'task-10')).toBe(true)
    })

    it('should return empty array when cache empty and offline', async () => {
      // Arrange
      Object.defineProperty(navigator, 'onLine', { value: false })

      // Act
      const results = await cacheQuery(
        'tasks',
        'by-userId',
        'user-2',
        'tasks/user-2/tasks'
      )

      // Assert
      expect(results).toEqual([])
    })

    it('should fetch from Firestore when cache empty and online', async () => {
      // Arrange
      const { getDocs } = await import('firebase/firestore')
      const mockDocs = [
        {
          id: 'task-11',
          data: () => ({
            userId: 'user-3',
            title: 'Firestore Task 11',
            description: 'From Firestore',
            estimatedTime: 40,
            deadline: { toMillis: () => Date.now() + 86400000 },
            difficulty: 4,
            status: 'pending',
            priority: 6,
            createdAt: { toMillis: () => Date.now() }
          })
        }
      ]

      vi.mocked(getDocs).mockResolvedValue({
        empty: false,
        docs: mockDocs
      } as any)

      // Act
      const results = await cacheQuery(
        'tasks',
        'by-userId',
        'user-3',
        'tasks/user-3/tasks'
      )

      // Assert
      expect(results.length).toBe(1)
      expect(results[0].id).toBe('task-11')
      expect(results[0].title).toBe('Firestore Task 11')

      // Verify it was cached
      const cachedResults = await cacheQuery(
        'tasks',
        'by-userId',
        'user-3',
        'tasks/user-3/tasks'
      )
      expect(cachedResults).toEqual(results)
    })
  })

  describe('processSyncQueue', () => {
    it('should process all queued operations when online', async () => {
      // Arrange
      const { setDoc, deleteDoc } = await import('firebase/firestore')

      // Create some operations
      const task1: TaskCache = {
        id: 'task-12',
        userId: 'user-1',
        title: 'Queued 1',
        description: 'Test',
        estimatedTime: 30,
        deadline: Date.now() + 86400000,
        difficulty: 3,
        status: 'pending',
        priority: 5,
        createdAt: Date.now()
      }

      const task2: TaskCache = {
        id: 'task-13',
        userId: 'user-1',
        title: 'Queued 2',
        description: 'Test',
        estimatedTime: 20,
        deadline: Date.now() + 86400000,
        difficulty: 2,
        status: 'pending',
        priority: 4,
        createdAt: Date.now()
      }

      // Write offline
      Object.defineProperty(navigator, 'onLine', { value: false })
      await cacheWrite('tasks', task1, 'tasks/user-1/tasks')
      await cacheWrite('tasks', task2, 'tasks/user-1/tasks')
      await cacheDelete('tasks', 'task-12', 'tasks/user-1/tasks')

      vi.clearAllMocks()

      // Act - go online and process queue
      Object.defineProperty(navigator, 'onLine', { value: true })
      await processSyncQueue()

      // Assert
      expect(setDoc).toHaveBeenCalled()
      expect(deleteDoc).toHaveBeenCalled()

      // Sync queue should be empty
      const db = await import('./indexeddb').then(m => m.getDB())
      const syncItems = await db.getAll('syncQueue')
      expect(syncItems.length).toBe(0)
    })

    it('should not process queue when offline', async () => {
      // Arrange
      Object.defineProperty(navigator, 'onLine', { value: false })
      const { setDoc } = await import('firebase/firestore')

      // Act
      await processSyncQueue()

      // Assert
      expect(setDoc).not.toHaveBeenCalled()
    })

    it('should handle sync failures with retry', async () => {
      // Arrange
      const { setDoc } = await import('firebase/firestore')
      vi.mocked(setDoc).mockRejectedValueOnce(new Error('Network error'))

      const task: TaskCache = {
        id: 'task-14',
        userId: 'user-1',
        title: 'Retry Task',
        description: 'Should retry',
        estimatedTime: 30,
        deadline: Date.now() + 86400000,
        difficulty: 3,
        status: 'pending',
        priority: 5,
        createdAt: Date.now()
      }

      Object.defineProperty(navigator, 'onLine', { value: false })
      await cacheWrite('tasks', task, 'tasks/user-1/tasks')

      vi.clearAllMocks()
      Object.defineProperty(navigator, 'onLine', { value: true })

      // Act
      await processSyncQueue()

      // Assert - item should still be in queue with incremented retry count
      const db = await import('./indexeddb').then(m => m.getDB())
      const syncItems = await db.getAll('syncQueue')
      const retryItem = syncItems.find(item => item.documentId === 'task-14')
      expect(retryItem).toBeTruthy()
      expect(retryItem?.retryCount).toBe(1)
    })
  })

  describe('setupSyncListeners', () => {
    it('should setup online/offline event listeners', () => {
      // Arrange
      const addEventListenerSpy = vi.spyOn(window, 'addEventListener')

      // Act
      setupSyncListeners()

      // Assert
      expect(addEventListenerSpy).toHaveBeenCalledWith('online', expect.any(Function))
      expect(addEventListenerSpy).toHaveBeenCalledWith('offline', expect.any(Function))
    })
  })
})
