# IndexedDB Cache Layer

This directory contains the IndexedDB cache layer implementation for Zenie's offline-first architecture.

## Overview

The cache layer provides local data persistence and synchronization queue management for offline support. All user data is stored locally in IndexedDB and synced with Firestore when online.

## Database Schema

**Database Name:** `ZenieCache`  
**Version:** 1

### Object Stores

#### 1. `tasks`
Stores user tasks with priority and status tracking.

**Key:** `id` (string)

**Fields:**
- `id`: string - Unique task identifier
- `userId`: string - User who owns the task
- `title`: string - Task title
- `description`: string - Task description
- `estimatedTime`: number - Estimated time in minutes
- `deadline`: number - Deadline timestamp
- `difficulty`: number - Difficulty level (1-5)
- `status`: 'pending' | 'in-progress' | 'completed' | 'archived'
- `priority`: number - Calculated priority score
- `parentTaskId`: string (optional) - Parent task for subtasks
- `createdAt`: number - Creation timestamp
- `completedAt`: number (optional) - Completion timestamp

**Indexes:**
- `by-userId`: Query tasks by user
- `by-status`: Query tasks by status
- `by-userId-status`: Compound index for user + status queries

#### 2. `notes`
Stores quick notes with tagging support.

**Key:** `id` (string)

**Fields:**
- `id`: string - Unique note identifier
- `userId`: string - User who owns the note
- `title`: string - Note title
- `content`: string - Note content
- `tags`: string[] - Array of tags
- `colorMarker`: string - Color marker for visual organization
- `timestamp`: number - Creation/update timestamp

**Indexes:**
- `by-userId`: Query notes by user
- `by-timestamp`: Query notes by time

#### 3. `diaryEntries`
Stores journal entries with sentiment analysis.

**Key:** `id` (string)

**Fields:**
- `id`: string - Unique entry identifier
- `userId`: string - User who owns the entry
- `date`: number - Entry date timestamp
- `content`: string - Entry content
- `sentiment`: number - Sentiment score (-1 to 1)
- `moodScore`: number - Mood score (0-10)
- `tags`: string[] - Array of tags

**Indexes:**
- `by-userId`: Query entries by user
- `by-date`: Query entries by date
- `by-userId-date`: Compound index for user + date queries

#### 4. `analytics`
Stores daily analytics data.

**Key:** `date` (string in YYYY-MM-DD format)

**Fields:**
- `date`: number - Date timestamp
- `userId`: string - User identifier
- `totalScreenTime`: number - Total screen time in minutes
- `socialAppTime`: number - Social app usage in minutes
- `gamingTime`: number - Gaming time in minutes
- `studyAppTime`: number - Study app time in minutes
- `focusTime`: number - Focus mode time in minutes
- `unlockCount`: number - Phone unlock count
- `distractions`: number - Distraction count
- `productivityScore`: number - Calculated productivity score

**Indexes:**
- `by-userId`: Query analytics by user
- `by-date`: Query analytics by date

#### 5. `apeState`
Stores Adaptive Personality Engine state.

**Key:** `userId` (string)

**Fields:**
- `userId`: string - User identifier
- `tone`: 'gentle' | 'motivational' | 'funny' | 'savage' | 'serious'
- `colorScheme`: 'coolBlue' | 'softYellow' | 'tealPurple' | 'amberAlert' | 'nightTheme' | 'morningTheme'
- `nudgeIntensity`: 1 | 2 | 3 | 4 | 5
- `recommendedTaskSize`: 'micro' | 'normal' | 'large'
- `uiDensity`: 'minimal' | 'default'
- `focusDifficulty`: 'easy' | 'strict'
- `notificationStyle`: 'soft' | 'aggressive'
- `lastEvaluated`: number - Last evaluation timestamp

**Indexes:** None (uses userId as primary key)

#### 6. `syncQueue`
Stores pending Firestore operations for offline sync.

**Key:** `id` (string)

**Fields:**
- `id`: string - Unique operation identifier
- `collection`: string - Firestore collection name
- `operation`: 'create' | 'update' | 'delete'
- `documentId`: string - Document identifier
- `data`: any - Operation data
- `timestamp`: number - Queue timestamp
- `retryCount`: number - Number of retry attempts

**Indexes:**
- `by-timestamp`: Query operations by time (for FIFO processing)

