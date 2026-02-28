/**
 * Cache Operations for Zenie App
 * 
 * Implements cache-first read strategy with Firestore fallback
 * and write-through caching with sync queue for offline support.
 * 
 * Strategy:
 * - Read: Check IndexedDB first, fallback to Firestore if online
 * - Write: Write to IndexedDB immediately, queue for Firestore sync
 * - Delete: Delete from IndexedDB, queue for Firestore sync
 * - Query: Query IndexedDB first, fallback to Firestore if online
 */

import { getDB, ZenieCacheSchema, SyncQueueItem } from './indexeddb'
import { db } from '../../firebase.config'
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  getDocs,
  DocumentData,
  QueryConstraint
} from 'firebase/firestore'

/**
 * Store names that can be cached
 */
export type CacheStoreName = Exclude<keyof ZenieCacheSchema, 'syncQueue'>

/**
 * Check if the browser is online
 */
function isOnline(): boolean {
  return navigator.onLine
}

/**
 * Generate a unique ID for sync queue operations
 */
function generateSyncId(): string {
  return `sync_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

/**
 * Cache-first read operation
 * 
 * Reads from IndexedDB cache first. If not found and online,
 * fetches from Firestore and updates cache.
 * 
 * @param storeName - The cache store to read from
 * @param key - The document key/ID
 * @param firestorePath - Firestore collection path (e.g., 'tasks/userId/tasks')
 * @returns The cached or fetched data, or null if not found
 */
export async function cacheRead<T extends CacheStoreName>(
  storeName: T,
  key: string,
  firestorePath: string
): Promise<ZenieCacheSchema[T]['value'] | null> {
  try {
    const database = await getDB()

    // Step 1: Try to read from IndexedDB cache
    const cachedData = await database.get(storeName, key as any)

    if (cachedData) {
      console.log(`Cache hit for ${storeName}/${key}`)
      return cachedData as ZenieCacheSchema[T]['value']
    }

    // Step 2: Cache miss - try Firestore if online
    if (!isOnline()) {
      console.log(`Cache miss for ${storeName}/${key} and offline`)
      return null
    }

    console.log(`Cache miss for ${storeName}/${key}, fetching from Firestore`)

    // Fetch from Firestore
    const docRef = doc(db, firestorePath, key)
    const docSnap = await getDoc(docRef)

    if (!docSnap.exists()) {
      console.log(`Document not found in Firestore: ${firestorePath}/${key}`)
      return null
    }

    // Convert Firestore data to cache format
    const firestoreData = docSnap.data()
    const cacheData = convertFirestoreToCache(firestoreData, key)

    // Update cache with fetched data
    await database.put(storeName, cacheData as any)
    console.log(`Cached data from Firestore: ${storeName}/${key}`)

    return cacheData as ZenieCacheSchema[T]['value']
  } catch (error) {
    console.error(`Error in cacheRead for ${storeName}/${key}:`, error)
    return null
  }
}

/**
 * Write-through cache operation
 * 
 * Writes to IndexedDB immediately and queues the operation
 * for Firestore sync. If online, attempts immediate sync.
 * 
 * @param storeName - The cache store to write to
 * @param data - The data to write
 * @param firestorePath - Firestore collection path
 * @param operation - The operation type ('create' or 'update')
 */
export async function cacheWrite<T extends CacheStoreName>(
  storeName: T,
  data: ZenieCacheSchema[T]['value'],
  firestorePath: string,
  operation: 'create' | 'update' = 'create'
): Promise<void> {
  try {
    const database = await getDB()

    // Step 1: Write to IndexedDB immediately
    await database.put(storeName, data as any)
    console.log(`Written to cache: ${storeName}/${(data as any).id}`)

    // Step 2: Queue for Firestore sync
    const syncItem: SyncQueueItem = {
      id: generateSyncId(),
      collection: firestorePath,
      operation,
      documentId: (data as any).id,
      data: convertCacheToFirestore(data),
      timestamp: Date.now(),
      retryCount: 0
    }

    await database.put('syncQueue', syncItem)
    console.log(`Queued for sync: ${syncItem.id}`)

    // Step 3: If online, attempt immediate sync
    if (isOnline()) {
      await processSyncItem(syncItem)
    }
  } catch (error) {
    console.error(`Error in cacheWrite for ${storeName}:`, error)
    throw error
  }
}

/**
 * Delete from cache and queue for Firestore sync
 * 
 * @param storeName - The cache store to delete from
 * @param key - The document key/ID to delete
 * @param firestorePath - Firestore collection path
 */
export async function cacheDelete<T extends CacheStoreName>(
  storeName: T,
  key: string,
  firestorePath: string
): Promise<void> {
  try {
    const database = await getDB()

    // Step 1: Delete from IndexedDB
    await database.delete(storeName, key as any)
    console.log(`Deleted from cache: ${storeName}/${key}`)

    // Step 2: Queue for Firestore sync
    const syncItem: SyncQueueItem = {
      id: generateSyncId(),
      collection: firestorePath,
      operation: 'delete',
      documentId: key,
      data: null,
      timestamp: Date.now(),
      retryCount: 0
    }

    await database.put('syncQueue', syncItem)
    console.log(`Queued delete for sync: ${syncItem.id}`)

    // Step 3: If online, attempt immediate sync
    if (isOnline()) {
      await processSyncItem(syncItem)
    }
  } catch (error) {
    console.error(`Error in cacheDelete for ${storeName}/${key}:`, error)
    throw error
  }
}

/**
 * Query cache with Firestore fallback
 * 
 * Queries IndexedDB using an index. If cache is empty and online,
 * fetches from Firestore and populates cache.
 * 
 * @param storeName - The cache store to query
 * @param indexName - The index to use for querying
 * @param indexValue - The value to match in the index
 * @param firestorePath - Firestore collection path
 * @param firestoreConstraints - Firestore query constraints
 * @returns Array of matching documents
 */
export async function cacheQuery<T extends CacheStoreName>(
  storeName: T,
  indexName: string,
  indexValue: any,
  firestorePath: string,
  firestoreConstraints?: QueryConstraint[]
): Promise<ZenieCacheSchema[T]['value'][]> {
  try {
    const database = await getDB()

    // Step 1: Query IndexedDB cache
    const tx = database.transaction(storeName, 'readonly')
    const store = tx.objectStore(storeName)
    const index = store.index(indexName as any)

    const cachedResults = await index.getAll(indexValue)
    await tx.done

    if (cachedResults.length > 0) {
      console.log(`Cache query hit for ${storeName} (${indexName}=${indexValue}): ${cachedResults.length} results`)
      return cachedResults as ZenieCacheSchema[T]['value'][]
    }

    // Step 2: Cache miss - try Firestore if online
    if (!isOnline()) {
      console.log(`Cache query miss for ${storeName} and offline`)
      return []
    }

    console.log(`Cache query miss for ${storeName}, fetching from Firestore`)

    // Query Firestore
    const collectionRef = collection(db, firestorePath)
    const firestoreQuery = firestoreConstraints
      ? query(collectionRef, ...firestoreConstraints)
      : collectionRef

    const querySnapshot = await getDocs(firestoreQuery)

    if (querySnapshot.empty) {
      console.log(`No documents found in Firestore: ${firestorePath}`)
      return []
    }

    // Convert and cache results
    const results: ZenieCacheSchema[T]['value'][] = []

    for (const docSnap of querySnapshot.docs) {
      const firestoreData = docSnap.data()
      const cacheData = convertFirestoreToCache(firestoreData, docSnap.id)

      // Cache each result
      await database.put(storeName, cacheData as any)
      results.push(cacheData as ZenieCacheSchema[T]['value'])
    }

    console.log(`Cached ${results.length} documents from Firestore query`)
    return results
  } catch (error) {
    console.error(`Error in cacheQuery for ${storeName}:`, error)
    return []
  }
}

/**
 * Process a single sync queue item
 * 
 * Attempts to sync the operation to Firestore. On success,
 * removes the item from the queue. On failure, increments retry count.
 * 
 * @param syncItem - The sync queue item to process
 */
async function processSyncItem(syncItem: SyncQueueItem): Promise<void> {
  try {
    const docRef = doc(db, syncItem.collection, syncItem.documentId)

    switch (syncItem.operation) {
      case 'create':
      case 'update':
        if (syncItem.data) {
          await setDoc(docRef, syncItem.data, { merge: true })
          console.log(`Synced ${syncItem.operation} to Firestore: ${syncItem.collection}/${syncItem.documentId}`)
        }
        break

      case 'delete':
        await deleteDoc(docRef)
        console.log(`Synced delete to Firestore: ${syncItem.collection}/${syncItem.documentId}`)
        break
    }

    // Remove from sync queue on success
    const database = await getDB()
    await database.delete('syncQueue', syncItem.id)
    console.log(`Removed from sync queue: ${syncItem.id}`)
  } catch (error) {
    console.error(`Error syncing item ${syncItem.id}:`, error)

    // Increment retry count
    const database = await getDB()
    syncItem.retryCount++

    // Only retry up to 5 times
    if (syncItem.retryCount < 5) {
      await database.put('syncQueue', syncItem)
      console.log(`Retry count incremented for ${syncItem.id}: ${syncItem.retryCount}`)
    } else {
      console.error(`Max retries reached for ${syncItem.id}, removing from queue`)
      await database.delete('syncQueue', syncItem.id)
    }
  }
}

/**
 * Process all pending sync queue items
 * 
 * Should be called when the app comes online or on app startup.
 * Processes all queued operations in order of timestamp.
 */
export async function processSyncQueue(): Promise<void> {
  if (!isOnline()) {
    console.log('Offline, skipping sync queue processing')
    return
  }

  try {
    const database = await getDB()
    const tx = database.transaction('syncQueue', 'readonly')
    const store = tx.objectStore('syncQueue')
    const index = store.index('by-timestamp')

    // Get all items sorted by timestamp
    const allItems = await index.getAll()
    await tx.done

    if (allItems.length === 0) {
      console.log('Sync queue is empty')
      return
    }

    console.log(`Processing ${allItems.length} items from sync queue`)

    // Process each item sequentially
    for (const item of allItems) {
      await processSyncItem(item)
    }

    console.log('Sync queue processing complete')
  } catch (error) {
    console.error('Error processing sync queue:', error)
  }
}

/**
 * Convert Firestore data to cache format
 * 
 * Converts Firestore Timestamp objects to Unix timestamps (numbers)
 * 
 * @param firestoreData - Data from Firestore
 * @param id - Document ID
 * @returns Cache-formatted data
 */
function convertFirestoreToCache(firestoreData: DocumentData, id: string): any {
  const cacheData: any = { ...firestoreData, id }

  // Convert Firestore Timestamps to numbers
  for (const key in cacheData) {
    if (cacheData[key]?.toMillis) {
      cacheData[key] = cacheData[key].toMillis()
    }
  }

  return cacheData
}

/**
 * Convert cache data to Firestore format
 * 
 * Converts Unix timestamps to Firestore Timestamp objects
 * 
 * @param cacheData - Data from cache
 * @returns Firestore-formatted data
 */
function convertCacheToFirestore(cacheData: any): DocumentData {
  const firestoreData: any = { ...cacheData }

  // Remove the id field (it's stored as document ID in Firestore)
  delete firestoreData.id

  // Convert number timestamps to Firestore Timestamps
  const timestampFields = ['createdAt', 'completedAt', 'deadline', 'timestamp', 'date', 'lastEvaluated']

  for (const field of timestampFields) {
    if (typeof firestoreData[field] === 'number') {
      firestoreData[field] = new Date(firestoreData[field])
    }
  }

  return firestoreData
}

/**
 * Setup online/offline event listeners
 * 
 * Automatically processes sync queue when connection is restored
 */
export function setupSyncListeners(): void {
  window.addEventListener('online', () => {
    console.log('Connection restored, processing sync queue')
    processSyncQueue()
  })

  window.addEventListener('offline', () => {
    console.log('Connection lost, entering offline mode')
  })
}
