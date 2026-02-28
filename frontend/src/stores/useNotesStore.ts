/**
 * Notes Store
 * 
 * Manages quick notes with tagging, search, and filtering capabilities.
 * 
 * Features:
 * - CRUD operations (create, read, update, delete)
 * - Tag management (add, remove, filter by tags)
 * - Search functionality
 * - Color markers for visual organization
 * - Firestore sync with offline cache
 */

import { create } from 'zustand'
import { cacheRead, cacheWrite, cacheDelete, cacheQuery } from '../lib/cache/operations'

/**
 * Note Interface
 */
export interface Note {
  id: string
  userId: string
  title: string
  content: string
  tags: string[]
  colorMarker: string
  timestamp: number
}

/**
 * Notes Store State
 */
interface NotesStore {
  notes: Note[]
  isLoading: boolean
  error: string | null
  searchQuery: string
  selectedTags: string[]
  
  // Actions
  createNote: (title: string, content: string, tags?: string[], colorMarker?: string) => Promise<void>
  updateNote: (id: string, updates: Partial<Note>) => Promise<void>
  deleteNote: (id: string) => Promise<void>
  searchNotes: (query: string) => Note[]
  filterByTag: (tag: string) => Note[]
  addTag: (noteId: string, tag: string) => Promise<void>
  removeTag: (noteId: string, tag: string) => Promise<void>
  getAllTags: () => string[]
  setSearchQuery: (query: string) => void
  toggleTagFilter: (tag: string) => void
  clearFilters: () => void
  loadNotes: (userId: string) => Promise<void>
}

/**
 * Notes Store Implementation
 */
