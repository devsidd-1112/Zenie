/**
 * Notes Store Tests
 * 
 * Tests for notes management functionality including:
 * - CRUD operations
 * - Tag management
 * - Search functionality
 * - Filtering
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { useNotesStore, getFilteredNotes, Note } from './useNotesStore'

// Mock cache operations
vi.mock('../lib/cache/operations', () => ({
  cacheRead: vi.fn(),
  cacheWrite: vi.fn(),
  cacheDelete: vi.fn(),
  cacheQuery: vi.fn().mockResolvedValue([])
}))

describe('Notes Store', () => {
  beforeEach(() => {
    // Reset store state
    useNotesStore.setState({
      notes: [],
      isLoading: false,
      error: null,
      searchQuery: '',
      selectedTags: []
    })
  })

  describe('CRUD Operations', () => {
    it('should create a new note', async () => {
      const store = useNotesStore.getState()

      await store.createNote('My First Note', 'This is the content')

      const notes = useNotesStore.getState().notes
      expect(notes).toHaveLength(1)
      expect(notes[0].title).toBe('My First Note')
      expect(notes[0].content).toBe('This is the content')
      expect(notes[0].tags).toEqual([])
    })

    it('should create a note with tags', async () => {
      const store = useNotesStore.getState()

      await store.createNote('Tagged Note', 'Content', ['work', 'important'])

      const notes = useNotesStore.getState().notes
      expect(notes[0].tags).toEqual(['work', 'important'])
    })

    it('should create a note with custom color marker', async () => {
      const store = useNotesStore.getState()

      await store.createNote('Colored Note', 'Content', [], '#FF0000')

      const notes = useNotesStore.getState().notes
      expect(notes[0].colorMarker).toBe('#FF0000')
    })

    it('should update a note', async () => {
      const store = useNotesStore.getState()

      await store.createNote('Original Title', 'Original Content')
      const noteId = useNotesStore.getState().notes[0].id

      await store.updateNote(noteId, { title: 'Updated Title' })

      const note = useNotesStore.getState().notes[0]
      expect(note.title).toBe('Updated Title')
      expect(note.content).toBe('Original Content')
    })

    it('should update note timestamp on edit', async () => {
      const store = useNotesStore.getState()

      await store.createNote('Note', 'Content')
      const noteId = useNotesStore.getState().notes[0].id
      const originalTimestamp = useNotesStore.getState().notes[0].timestamp

      // Wait a bit to ensure timestamp changes
      await new Promise(resolve => setTimeout(resolve, 10))

      await store.updateNote(noteId, { content: 'Updated Content' })

      const note = useNotesStore.getState().notes[0]
      expect(note.timestamp).toBeGreaterThan(originalTimestamp)
    })

    it('should delete a note', async () => {
      const store = useNotesStore.getState()

      await store.createNote('Note to Delete', 'Content')
      const noteId = useNotesStore.getState().notes[0].id

      await store.deleteNote(noteId)

      const notes = useNotesStore.getState().notes
      expect(notes).toHaveLength(0)
    })
  })

  describe('Tag Management', () => {
    it('should add a tag to a note', async () => {
      const store = useNotesStore.getState()

      await store.createNote('Note', 'Content')
      const noteId = useNotesStore.getState().notes[0].id

      await store.addTag(noteId, 'urgent')

      const note = useNotesStore.getState().notes[0]
      expect(note.tags).toContain('urgent')
    })

    it('should not add duplicate tags', async () => {
      const store = useNotesStore.getState()

      await store.createNote('Note', 'Content', ['work'])
      const noteId = useNotesStore.getState().notes[0].id

      await store.addTag(noteId, 'work')

      const note = useNotesStore.getState().notes[0]
      expect(note.tags).toEqual(['work'])
    })

    it('should remove a tag from a note', async () => {
      const store = useNotesStore.getState()

      await store.createNote('Note', 'Content', ['work', 'urgent'])
      const noteId = useNotesStore.getState().notes[0].id

      await store.removeTag(noteId, 'urgent')

      const note = useNotesStore.getState().notes[0]
      expect(note.tags).toEqual(['work'])
    })

    it('should get all unique tags', async () => {
      const store = useNotesStore.getState()

      await store.createNote('Note 1', 'Content', ['work', 'urgent'])
      await store.createNote('Note 2', 'Content', ['personal', 'work'])
      await store.createNote('Note 3', 'Content', ['urgent'])

      const allTags = store.getAllTags()

      expect(allTags).toHaveLength(3)
      expect(allTags).toContain('work')
      expect(allTags).toContain('urgent')
      expect(allTags).toContain('personal')
    })

    it('should return sorted tags', async () => {
      const store = useNotesStore.getState()

      await store.createNote('Note', 'Content', ['zebra', 'apple', 'banana'])

      const allTags = store.getAllTags()

      expect(allTags).toEqual(['apple', 'banana', 'zebra'])
    })

    it('should filter notes by tag', async () => {
      const store = useNotesStore.getState()

      await store.createNote('Work Note', 'Content', ['work'])
      await store.createNote('Personal Note', 'Content', ['personal'])
      await store.createNote('Mixed Note', 'Content', ['work', 'personal'])

      const workNotes = store.filterByTag('work')

      expect(workNotes).toHaveLength(2)
      expect(workNotes[0].title).toBe('Work Note')
      expect(workNotes[1].title).toBe('Mixed Note')
    })
  })

  describe('Search Functionality', () => {
    beforeEach(async () => {
      const store = useNotesStore.getState()
      await store.createNote('Meeting Notes', 'Discuss project timeline')
      await store.createNote('Shopping List', 'Buy groceries and supplies')
      await store.createNote('Project Ideas', 'New features for the app')
    })

    it('should search notes by title', () => {
      const store = useNotesStore.getState()

      const results = store.searchNotes('Meeting')

      expect(results).toHaveLength(1)
      expect(results[0].title).toBe('Meeting Notes')
    })

    it('should search notes by content', () => {
      const store = useNotesStore.getState()

      const results = store.searchNotes('groceries')

      expect(results).toHaveLength(1)
      expect(results[0].title).toBe('Shopping List')
    })

    it('should be case insensitive', () => {
      const store = useNotesStore.getState()

      const results = store.searchNotes('PROJECT')

      expect(results).toHaveLength(2)
    })

    it('should return all notes for empty query', () => {
      const store = useNotesStore.getState()

      const results = store.searchNotes('')

      expect(results).toHaveLength(3)
    })

    it('should return empty array for no matches', () => {
      const store = useNotesStore.getState()

      const results = store.searchNotes('nonexistent')

      expect(results).toHaveLength(0)
    })
  })

  describe('Filtering', () => {
    beforeEach(async () => {
      const store = useNotesStore.getState()
      await store.createNote('Work Note 1', 'Content', ['work', 'urgent'])
      await store.createNote('Work Note 2', 'Content', ['work'])
      await store.createNote('Personal Note', 'Content', ['personal'])
    })

    it('should toggle tag filter', () => {
      const store = useNotesStore.getState()

      store.toggleTagFilter('work')

      expect(useNotesStore.getState().selectedTags).toContain('work')

      store.toggleTagFilter('work')

      expect(useNotesStore.getState().selectedTags).not.toContain('work')
    })

    it('should filter notes by selected tags', () => {
      const store = useNotesStore.getState()

      store.toggleTagFilter('work')

      const filtered = getFilteredNotes()

      expect(filtered).toHaveLength(2)
    })

    it('should filter by multiple tags', () => {
      const store = useNotesStore.getState()

      store.toggleTagFilter('work')
      store.toggleTagFilter('urgent')

      const filtered = getFilteredNotes()

      // Should return notes that have ANY of the selected tags
      expect(filtered).toHaveLength(2)
    })

    it('should combine search and tag filters', () => {
      const store = useNotesStore.getState()

      store.setSearchQuery('Work Note 1')
      store.toggleTagFilter('work')

      const filtered = getFilteredNotes()

      expect(filtered).toHaveLength(1)
      expect(filtered[0].title).toBe('Work Note 1')
    })

    it('should clear all filters', () => {
      const store = useNotesStore.getState()

      store.setSearchQuery('test')
      store.toggleTagFilter('work')

      store.clearFilters()

      const state = useNotesStore.getState()
      expect(state.searchQuery).toBe('')
      expect(state.selectedTags).toHaveLength(0)
    })
  })

  describe('Integration Scenarios', () => {
    it('should manage multiple notes with tags', async () => {
      const store = useNotesStore.getState()

      // Create notes
      await store.createNote('Work Task', 'Complete report', ['work', 'urgent'])
      await store.createNote('Personal', 'Call mom', ['personal'])
      await store.createNote('Ideas', 'App features', ['work', 'ideas'])

      // Get all tags
      const allTags = store.getAllTags()
      expect(allTags).toHaveLength(4)

      // Filter by work tag
      const workNotes = store.filterByTag('work')
      expect(workNotes).toHaveLength(2)

      // Search
      const searchResults = store.searchNotes('report')
      expect(searchResults).toHaveLength(1)
    })

    it('should handle note updates with tag changes', async () => {
      const store = useNotesStore.getState()

      await store.createNote('Note', 'Content', ['old-tag'])
      const noteId = useNotesStore.getState().notes[0].id

      await store.updateNote(noteId, { tags: ['new-tag'] })

      const note = useNotesStore.getState().notes[0]
      expect(note.tags).toEqual(['new-tag'])

      const allTags = store.getAllTags()
      expect(allTags).toContain('new-tag')
      expect(allTags).not.toContain('old-tag')
    })

    it('should maintain note order by timestamp', async () => {
      const store = useNotesStore.getState()

      await store.createNote('First', 'Content')
      await new Promise(resolve => setTimeout(resolve, 10))
      await store.createNote('Second', 'Content')
      await new Promise(resolve => setTimeout(resolve, 10))
      await store.createNote('Third', 'Content')

      const notes = useNotesStore.getState().notes

      // Notes should be in order of creation
      expect(notes[0].title).toBe('First')
      expect(notes[1].title).toBe('Second')
      expect(notes[2].title).toBe('Third')
    })
  })
})
