/**
 * Diary Store - Journal Entry Management with Sentiment Analysis
 * 
 * Manages diary entries with AI-powered sentiment analysis that feeds
 * into the APE engine for mood and stress calculations.
 * 
 * Features:
 * - CRUD operations for diary entries
 * - Sentiment analysis (using Sentiment.js library)
 * - Weekly summary generation
 * - APE calming mode trigger (3+ consecutive negative entries)
 * - Firestore sync with offline support
 * 
 * Requirements: 7.2.1, 7.2.2, 7.2.3, 7.2.4
 */

import { create } from 'zustand'
import { Timestamp } from 'firebase/firestore'
import { cacheRead, cacheWrite, cacheDelete, cacheQuery } from '../lib/cache/operations'
import Sentiment from 'sentiment'

// ============================================================================
// INTERFACES
// ============================================================================

export interface DiaryEntry {
  id: string
  userId: string
  date: Timestamp
  content: string
  sentiment: number // -1 to 1
  moodScore: number // 0-10
  tags: string[]
}

export interface WeeklySummary {
  weekId: string
  startDate: Timestamp
  endDate: Timestamp
  averageMood: number
  highlights: string[]
  stressPatterns: string[]
  insights: string[]
}

interface DiaryStore {
  // State
  entries: DiaryEntry[]
  weeklySummary: WeeklySummary | null
  isLoading: boolean
  error: string | null
  
