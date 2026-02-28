/**
 * Test Setup for Vitest
 * 
 * Configures the test environment with necessary polyfills and mocks
 */

import 'fake-indexeddb/auto'

// Make indexedDB available globally
global.indexedDB = indexedDB
global.IDBKeyRange = IDBKeyRange
