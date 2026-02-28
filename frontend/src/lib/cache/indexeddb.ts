/**
 * IndexedDB Cache Layer for Zenie App
 * 
 * Provides offline-first architecture with local data persistence
 * and sync queue for Firestore synchronization.
 * 
 * Database: ZenieCache
 * Stores: tasks, notes, diaryEntries, analytics, apeState, syncQueue
 */

import { openDB, DBSchema, IDBPDatabase } from 'idb'

// Database version
const DB_VERSION = 6
const DB_NAME = 'ZenieCache'

/**
 * Database Schema Definition
 */
interface ZenieCacheSchema extends DBSchema {
  users: {
    key: string // userId
    value: {
      id: string
      uid: string
      name: string
      avatar: string
      bio: string
      createdAt: number // timestamp
    }
  }

  tasks: {
    key: string // taskId
    value: {
      id: string
      userId: string
      title: string
      description: string
      estimatedTime: number
      deadline: number // timestamp
      difficulty: number
      status: 'pending' | 'in-progress' | 'completed' | 'archived'
      priority: number
      parentTaskId?: string
      createdAt: number // timestamp
      completedAt?: number // timestamp
    }
    indexes: {
      'by-userId': string
      'by-status': string
      'by-userId-status': [string, string]
    }
  }

  notes: {
    key: string // noteId
    value: {
      id: string
      userId: string
      title: string
      content: string
      tags: string[]
      colorMarker: string
      timestamp: number
    }
    indexes: {
      'by-userId': string
      'by-timestamp': number
    }
  }

  diaryEntries: {
    key: string // entryId
    value: {
      id: string
      userId: string
      date: number // timestamp
      content: string
      sentiment: number
      moodScore: number
      tags: string[]
    }
    indexes: {
      'by-userId': string
      'by-date': number
      'by-userId-date': [string, number]
    }
  }

  analytics: {
    key: string // date string (YYYY-MM-DD)
    value: {
      date: number // timestamp
      userId: string
      totalScreenTime: number
      socialAppTime: number
      gamingTime: number
      studyAppTime: number
      focusTime: number
      unlockCount: number
      distractions: number
      productivityScore: number
    }
    indexes: {
      'by-userId': string
      'by-date': number
    }
  }

  apeState: {
    key: string // userId
    value: {
      userId: string
      tone: 'gentle' | 'motivational' | 'funny' | 'savage' | 'serious'
      colorScheme: 'coolBlue' | 'softYellow' | 'tealPurple' | 'amberAlert' | 'nightTheme' | 'morningTheme'
      nudgeIntensity: 1 | 2 | 3 | 4 | 5
      recommendedTaskSize: 'micro' | 'normal' | 'large'
      uiDensity: 'minimal' | 'default'
      focusDifficulty: 'easy' | 'strict'
      notificationStyle: 'soft' | 'aggressive'
      lastEvaluated: number // timestamp
    }
  }

  focusSessions: {
    key: string // sessionId
    value: {
      id: string
      userId: string
      startTime: number // timestamp
      endTime?: number // timestamp
      duration: number // minutes
      distractions: number
      distractionTime: number // minutes
      accuracy: number // percentage
      type: 'pomodoro' | 'custom'
      workDuration: number // minutes
      breakDuration: number // minutes
      phase: 'work' | 'break' | 'long-break'
      cycleCount: number
    }
    indexes: {
      'by-userId': string
      'by-startTime': number
      'by-userId-startTime': [string, number]
    }
  }

  appUsage: {
    key: string // usageId
    value: {
      id: string
      userId: string
      appName: string
      category: 'social' | 'games' | 'edu' | 'comm' | 'other'
      startTime: number // timestamp
      endTime?: number // timestamp
      duration: number // minutes
    }
    indexes: {
      'by-userId': string
      'by-startTime': number
      'by-userId-startTime': [string, number]
    }
  }

  nudges: {
    key: string // nudgeId
    value: {
      id: string
      userId: string
      appName: string
      message: string
      tone: 'gentle' | 'motivational' | 'funny' | 'savage' | 'serious'
      timestamp: number // timestamp
      userResponse: 'dismissed' | 'accepted' | null
      ruleTriggered: string
    }
    indexes: {
      'by-userId': string
      'by-timestamp': number
      'by-userId-timestamp': [string, number]
    }
  }

