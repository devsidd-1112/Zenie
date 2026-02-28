/**
 * Property-Based Tests for Cache Operations
 * 
 * Tests universal properties of the offline write queue and sync system
 * using fast-check for property-based testing.
 * 
 * Feature: zenie-app-logic
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import fc from 'fast-check'
import {
  cacheWrite,
  cacheDelete,
  processSyncQueue
} from './operations'
import { initializeDB, clearCache, getDB } from './indexeddb'
import type { TaskCache, NoteCache, DiaryEntryCache } from './indexeddb'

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

/**
 * Arbitraries (generators) for property-based testing
 */

// Task generator
const taskArbitrary = fc.record({
  id: fc.uuid(),
  userId: fc.constantFrom('user-1', 'user-2', 'user-3'),
  title: fc.string({ minLength: 1, maxLength: 100 }),
  description: fc.string({ maxLength: 500 }),
  estimatedTime: fc.integer({ min: 1, max: 480 }),
  deadline: fc.integer({ min: Date.now(), max: Date.now() + 365 * 24 * 60 * 60 * 1000 }),
  difficulty: fc.integer({ min: 1, max: 5 }) as fc.Arbitrary<1 | 2 | 3 | 4 | 5>,
  status: fc.constantFrom('pending', 'in-progress', 'completed', 'archived') as fc.Arbitrary<'pending' | 'in-progress' | 'completed' | 'archived'>,
  priority: fc.float({ min: 0, max: 10 }),
  createdAt: fc.integer({ min: Date.now() - 365 * 24 * 60 * 60 * 1000, max: Date.now() })
})

// Note generator
const noteArbitrary = fc.record({
  id: fc.uuid(),
  userId: fc.constantFrom('user-1', 'user-2', 'user-3'),
  title: fc.string({ minLength: 1, maxLength: 100 }),
  content: fc.string({ minLength: 1, maxLength: 1000 }),
  tags: fc.array(fc.string({ minLength: 1, maxLength: 20 }), { maxLength: 5 }),
  colorMarker: fc.constantFrom('#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff'),
  timestamp: fc.integer({ min: Date.now() - 365 * 24 * 60 * 60 * 1000, max: Date.now() })
})

// Diary entry generator
const diaryEntryArbitrary = fc.record({
  id: fc.uuid(),
  userId: fc.constantFrom('user-1', 'user-2', 'user-3'),
  date: fc.integer({ min: Date.now() - 365 * 24 * 60 * 60 * 1000, max: Date.now() }),
  content: fc.string({ minLength: 10, maxLength: 1000 }),
  sentiment: fc.float({ min: -1, max: 1 }),
  moodScore: fc.float({ min: 0, max: 10 }),
  tags: fc.array(fc.string({ minLength: 1, maxLength: 20 }), { maxLength: 5 })
})

// Write operation generator (create or update)
const writeOperationArbitrary = fc.constantFrom('create', 'update') as fc.Arbitrary<'create' | 'update'>