export const useNotesStore = create<NotesStore>((set, get) => ({
  notes: [],
  isLoading: false,
  error: null,
  searchQuery: '',
  selectedTags: [],
  
  /**
   * Create a new note
   */
  createNote: async (title: string, content: string, tags: string[] = [], colorMarker: string = '#FFD700') => {
    try {
      set({ isLoading: true, error: null })
      
      // Get current user (assuming from auth context)
      const userId = 'current-user-id' // TODO: Get from auth context
      
      const newNote: Note = {
        id: `note-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        userId,
        title,
        content,
        tags,
        colorMarker,
        timestamp: Date.now()
      }
      
      // Write to cache
      await cacheWrite('notes', newNote.id, newNote)
      
      // Update state
      set(state => ({
        notes: [...state.notes, newNote],
        isLoading: false
      }))
    } catch (error) {
      console.error('Error creating note:', error)
      set({ error: 'Failed to create note', isLoading: false })
    }
  },
  
  /**
   * Update an existing note
   */
  updateNote: async (id: string, updates: Partial<Note>) => {
    try {
      set({ isLoading: true, error: null })
      
      const notes = get().notes
      const note = notes.find(n => n.id === id)
      
      if (!note) {
        throw new Error('Note not found')
      }
      
      const updatedNote = { 
        ...note, 
        ...updates,
        timestamp: Date.now() // Update timestamp on edit
      }
      
      // Write to cache
      await cacheWrite('notes', id, updatedNote)
      
      // Update state
      set(state => ({
        notes: state.notes.map(n => n.id === id ? updatedNote : n),
        isLoading: false
      }))
    } catch (error) {
      console.error('Error updating note:', error)
      set({ error: 'Failed to update note', isLoading: false })
    }
  },
  
  /**
   * Delete a note
   */
  deleteNote: async (id: string) => {
    try {
      set({ isLoading: true, error: null })
      
      // Delete from cache
      await cacheDelete('notes', id)
      
      // Update state
      set(state => ({
        notes: state.notes.filter(n => n.id !== id),
        isLoading: false
      }))
    } catch (error) {
      console.error('Error deleting note:', error)
      set({ error: 'Failed to delete note', isLoading: false })
    }
  },
  
  /**
   * Search notes by title or content
   */
  searchNotes: (query: string) => {
    const notes = get().notes
    const lowerQuery = query.toLowerCase()
    
    if (!query.trim()) {
      return notes
    }
    
    return notes.filter(note => 
      note.title.toLowerCase().includes(lowerQuery) ||
      note.content.toLowerCase().includes(lowerQuery)
    )
  },
  
  /**
   * Filter notes by tag
   */
  filterByTag: (tag: string) => {
    const notes = get().notes
    return notes.filter(note => note.tags.includes(tag))
  },
  
  /**
   * Add a tag to a note
   */
  addTag: async (noteId: string, tag: string) => {
    try {
      const notes = get().notes
      const note = notes.find(n => n.id === noteId)
      
      if (!note) {
        throw new Error('Note not found')
      }
      
      // Don't add duplicate tags
      if (note.tags.includes(tag)) {
        return
      }
      
      const updatedTags = [...note.tags, tag]
      await get().updateNote(noteId, { tags: updatedTags })
    } catch (error) {
      console.error('Error adding tag:', error)
      set({ error: 'Failed to add tag' })
    }
  },
  
  /**
   * Remove a tag from a note
   */
  removeTag: async (noteId: string, tag: string) => {
    try {
      const notes = get().notes
      const note = notes.find(n => n.id === noteId)
      
      if (!note) {
        throw new Error('Note not found')
      }
      
      const updatedTags = note.tags.filter(t => t !== tag)
      await get().updateNote(noteId, { tags: updatedTags })
    } catch (error) {
      console.error('Error removing tag:', error)
      set({ error: 'Failed to remove tag' })
    }
  },
  
  /**
   * Get all unique tags from all notes
   */
  getAllTags: () => {
    const notes = get().notes
    const allTags = notes.flatMap(note => note.tags)
    return Array.from(new Set(allTags)).sort()
  },
  
  /**
   * Set search query
   */
  setSearchQuery: (query: string) => {
    set({ searchQuery: query })
  },
  
  /**
   * Toggle tag filter
   */
  toggleTagFilter: (tag: string) => {
    set(state => {
      const selectedTags = state.selectedTags.includes(tag)
        ? state.selectedTags.filter(t => t !== tag)
        : [...state.selectedTags, tag]
      
      return { selectedTags }
    })
  },
  
  /**
   * Clear all filters
   */
  clearFilters: () => {
    set({ searchQuery: '', selectedTags: [] })
  },
  
  /**
   * Load notes from cache
   */
  loadNotes: async (userId: string) => {
    try {
      set({ isLoading: true, error: null })
      
      // Query notes from cache
      const notes = await cacheQuery<Note>('notes', 'by-userId', userId)
      
      // Sort by timestamp (newest first)
      notes.sort((a, b) => b.timestamp - a.timestamp)
      
      set({ notes, isLoading: false })
    } catch (error) {
      console.error('Error loading notes:', error)
      set({ error: 'Failed to load notes', isLoading: false })
    }
  }
}))

/**
 * Get filtered notes based on search query and selected tags
 */
export function getFilteredNotes(): Note[] {
  const { notes, searchQuery, selectedTags } = useNotesStore.getState()
  
  let filtered = notes
  
  // Apply search filter
  if (searchQuery.trim()) {
    const lowerQuery = searchQuery.toLowerCase()
    filtered = filtered.filter(note => 
      note.title.toLowerCase().includes(lowerQuery) ||
      note.content.toLowerCase().includes(lowerQuery)
    )
  }
  
  // Apply tag filters
  if (selectedTags.length > 0) {
    filtered = filtered.filter(note => 
      selectedTags.some(tag => note.tags.includes(tag))
    )
  }
  
  return filtered
}

/**
 * Initialize Notes Store
 * 
 * Sets up listeners and loads initial data
 */
export async function initializeNotesStore(userId: string): Promise<void> {
  const store = useNotesStore.getState()
  await store.loadNotes(userId)
}

/**
 * Cleanup Notes Store
 * 
 * Removes listeners and clears state
 */
export function cleanupNotesStore(): void {
  useNotesStore.setState({
    notes: [],
    isLoading: false,
    error: null,
    searchQuery: '',
    selectedTags: []
  })
}