## Usage

### Initialize Database

```typescript
import { initializeDB } from '@/lib/cache/indexeddb'

// Initialize on app startup
const db = await initializeDB()
```

### Get Database Instance

```typescript
import { getDB } from '@/lib/cache/indexeddb'

// Get existing instance (initializes if needed)
const db = await getDB()
```

### Store Data

```typescript
import { getDB } from '@/lib/cache/indexeddb'
import type { TaskCache } from '@/lib/cache/indexeddb'

const db = await getDB()

const task: TaskCache = {
  id: 'task-1',
  userId: 'user-123',
  title: 'Complete project',
  description: 'Finish the Zenie app',
  estimatedTime: 120,
  deadline: Date.now() + 86400000,
  difficulty: 4,
  status: 'pending',
  priority: 8,
  createdAt: Date.now()
}

await db.put('tasks', task)
```

### Retrieve Data

```typescript
// Get by primary key
const task = await db.get('tasks', 'task-1')

// Get all items
const allTasks = await db.getAll('tasks')

// Query by index
const tx = db.transaction('tasks', 'readonly')
const index = tx.objectStore('tasks').index('by-userId')
const userTasks = await index.getAll('user-123')
```

### Delete Data

```typescript
// Delete single item
await db.delete('tasks', 'task-1')

// Clear entire store
await db.clear('tasks')
```

### Clear Cache

```typescript
import { clearCache } from '@/lib/cache/indexeddb'

// Clear all data for specific user
await clearCache('user-123')

// Clear all data
await clearCache()
```

### Close Database

```typescript
import { closeDB } from '@/lib/cache/indexeddb'

// Close connection (e.g., on logout)
closeDB()
```

## Demo & Verification

A demo script is provided to verify the IndexedDB setup:

```typescript
import { runIndexedDBDemo, verifyDatabaseStructure } from '@/lib/cache/demo'

// Run complete demo
await runIndexedDBDemo()

// Verify structure only
await verifyDatabaseStructure()
```

Or use in browser console:

```javascript
// Available after importing demo.ts
window.indexedDBDemo.run()
window.indexedDBDemo.verify()
window.indexedDBDemo.cleanup()
```

## Cache Strategy

### Read Strategy
1. Check IndexedDB first (cache-first)
2. If not found and online, fetch from Firestore
3. Store in IndexedDB for future offline access

### Write Strategy
1. Write to IndexedDB immediately (optimistic update)
2. Add operation to sync queue
3. Process sync queue when online
4. Handle conflicts with last-write-wins strategy

### Sync Queue Processing
- Processes operations in FIFO order (by timestamp)
- Retries failed operations with exponential backoff
- Removes successfully synced operations from queue

## Migration

Database migrations are handled automatically by the `idb` library. When the version number is incremented:

1. The `upgrade` callback is triggered
2. New stores and indexes are created
3. Existing data is preserved
4. Old connections are blocked until upgrade completes

To add a new store or index:

1. Update the `ZenieCacheSchema` interface
2. Increment `DB_VERSION`
3. Add creation logic in the `upgrade` callback

## Browser Support

IndexedDB is supported in all modern browsers:
- Chrome 24+
- Firefox 16+
- Safari 10+
- Edge 12+

## Performance Considerations

- **Indexes**: Use indexes for frequently queried fields
- **Transactions**: Batch operations in single transactions when possible
- **Cursors**: Use cursors for large result sets to avoid memory issues
- **Cleanup**: Regularly clear old data to prevent database bloat

## Security

- IndexedDB is origin-specific (same-origin policy)
- Data is stored unencrypted on the client
- Sensitive data should be encrypted before storage
- Clear cache on logout to prevent data leakage

## Troubleshooting

### Database Won't Open
- Check browser console for errors
- Verify no other tabs are blocking upgrade
- Try closing all tabs and reopening

### Data Not Persisting
- Check if browser is in private/incognito mode
- Verify storage quota hasn't been exceeded
- Check browser settings for IndexedDB permissions

### Slow Queries
- Ensure proper indexes are created
- Use compound indexes for multi-field queries
- Limit result sets with cursors

## References

- [idb Library Documentation](https://github.com/jakearchibald/idb)
- [IndexedDB API](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API)
- [Zenie Design Document](.kiro/specs/zenie-app-logic/design.md)
