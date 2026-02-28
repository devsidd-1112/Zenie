/**
 * IndexedDB Cache Layer - Public API
 * 
 * Export all public functions and types for use throughout the application.
 */

// Core database functions
export {
  initializeDB,
  getDB,
  closeDB,
  clearCache
} from './indexeddb'

// Type exports
export type {
  ZenieCacheSchema,
  TaskCache,
  NoteCache,
  DiaryEntryCache,
  AnalyticsCache,
  APEStateCache,
  SyncQueueItem
} from './indexeddb'

// Demo functions (for development/testing)
export {
  runIndexedDBDemo,
  cleanupDemo,
  verifyDatabaseStructure
} from './demo'