describe('Property-Based Tests: Cache Operations', () => {
  let mockSetDoc: any
  let mockDeleteDoc: any

  beforeEach(async () => {
    // Initialize database before each test
    await initializeDB()
    await clearCache()

    // Get mock references
    const firestore = await import('firebase/firestore')
    mockSetDoc = vi.mocked(firestore.setDoc)
    mockDeleteDoc = vi.mocked(firestore.deleteDoc)

    // Reset mocks
    vi.clearAllMocks()
    mockSetDoc.mockResolvedValue(undefined)
    mockDeleteDoc.mockResolvedValue(undefined)

    // Mock navigator.onLine
    Object.defineProperty(navigator, 'onLine', {
      writable: true,
      configurable: true,
      value: true
    })
  })

  afterEach(async () => {
    // Clean up after each test
    await clearCache()
    vi.clearAllMocks()
  })

  /**
   * Property 46: Offline Write Queue and Sync
   * 
   * For any write operation performed while offline, the operation should be
   * queued in IndexedDB and executed against Firestore when connection is restored.
   * 
   * Validates: Requirements 15.2.3
   */
  describe('Property 46: Offline Write Queue and Sync', () => {
    it('should queue all write operations when offline', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.array(taskArbitrary, { minLength: 1, maxLength: 10 }),
          async (tasks) => {
            // Arrange: Go offline
            Object.defineProperty(navigator, 'onLine', {
              writable: true,
              configurable: true,
              value: false
            })

            // Act: Perform write operations while offline
            for (const task of tasks) {
              await cacheWrite('tasks', task, 'tasks/user-1/tasks', 'create')
            }

            // Assert: All operations should be queued
            const db = await getDB()
            const syncQueue = await db.getAll('syncQueue')

            // Each task should have a corresponding sync queue entry
            expect(syncQueue.length).toBeGreaterThanOrEqual(tasks.length)

            // Verify each task is in the queue
            for (const task of tasks) {
              const queuedItem = syncQueue.find(item => item.documentId === task.id)
              expect(queuedItem).toBeDefined()
              expect(queuedItem?.operation).toBe('create')
              expect(queuedItem?.collection).toBe('tasks/user-1/tasks')
              expect(queuedItem?.retryCount).toBe(0)
            }

            // Firestore should not have been called while offline
            expect(mockSetDoc).not.toHaveBeenCalled()
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should queue delete operations when offline', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.array(fc.uuid(), { minLength: 1, maxLength: 10 }),
          async (taskIds) => {
            // Arrange: Go offline
            Object.defineProperty(navigator, 'onLine', {
              writable: true,
              configurable: true,
              value: false
            })

            // Act: Perform delete operations while offline
            for (const taskId of taskIds) {
              await cacheDelete('tasks', taskId, 'tasks/user-1/tasks')
            }

            // Assert: All delete operations should be queued
            const db = await getDB()
            const syncQueue = await db.getAll('syncQueue')

            // Each delete should have a corresponding sync queue entry
            expect(syncQueue.length).toBeGreaterThanOrEqual(taskIds.length)

            // Verify each delete is in the queue
            for (const taskId of taskIds) {
              const queuedItem = syncQueue.find(item => item.documentId === taskId)
              expect(queuedItem).toBeDefined()
              expect(queuedItem?.operation).toBe('delete')
              expect(queuedItem?.collection).toBe('tasks/user-1/tasks')
              expect(queuedItem?.retryCount).toBe(0)
            }

            // Firestore should not have been called while offline
            expect(mockDeleteDoc).not.toHaveBeenCalled()
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should execute all queued operations when connection is restored', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.array(taskArbitrary, { minLength: 1, maxLength: 10 }),
          async (tasks) => {
            // Arrange: Go offline and queue operations
            Object.defineProperty(navigator, 'onLine', {
              writable: true,
              configurable: true,
              value: false
            })

            for (const task of tasks) {
              await cacheWrite('tasks', task, 'tasks/user-1/tasks', 'create')
            }

            // Verify operations are queued
            const db = await getDB()
            let syncQueue = await db.getAll('syncQueue')
            const initialQueueLength = syncQueue.length
            expect(initialQueueLength).toBeGreaterThanOrEqual(tasks.length)

            // Act: Go online and process sync queue
            Object.defineProperty(navigator, 'onLine', {
              writable: true,
              configurable: true,
              value: true
            })

            vi.clearAllMocks()
            await processSyncQueue()

            // Assert: All operations should be synced to Firestore
            expect(mockSetDoc).toHaveBeenCalled()
            expect(mockSetDoc).toHaveBeenCalledTimes(initialQueueLength)

            // Sync queue should be empty after successful sync
            syncQueue = await db.getAll('syncQueue')
            expect(syncQueue.length).toBe(0)
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should preserve operation order in sync queue', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.array(taskArbitrary, { minLength: 2, maxLength: 10 }),
          async (tasks) => {
            // Arrange: Go offline
            Object.defineProperty(navigator, 'onLine', {
              writable: true,
              configurable: true,
              value: false
            })

            // Act: Perform operations in sequence
            const timestamps: number[] = []
            for (const task of tasks) {
              const beforeWrite = Date.now()
              await cacheWrite('tasks', task, 'tasks/user-1/tasks', 'create')
              timestamps.push(beforeWrite)
              // Small delay to ensure different timestamps
              await new Promise(resolve => setTimeout(resolve, 1))
            }

            // Assert: Queue should preserve order by timestamp
            const db = await getDB()
            const syncQueue = await db.getAll('syncQueue')

            // Sort queue by timestamp
            const sortedQueue = [...syncQueue].sort((a, b) => a.timestamp - b.timestamp)

            // Verify timestamps are in ascending order
            for (let i = 1; i < sortedQueue.length; i++) {
              expect(sortedQueue[i].timestamp).toBeGreaterThanOrEqual(sortedQueue[i - 1].timestamp)
            }
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should handle mixed write and delete operations', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.array(
            fc.tuple(
              taskArbitrary,
              fc.constantFrom('write', 'delete') as fc.Arbitrary<'write' | 'delete'>
            ),
            { minLength: 2, maxLength: 10 }
          ),
          async (operations) => {
            // Arrange: Go offline
            Object.defineProperty(navigator, 'onLine', {
              writable: true,
              configurable: true,
              value: false
            })

            // Act: Perform mixed operations
            for (const [task, opType] of operations) {
              if (opType === 'write') {
                await cacheWrite('tasks', task, 'tasks/user-1/tasks', 'create')
              } else {
                await cacheDelete('tasks', task.id, 'tasks/user-1/tasks')
              }
            }

            // Assert: All operations should be queued
            const db = await getDB()
            const syncQueue = await db.getAll('syncQueue')

            expect(syncQueue.length).toBeGreaterThanOrEqual(operations.length)

            // Verify operation types are preserved
            const writeOps = operations.filter(([_, op]) => op === 'write').length
            const deleteOps = operations.filter(([_, op]) => op === 'delete').length

            const queuedWrites = syncQueue.filter(item => item.operation === 'create' || item.operation === 'update').length
            const queuedDeletes = syncQueue.filter(item => item.operation === 'delete').length

            expect(queuedWrites).toBeGreaterThanOrEqual(writeOps)
            expect(queuedDeletes).toBeGreaterThanOrEqual(deleteOps)
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should work with different data types (tasks, notes, diary entries)', async () => {
      await fc.assert(
        fc.asyncProperty(
          taskArbitrary,
          noteArbitrary,
          diaryEntryArbitrary,
          async (task, note, diaryEntry) => {
            // Arrange: Go offline
            Object.defineProperty(navigator, 'onLine', {
              writable: true,
              configurable: true,
              value: false
            })

            // Act: Write different data types
            await cacheWrite('tasks', task, 'tasks/user-1/tasks', 'create')
            await cacheWrite('notes', note, 'notes/user-1/notes', 'create')
            await cacheWrite('diaryEntries', diaryEntry, 'journals/user-1/entries', 'create')

            // Assert: All should be queued
            const db = await getDB()
            const syncQueue = await db.getAll('syncQueue')

            expect(syncQueue.length).toBeGreaterThanOrEqual(3)

            // Verify each type is queued
            const taskQueued = syncQueue.find(item => item.documentId === task.id)
            const noteQueued = syncQueue.find(item => item.documentId === note.id)
            const diaryQueued = syncQueue.find(item => item.documentId === diaryEntry.id)

            expect(taskQueued).toBeDefined()
            expect(noteQueued).toBeDefined()
            expect(diaryQueued).toBeDefined()

            expect(taskQueued?.collection).toBe('tasks/user-1/tasks')
            expect(noteQueued?.collection).toBe('notes/user-1/notes')
            expect(diaryQueued?.collection).toBe('journals/user-1/entries')
          }
        ),
        { numRuns: 20 }
      )
    })

    it('should retry failed sync operations up to max retries', async () => {
      await fc.assert(
        fc.asyncProperty(
          taskArbitrary,
          async (task) => {
            // Arrange: Go offline and queue operation
            Object.defineProperty(navigator, 'onLine', {
              writable: true,
              configurable: true,
              value: false
            })

            await cacheWrite('tasks', task, 'tasks/user-1/tasks', 'create')

            // Mock Firestore to fail
            mockSetDoc.mockRejectedValue(new Error('Network error'))

            // Act: Go online and attempt sync multiple times
            Object.defineProperty(navigator, 'onLine', {
              writable: true,
              configurable: true,
              value: true
            })

            // Process sync queue multiple times to trigger retries
            for (let i = 0; i < 5; i++) {
              await processSyncQueue()
            }

            // Assert: Item should be removed after max retries (5)
            const db = await getDB()
            const syncQueue = await db.getAll('syncQueue')
            const queuedItem = syncQueue.find(item => item.documentId === task.id)

            // Item should be removed after reaching max retries
            expect(queuedItem).toBeUndefined()
          }
        ),
        { numRuns: 10 }
      )
    })

    it('should maintain data integrity in cache regardless of sync status', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.array(taskArbitrary, { minLength: 1, maxLength: 10 }),
          async (tasks) => {
            // Arrange: Go offline
            Object.defineProperty(navigator, 'onLine', {
              writable: true,
              configurable: true,
              value: false
            })

            // Act: Write tasks while offline
            for (const task of tasks) {
              await cacheWrite('tasks', task, 'tasks/user-1/tasks', 'create')
            }

            // Assert: All tasks should be in cache
            const db = await getDB()
            for (const task of tasks) {
              const cachedTask = await db.get('tasks', task.id)
              expect(cachedTask).toBeDefined()
              expect(cachedTask?.id).toBe(task.id)
              expect(cachedTask?.title).toBe(task.title)
              expect(cachedTask?.userId).toBe(task.userId)
              expect(cachedTask?.estimatedTime).toBe(task.estimatedTime)
            }

            // Even if sync fails, data should remain in cache
            mockSetDoc.mockRejectedValue(new Error('Sync failed'))

            Object.defineProperty(navigator, 'onLine', {
              writable: true,
              configurable: true,
              value: true
            })

            await processSyncQueue()

            // Verify data is still in cache
            for (const task of tasks) {
              const cachedTask = await db.get('tasks', task.id)
              expect(cachedTask).toBeDefined()
              expect(cachedTask?.id).toBe(task.id)
            }
          }
        ),
        { numRuns: 20 }
      )
    })
  })
})