  // Actions
  loadEntries: () => Promise<void>
  createEntry: (content: string, tags: string[]) => Promise<void>
  updateEntry: (id: string, updates: Partial<DiaryEntry>) => Promise<void>
  deleteEntry: (id: string) => Promise<void>
  generateWeeklySummary: () => Promise<void>
  analyzeSentiment: (content: string) => { sentiment: number; moodScore: number }
  checkCalmingModeTrigger: () => boolean
  getRecentEntries: (count: number) => DiaryEntry[]
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Sentiment analyzer instance
 */
const sentimentAnalyzer = new Sentiment()

/**
 * Analyze sentiment of text and map to mood score
 * 
 * Formula:
 * - sentiment = (positiveWords - negativeWords) / totalWords
 * - sentiment clamped to [-1, 1]
 * - moodScore = (sentiment + 1) * 5
 * 
 * @param text - Text to analyze
 * @returns Object with sentiment (-1 to 1) and moodScore (0-10)
 */
export function analyzeSentiment(text: string): { sentiment: number; moodScore: number } {
  if (!text || text.trim().length === 0) {
    return { sentiment: 0, moodScore: 5 }
  }
  
  const result = sentimentAnalyzer.analyze(text)
  
  // Calculate sentiment score
  // result.score is the raw score (positive - negative words)
  // result.tokens.length is total words
  const totalWords = result.tokens.length
  
  let sentiment = 0
  if (totalWords > 0) {
    // Normalize to [-1, 1] range
    // Typical scores range from -10 to +10 for moderate length text
    sentiment = result.score / Math.max(totalWords, 10)
    sentiment = Math.max(-1, Math.min(1, sentiment))
  }
  
  // Map sentiment to mood score (0-10)
  const moodScore = (sentiment + 1) * 5
  
  return { sentiment, moodScore }
}

/**
 * Generate unique ID for diary entry
 */
function generateEntryId(): string {
  return `entry_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

/**
 * Get week ID from date (format: YYYY-WW)
 */
function getWeekId(date: Date): string {
  const year = date.getFullYear()
  const firstDayOfYear = new Date(year, 0, 1)
  const pastDaysOfYear = (date.getTime() - firstDayOfYear.getTime()) / 86400000
  const weekNumber = Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7)
  return `${year}-W${weekNumber.toString().padStart(2, '0')}`
}

/**
 * Get start and end dates of current week
 */
function getCurrentWeekDates(): { startDate: Date; endDate: Date } {
  const now = new Date()
  const dayOfWeek = now.getDay()
  const startDate = new Date(now)
  startDate.setDate(now.getDate() - dayOfWeek)
  startDate.setHours(0, 0, 0, 0)
  
  const endDate = new Date(startDate)
  endDate.setDate(startDate.getDate() + 6)
  endDate.setHours(23, 59, 59, 999)
  
  return { startDate, endDate }
}

// ============================================================================
// ZUSTAND STORE
// ============================================================================

export const useDiaryStore = create<DiaryStore>((set, get) => ({
  // Initial state
  entries: [],
  weeklySummary: null,
  isLoading: false,
  error: null,
  
  // Load entries from cache
  loadEntries: async () => {
    set({ isLoading: true, error: null })
    
    try {
      // TODO: Get userId from auth context
      const userId = 'current-user-id' // Placeholder
      
      const cachedEntries = await cacheQuery('diaryEntries', 'by-userId', userId, `journals/${userId}/entries`)
      
      // Sort by date (newest first)
      const sortedEntries = cachedEntries.sort((a, b) => b.date - a.date)
      
      set({ entries: sortedEntries, isLoading: false })
    } catch (error) {
      console.error('Failed to load diary entries:', error)
      set({ error: 'Failed to load diary entries', isLoading: false })
    }
  },
  
  // Create new diary entry
  createEntry: async (content, tags) => {
    set({ isLoading: true, error: null })
    
    try {
      // TODO: Get userId from auth context
      const userId = 'current-user-id' // Placeholder
      
      const entryId = generateEntryId()
      
      // Analyze sentiment
      const { sentiment, moodScore } = analyzeSentiment(content)
      
      const newEntry: DiaryEntry = {
        id: entryId,
        userId,
        date: Timestamp.now(),
        content,
        sentiment,
        moodScore,
        tags
      }
      
      // Save to cache
      await cacheWrite('diaryEntries', entryId, newEntry, `journals/${userId}/entries`)
      
      // Update state
      set(state => ({
        entries: [newEntry, ...state.entries],
        isLoading: false
      }))
      
      // Check if calming mode should be triggered
      const shouldTriggerCalming = get().checkCalmingModeTrigger()
      
      if (shouldTriggerCalming) {
        console.log('Calming mode triggered: 3+ consecutive negative entries')
        // TODO: Trigger APE calming mode
        // This would call useAPEStore.getState().updateInputs({ moodScore: ... })
        // and trigger evaluation
      }
      
      // TODO: Trigger APE evaluation with new mood score
      // useAPEStore.getState().updateInputs({ moodScore })
      // useAPEStore.getState().triggerEvaluation('diary-entry-created')
    } catch (error) {
      console.error('Failed to create diary entry:', error)
      set({ error: 'Failed to create diary entry', isLoading: false })
    }
  },
  
  // Update diary entry
  updateEntry: async (id, updates) => {
    set({ isLoading: true, error: null })
    
    try {
      const { entries } = get()
      const entryIndex = entries.findIndex(e => e.id === id)
      
      if (entryIndex === -1) {
        throw new Error('Entry not found')
      }
      
      const updatedEntry = {
        ...entries[entryIndex],
        ...updates
      }
      
      // Re-analyze sentiment if content changed
      if (updates.content) {
        const { sentiment, moodScore } = analyzeSentiment(updates.content)
        updatedEntry.sentiment = sentiment
        updatedEntry.moodScore = moodScore
      }
      
      // TODO: Get userId from auth context
      const userId = 'current-user-id' // Placeholder
      
      // Save to cache
      await cacheWrite('diaryEntries', id, updatedEntry, `journals/${userId}/entries`)
      
      // Update state
      const newEntries = [...entries]
      newEntries[entryIndex] = updatedEntry
      set({ entries: newEntries, isLoading: false })
    } catch (error) {
      console.error('Failed to update diary entry:', error)
      set({ error: 'Failed to update diary entry', isLoading: false })
    }
  },
  
  // Delete diary entry
  deleteEntry: async (id) => {
    set({ isLoading: true, error: null })
    
    try {
      // TODO: Get userId from auth context
      const userId = 'current-user-id' // Placeholder
      
      // Delete from cache
      await cacheDelete('diaryEntries', id, `journals/${userId}/entries`)
      
      // Update state
      set(state => ({
        entries: state.entries.filter(e => e.id !== id),
        isLoading: false
      }))
    } catch (error) {
      console.error('Failed to delete diary entry:', error)
      set({ error: 'Failed to delete diary entry', isLoading: false })
    }
  },
  
  // Generate weekly summary
  generateWeeklySummary: async () => {
    set({ isLoading: true, error: null })
    
    try {
      const { entries } = get()
      const { startDate, endDate } = getCurrentWeekDates()
      
      // Filter entries from this week
      const weekEntries = entries.filter(entry => {
        const entryDate = entry.date.toDate()
        return entryDate >= startDate && entryDate <= endDate
      })
      
      if (weekEntries.length === 0) {
        set({ 
          weeklySummary: null,
          isLoading: false 
        })
        return
      }
      
      // Calculate average mood
      const totalMood = weekEntries.reduce((sum, entry) => sum + entry.moodScore, 0)
      const averageMood = totalMood / weekEntries.length
      
      // Extract highlights (entries with sentiment > 0.5)
      const highlights = weekEntries
        .filter(entry => entry.sentiment > 0.5)
        .map(entry => entry.content.substring(0, 100) + '...')
        .slice(0, 3) // Top 3 highlights
      
      // Identify stress patterns (consecutive days with mood < 4)
      const stressPatterns: string[] = []
      let consecutiveLowMoodDays = 0
      
      // Group entries by day
      const entriesByDay = new Map<string, DiaryEntry[]>()
      weekEntries.forEach(entry => {
        const dayKey = entry.date.toDate().toDateString()
        if (!entriesByDay.has(dayKey)) {
          entriesByDay.set(dayKey, [])
        }
        entriesByDay.get(dayKey)!.push(entry)
      })
      
      // Check for consecutive low mood days
      const sortedDays = Array.from(entriesByDay.keys()).sort()
      sortedDays.forEach(day => {
        const dayEntries = entriesByDay.get(day)!
        const dayAverageMood = dayEntries.reduce((sum, e) => sum + e.moodScore, 0) / dayEntries.length
        
        if (dayAverageMood < 4) {
          consecutiveLowMoodDays++
          if (consecutiveLowMoodDays >= 2) {
            stressPatterns.push(`${consecutiveLowMoodDays} consecutive days with low mood`)
          }
        } else {
          consecutiveLowMoodDays = 0
        }
      })
      
      // Generate insights
      const insights: string[] = []
      
      if (averageMood >= 7) {
        insights.push('Great week! Your mood has been consistently positive.')
      } else if (averageMood < 4) {
        insights.push('This week has been challenging. Consider talking to someone or taking a break.')
      }
      
      if (stressPatterns.length > 0) {
        insights.push('Detected stress patterns. Try relaxation techniques or adjust your workload.')
      }
      
      if (highlights.length > 0) {
        insights.push(`You had ${highlights.length} positive moments this week!`)
      }
      
      const summary: WeeklySummary = {
        weekId: getWeekId(new Date()),
        startDate: Timestamp.fromDate(startDate),
        endDate: Timestamp.fromDate(endDate),
        averageMood,
        highlights,
        stressPatterns,
        insights
      }
      
      set({ weeklySummary: summary, isLoading: false })
    } catch (error) {
      console.error('Failed to generate weekly summary:', error)
      set({ error: 'Failed to generate weekly summary', isLoading: false })
    }
  },
  
  // Analyze sentiment (exposed for external use)
  analyzeSentiment: (content: string) => {
    return analyzeSentiment(content)
  },
  
  // Check if calming mode should be triggered
  checkCalmingModeTrigger: () => {
    const { entries } = get()
    
    if (entries.length < 3) {
      return false
    }
    
    // Get last 3 entries
    const recentEntries = entries.slice(0, 3)
    
    // Check if all 3 have sentiment < -0.3
    const allNegative = recentEntries.every(entry => entry.sentiment < -0.3)
    
    return allNegative
  },
  
  // Get recent entries
  getRecentEntries: (count: number) => {
    const { entries } = get()
    return entries.slice(0, count)
  }
}))

/**
 * Initialize diary store for a user
 * 
 * @param userId - User ID to load entries for
 */
export async function initializeDiaryStore(userId: string) {
  await useDiaryStore.getState().loadEntries()
}

/**
 * Cleanup diary store on logout
 */
export function cleanupDiaryStore() {
  useDiaryStore.setState({
    entries: [],
    weeklySummary: null,
    isLoading: false,
    error: null
  })
}