  exams: {
    key: string // examId
    value: {
      id: string
      userId: string
      name: string
      date: number // timestamp
      syllabusUnits: string[]
      revisionSchedule: Array<{
        date: number // timestamp
        units: string[]
        completed: boolean
      }>
      pyqs: string[]
      mockTests: Array<{
        id: string
        name: string
        score?: number
        completedAt?: number // timestamp
      }>
    }
    indexes: {
      'by-userId': string
      'by-date': number
      'by-userId-date': [string, number]
    }
  }

  subjects: {
    key: string // subjectId
    value: {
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
    indexes: {
      'by-userId': string
    }
  }

  syncQueue: {
    key: string // operationId (auto-generated)
    value: {
      id: string
      collection: string
      operation: 'create' | 'update' | 'delete'
      documentId: string
      data: any
      timestamp: number
      retryCount: number
    }
    indexes: {
      'by-timestamp': number
    }
  }
}

/**
 * Database instance (singleton)
 */
let dbInstance: IDBPDatabase<ZenieCacheSchema> | null = null

/**
 * Initialize the IndexedDB database with schema and indexes
 * 
 * @returns Promise<IDBPDatabase<ZenieCacheSchema>>
 */
export async function initializeDB(): Promise<IDBPDatabase<ZenieCacheSchema>> {
  if (dbInstance) {
    return dbInstance
  }

  dbInstance = await openDB<ZenieCacheSchema>(DB_NAME, DB_VERSION, {
    upgrade(db, oldVersion, newVersion, transaction) {
      console.log(`Upgrading IndexedDB from version ${oldVersion} to ${newVersion}`)

      // Create users store
      if (!db.objectStoreNames.contains('users')) {
        db.createObjectStore('users', { keyPath: 'uid' })
        console.log('Created users store')
      }

      // Create tasks store
      if (!db.objectStoreNames.contains('tasks')) {
        const tasksStore = db.createObjectStore('tasks', { keyPath: 'id' })
        tasksStore.createIndex('by-userId', 'userId', { unique: false })
        tasksStore.createIndex('by-status', 'status', { unique: false })
        tasksStore.createIndex('by-userId-status', ['userId', 'status'], { unique: false })
        console.log('Created tasks store with indexes')
      }

      // Create notes store
      if (!db.objectStoreNames.contains('notes')) {
        const notesStore = db.createObjectStore('notes', { keyPath: 'id' })
        notesStore.createIndex('by-userId', 'userId', { unique: false })
        notesStore.createIndex('by-timestamp', 'timestamp', { unique: false })
        console.log('Created notes store with indexes')
      }

      // Create diaryEntries store
      if (!db.objectStoreNames.contains('diaryEntries')) {
        const diaryStore = db.createObjectStore('diaryEntries', { keyPath: 'id' })
        diaryStore.createIndex('by-userId', 'userId', { unique: false })
        diaryStore.createIndex('by-date', 'date', { unique: false })
        diaryStore.createIndex('by-userId-date', ['userId', 'date'], { unique: false })
        console.log('Created diaryEntries store with indexes')
      }

      // Create analytics store
      if (!db.objectStoreNames.contains('analytics')) {
        const analyticsStore = db.createObjectStore('analytics', { keyPath: 'date' })
        analyticsStore.createIndex('by-userId', 'userId', { unique: false })
        analyticsStore.createIndex('by-date', 'date', { unique: false })
        console.log('Created analytics store with indexes')
      }

      // Create apeState store
      if (!db.objectStoreNames.contains('apeState')) {
        db.createObjectStore('apeState', { keyPath: 'userId' })
        console.log('Created apeState store')
      }

      // Create focusSessions store
      if (!db.objectStoreNames.contains('focusSessions')) {
        const focusStore = db.createObjectStore('focusSessions', { keyPath: 'id' })
        focusStore.createIndex('by-userId', 'userId', { unique: false })
        focusStore.createIndex('by-startTime', 'startTime', { unique: false })
        focusStore.createIndex('by-userId-startTime', ['userId', 'startTime'], { unique: false })
        console.log('Created focusSessions store with indexes')
      }

      // Create appUsage store
      if (!db.objectStoreNames.contains('appUsage')) {
        const appUsageStore = db.createObjectStore('appUsage', { keyPath: 'id' })
        appUsageStore.createIndex('by-userId', 'userId', { unique: false })
        appUsageStore.createIndex('by-startTime', 'startTime', { unique: false })
        appUsageStore.createIndex('by-userId-startTime', ['userId', 'startTime'], { unique: false })
        console.log('Created appUsage store with indexes')
      }

      // Create nudges store
      if (!db.objectStoreNames.contains('nudges')) {
        const nudgesStore = db.createObjectStore('nudges', { keyPath: 'id' })
        nudgesStore.createIndex('by-userId', 'userId', { unique: false })
        nudgesStore.createIndex('by-timestamp', 'timestamp', { unique: false })
        nudgesStore.createIndex('by-userId-timestamp', ['userId', 'timestamp'], { unique: false })
        console.log('Created nudges store with indexes')
      }

      // Create exams store
      if (!db.objectStoreNames.contains('exams')) {
        const examsStore = db.createObjectStore('exams', { keyPath: 'id' })
        examsStore.createIndex('by-userId', 'userId', { unique: false })
        examsStore.createIndex('by-date', 'date', { unique: false })
        examsStore.createIndex('by-userId-date', ['userId', 'date'], { unique: false })
        console.log('Created exams store with indexes')
      }

      // Create subjects store
      if (!db.objectStoreNames.contains('subjects')) {
        const subjectsStore = db.createObjectStore('subjects', { keyPath: 'id' })
        subjectsStore.createIndex('by-userId', 'userId', { unique: false })
        console.log('Created subjects store with indexes')
      }

      // Create syncQueue store
      if (!db.objectStoreNames.contains('syncQueue')) {
        const syncQueueStore = db.createObjectStore('syncQueue', { 
          keyPath: 'id',
          autoIncrement: false 
        })
        syncQueueStore.createIndex('by-timestamp', 'timestamp', { unique: false })
        console.log('Created syncQueue store with indexes')
      }
    },
    blocked() {
      console.warn('IndexedDB upgrade blocked by another tab')
    },
    blocking() {
      console.warn('This tab is blocking IndexedDB upgrade')
    },
    terminated() {
      console.error('IndexedDB connection terminated unexpectedly')
      dbInstance = null
    }
  })

  console.log('IndexedDB initialized successfully')
  return dbInstance
}

/**
 * Get the database instance (initializes if not already done)
 * 
 * @returns Promise<IDBPDatabase<ZenieCacheSchema>>
 */
export async function getDB(): Promise<IDBPDatabase<ZenieCacheSchema>> {
  if (!dbInstance) {
    return await initializeDB()
  }
  return dbInstance
}

/**
 * Close the database connection
 */
export function closeDB(): void {
  if (dbInstance) {
    dbInstance.close()
    dbInstance = null
    console.log('IndexedDB connection closed')
  }
}

/**
 * Clear all data from the database (useful for logout or testing)
 * 
 * @param userId - Optional userId to clear only specific user's data
 */
export async function clearCache(userId?: string): Promise<void> {
  const db = await getDB()

  if (userId) {
    // Clear only data for specific user
    const stores: (keyof ZenieCacheSchema)[] = [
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
      'subjects'
    ]

    for (const storeName of stores) {
      const tx = db.transaction(storeName, 'readwrite')
      const store = tx.objectStore(storeName)

      if (storeName === 'apeState' || storeName === 'users') {
        // apeState and users use userId as key
        await store.delete(userId)
      } else {
        // Other stores have userId index
        const index = store.index('by-userId')
        const keys = await index.getAllKeys(userId)
        for (const key of keys) {
          await store.delete(key)
        }
      }

      await tx.done
    }

    console.log(`Cleared cache for user: ${userId}`)
  } else {
    // Clear all data
    const stores: (keyof ZenieCacheSchema)[] = [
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
      'subjects',
      'syncQueue'
    ]

    for (const storeName of stores) {
      const tx = db.transaction(storeName, 'readwrite')
      await tx.objectStore(storeName).clear()
      await tx.done
    }

    console.log('Cleared all cache data')
  }
}

/**
 * Export database schema types for use in other modules
 */
export type { ZenieCacheSchema }
export type UserCache = ZenieCacheSchema['users']['value']
export type TaskCache = ZenieCacheSchema['tasks']['value']
export type NoteCache = ZenieCacheSchema['notes']['value']
export type DiaryEntryCache = ZenieCacheSchema['diaryEntries']['value']
export type AnalyticsCache = ZenieCacheSchema['analytics']['value']
export type APEStateCache = ZenieCacheSchema['apeState']['value']
export type FocusSessionCache = ZenieCacheSchema['focusSessions']['value']
export type AppUsageCache = ZenieCacheSchema['appUsage']['value']
export type NudgeCache = ZenieCacheSchema['nudges']['value']
export type ExamCache = ZenieCacheSchema['exams']['value']
export type SubjectCache = ZenieCacheSchema['subjects']['value']
export type SyncQueueItem = ZenieCacheSchema['syncQueue']['value']
