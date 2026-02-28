/**
 * Unit tests for IndexedDB initialization and schema
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { initializeDB, getDB, closeDB, clearCache } from './indexeddb'
import type { TaskCache, NoteCache, DiaryEntryCache, AnalyticsCache, APEStateCache, SyncQueueItem } from './indexeddb'

describe('IndexedDB Initialization', () => {
  afterEach(async () => {
    await clearCache()
    closeDB()
  })

  it('should initialize database with correct name and version', async () => {
    const db = await initializeDB()
    
    expect(db.name).toBe('ZenieCache')
    expect(db.version).toBe(6)
  })

  it('should create all required object stores', async () => {
    const db = await initializeDB()
    
    const expectedStores = [
      'users',
      'tasks',
      'notes',
      'diaryEntries',
      'analytics',
      'apeState',
      'focusSessions',
      'appUsage',
      'nudges',
      'exams',
      'syncQueue'
    ]
    
    const actualStores = Array.from(db.objectStoreNames)
    
    for (const storeName of expectedStores) {
      expect(actualStores).toContain(storeName)
    }
  })

  it('should create indexes for tasks store', async () => {
    const db = await initializeDB()
    const tx = db.transaction('tasks', 'readonly')
    const store = tx.objectStore('tasks')
    
    expect(store.indexNames.contains('by-userId')).toBe(true)
    expect(store.indexNames.contains('by-status')).toBe(true)
    expect(store.indexNames.contains('by-userId-status')).toBe(true)
    
    await tx.done
  })

  it('should create indexes for notes store', async () => {
    const db = await initializeDB()
    const tx = db.transaction('notes', 'readonly')
    const store = tx.objectStore('notes')
    
    expect(store.indexNames.contains('by-userId')).toBe(true)
    expect(store.indexNames.contains('by-timestamp')).toBe(true)
    
    await tx.done
  })

  it('should create indexes for diaryEntries store', async () => {
    const db = await initializeDB()
    const tx = db.transaction('diaryEntries', 'readonly')
    const store = tx.objectStore('diaryEntries')
    
    expect(store.indexNames.contains('by-userId')).toBe(true)
    expect(store.indexNames.contains('by-date')).toBe(true)
    expect(store.indexNames.contains('by-userId-date')).toBe(true)
    
    await tx.done
  })

  it('should create indexes for analytics store', async () => {
    const db = await initializeDB()
    const tx = db.transaction('analytics', 'readonly')
    const store = tx.objectStore('analytics')
    
    expect(store.indexNames.contains('by-userId')).toBe(true)
    expect(store.indexNames.contains('by-date')).toBe(true)
    
    await tx.done
  })

  it('should create index for syncQueue store', async () => {
    const db = await initializeDB()
    const tx = db.transaction('syncQueue', 'readonly')
    const store = tx.objectStore('syncQueue')
    
    expect(store.indexNames.contains('by-timestamp')).toBe(true)
    
    await tx.done
  })

  it('should return same instance on multiple getDB calls', async () => {
    const db1 = await getDB()
    const db2 = await getDB()
    
    expect(db1).toBe(db2)
  })

  it('should allow storing and retrieving a task', async () => {
    const db = await getDB()
    
    const task: TaskCache = {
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
    
    await db.put('tasks', task)
    const retrieved = await db.get('tasks', 'task-1')
    
    expect(retrieved).toEqual(task)
  })

  it('should allow querying tasks by userId', async () => {
    const db = await getDB()
    
    const task1: TaskCache = {
      id: 'task-1',
      userId: 'user-1',
      title: 'Task 1',
      description: 'Description 1',
      estimatedTime: 30,
      deadline: Date.now(),
      difficulty: 3,
      status: 'pending',
      priority: 5,
      createdAt: Date.now()
    }
    
    const task2: TaskCache = {
      id: 'task-2',
      userId: 'user-1',
      title: 'Task 2',
      description: 'Description 2',
      estimatedTime: 45,
      deadline: Date.now(),
      difficulty: 4,
      status: 'completed',
      priority: 7,
      createdAt: Date.now()
    }
    
    const task3: TaskCache = {
      id: 'task-3',
      userId: 'user-2',
      title: 'Task 3',
      description: 'Description 3',
      estimatedTime: 20,
      deadline: Date.now(),
      difficulty: 2,
      status: 'pending',
      priority: 3,
      createdAt: Date.now()
    }
    
    await db.put('tasks', task1)
    await db.put('tasks', task2)
    await db.put('tasks', task3)
    
    const tx = db.transaction('tasks', 'readonly')
    const index = tx.objectStore('tasks').index('by-userId')
    const user1Tasks = await index.getAll('user-1')
    
    expect(user1Tasks).toHaveLength(2)
    expect(user1Tasks.map(t => t.id)).toContain('task-1')
    expect(user1Tasks.map(t => t.id)).toContain('task-2')
  })

  it('should allow storing and retrieving APE state', async () => {
    const db = await getDB()
    
    const apeState: APEStateCache = {
      userId: 'user-1',
      tone: 'motivational',
      colorScheme: 'softYellow',
      nudgeIntensity: 3,
      recommendedTaskSize: 'normal',
      uiDensity: 'default',
      focusDifficulty: 'easy',
      notificationStyle: 'soft',
      lastEvaluated: Date.now()
    }
    
    await db.put('apeState', apeState)
    const retrieved = await db.get('apeState', 'user-1')
    
    expect(retrieved).toEqual(apeState)
  })

  it('should allow storing sync queue items', async () => {
    const db = await getDB()
    
    const syncItem: SyncQueueItem = {
      id: 'sync-1',
      collection: 'tasks',
      operation: 'create',
      documentId: 'task-1',
      data: { title: 'New Task' },
      timestamp: Date.now(),
      retryCount: 0
    }
    
    await db.put('syncQueue', syncItem)
    const retrieved = await db.get('syncQueue', 'sync-1')
    
    expect(retrieved).toEqual(syncItem)
  })

  it('should clear cache for specific user', async () => {
    const db = await getDB()
    
    const task1: TaskCache = {
      id: 'task-1',
      userId: 'user-1',
      title: 'Task 1',
      description: 'Description',
      estimatedTime: 30,
      deadline: Date.now(),
      difficulty: 3,
      status: 'pending',
      priority: 5,
      createdAt: Date.now()
    }
    
    const task2: TaskCache = {
      id: 'task-2',
      userId: 'user-2',
      title: 'Task 2',
      description: 'Description',
      estimatedTime: 30,
      deadline: Date.now(),
      difficulty: 3,
      status: 'pending',
      priority: 5,
      createdAt: Date.now()
    }
    
    await db.put('tasks', task1)
    await db.put('tasks', task2)
    
    await clearCache('user-1')
    
    const retrieved1 = await db.get('tasks', 'task-1')
    const retrieved2 = await db.get('tasks', 'task-2')
    
    expect(retrieved1).toBeUndefined()
    expect(retrieved2).toEqual(task2)
  })

  it('should clear all cache data', async () => {
    const db = await getDB()
    
    const task: TaskCache = {
      id: 'task-1',
      userId: 'user-1',
      title: 'Task',
      description: 'Description',
      estimatedTime: 30,
      deadline: Date.now(),
      difficulty: 3,
      status: 'pending',
      priority: 5,
      createdAt: Date.now()
    }
    
    const note: NoteCache = {
      id: 'note-1',
      userId: 'user-1',
      title: 'Note',
      content: 'Content',
      tags: ['tag1'],
      colorMarker: '#fff',
      timestamp: Date.now()
    }
    
    await db.put('tasks', task)
    await db.put('notes', note)
    
    await clearCache()
    
    const retrievedTask = await db.get('tasks', 'task-1')
    const retrievedNote = await db.get('notes', 'note-1')
    
    expect(retrievedTask).toBeUndefined()
    expect(retrievedNote).toBeUndefined()
  })
})
