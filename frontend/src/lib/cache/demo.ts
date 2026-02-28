/**
 * Demo script to verify IndexedDB initialization
 * 
 * This can be run in the browser console or imported into a component
 * to verify that the IndexedDB schema is correctly set up.
 */

import { initializeDB, getDB, clearCache } from './indexeddb'
import type { TaskCache, NoteCache, APEStateCache, SyncQueueItem } from './indexeddb'

/**
 * Run a complete demo of IndexedDB functionality
 */
export async function runIndexedDBDemo() {
  console.log('🚀 Starting IndexedDB Demo...\n')

  try {
    // Step 1: Initialize database
    console.log('1️⃣ Initializing database...')
    const db = await initializeDB()
    console.log(`✅ Database initialized: ${db.name} v${db.version}`)
    console.log(`   Stores: ${Array.from(db.objectStoreNames).join(', ')}\n`)

    // Step 2: Add sample task
    console.log('2️⃣ Adding sample task...')
    const sampleTask: TaskCache = {
      id: 'demo-task-1',
      userId: 'demo-user',
      title: 'Complete Zenie IndexedDB Setup',
      description: 'Verify that all stores and indexes are working correctly',
      estimatedTime: 45,
      deadline: Date.now() + 86400000, // Tomorrow
      difficulty: 3,
      status: 'in-progress',
      priority: 8,
      createdAt: Date.now()
    }
    await db.put('tasks', sampleTask)
    console.log('✅ Task added:', sampleTask.title)

    // Step 3: Retrieve task
    console.log('\n3️⃣ Retrieving task...')
    const retrievedTask = await db.get('tasks', 'demo-task-1')
    console.log('✅ Task retrieved:', retrievedTask)

    // Step 4: Query by index
    console.log('\n4️⃣ Querying tasks by userId...')
    const tx = db.transaction('tasks', 'readonly')
    const index = tx.objectStore('tasks').index('by-userId')
    const userTasks = await index.getAll('demo-user')
    console.log(`✅ Found ${userTasks.length} task(s) for demo-user`)

    // Step 5: Add sample note
    console.log('\n5️⃣ Adding sample note...')
    const sampleNote: NoteCache = {
      id: 'demo-note-1',
      userId: 'demo-user',
      title: 'IndexedDB Notes',
      content: 'The IndexedDB cache layer is working perfectly!',
      tags: ['demo', 'indexeddb', 'cache'],
      colorMarker: '#FFD700',
      timestamp: Date.now()
    }
    await db.put('notes', sampleNote)
    console.log('✅ Note added:', sampleNote.title)

    // Step 6: Add APE state
    console.log('\n6️⃣ Adding APE state...')
    const sampleAPEState: APEStateCache = {
      userId: 'demo-user',
      tone: 'motivational',
      colorScheme: 'softYellow',
      nudgeIntensity: 3,
      recommendedTaskSize: 'normal',
      uiDensity: 'default',
      focusDifficulty: 'easy',
      notificationStyle: 'soft',
      lastEvaluated: Date.now()
    }
    await db.put('apeState', sampleAPEState)
    console.log('✅ APE state added:', sampleAPEState.tone)

    // Step 7: Add sync queue item
    console.log('\n7️⃣ Adding sync queue item...')
    const sampleSyncItem: SyncQueueItem = {
      id: 'demo-sync-1',
      collection: 'tasks',
      operation: 'create',
      documentId: 'demo-task-1',
      data: sampleTask,
      timestamp: Date.now(),
      retryCount: 0
    }
    await db.put('syncQueue', sampleSyncItem)
    console.log('✅ Sync queue item added')

    // Step 8: Verify all stores
    console.log('\n8️⃣ Verifying all stores...')
    const taskCount = await db.count('tasks')
    const noteCount = await db.count('notes')
    const apeStateCount = await db.count('apeState')
    const syncQueueCount = await db.count('syncQueue')
    
    console.log(`✅ Store counts:`)
    console.log(`   - tasks: ${taskCount}`)
    console.log(`   - notes: ${noteCount}`)
    console.log(`   - apeState: ${apeStateCount}`)
    console.log(`   - syncQueue: ${syncQueueCount}`)

    console.log('\n✨ IndexedDB Demo completed successfully!')
    console.log('💡 Tip: Open DevTools > Application > IndexedDB to inspect the database\n')

    return {
      success: true,
      counts: { taskCount, noteCount, apeStateCount, syncQueueCount }
    }
  } catch (error) {
    console.error('❌ Demo failed:', error)
    return { success: false, error }
  }
}

/**
 * Clean up demo data
 */
export async function cleanupDemo() {
  console.log('🧹 Cleaning up demo data...')
  await clearCache('demo-user')
  console.log('✅ Demo data cleared')
}

/**
 * Verify database structure
 */
export async function verifyDatabaseStructure() {
  console.log('🔍 Verifying database structure...\n')

  const db = await getDB()
  const expectedStores = ['tasks', 'notes', 'diaryEntries', 'analytics', 'apeState', 'syncQueue']
  const actualStores = Array.from(db.objectStoreNames)

  console.log('Expected stores:', expectedStores)
  console.log('Actual stores:', actualStores)

  const missingStores = expectedStores.filter(store => !actualStores.includes(store))
  const extraStores = actualStores.filter(store => !expectedStores.includes(store))

  if (missingStores.length > 0) {
    console.error('❌ Missing stores:', missingStores)
  }

  if (extraStores.length > 0) {
    console.warn('⚠️ Extra stores:', extraStores)
  }

  if (missingStores.length === 0 && extraStores.length === 0) {
    console.log('✅ All stores present and correct')
  }

  // Verify indexes
  console.log('\n🔍 Verifying indexes...')
  
  const storeIndexes = {
    tasks: ['by-userId', 'by-status', 'by-userId-status'],
    notes: ['by-userId', 'by-timestamp'],
    diaryEntries: ['by-userId', 'by-date', 'by-userId-date'],
    analytics: ['by-userId', 'by-date'],
    syncQueue: ['by-timestamp']
  }

  for (const [storeName, expectedIndexes] of Object.entries(storeIndexes)) {
    const tx = db.transaction(storeName as any, 'readonly')
    const store = tx.objectStore(storeName as any)
    const actualIndexes = Array.from(store.indexNames)

    console.log(`\n${storeName}:`)
    console.log(`  Expected: ${expectedIndexes.join(', ')}`)
    console.log(`  Actual: ${actualIndexes.join(', ')}`)

    const missing = expectedIndexes.filter(idx => !actualIndexes.includes(idx))
    if (missing.length > 0) {
      console.error(`  ❌ Missing indexes: ${missing.join(', ')}`)
    } else {
      console.log(`  ✅ All indexes present`)
    }
  }

  console.log('\n✨ Structure verification complete')
}

// Export for use in browser console
if (typeof window !== 'undefined') {
  (window as any).indexedDBDemo = {
    run: runIndexedDBDemo,
    cleanup: cleanupDemo,
    verify: verifyDatabaseStructure
  }
  console.log('💡 IndexedDB demo functions available:')
  console.log('   - window.indexedDBDemo.run()')
  console.log('   - window.indexedDBDemo.cleanup()')
  console.log('   - window.indexedDBDemo.verify()')
}
