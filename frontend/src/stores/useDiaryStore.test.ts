import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { useDiaryStore, analyzeSentiment } from './useDiaryStore'
import { Timestamp } from 'firebase/firestore'
import 'fake-indexeddb/auto'

// Mock cache operations
vi.mock('../lib/cache/operations', () => ({
  cacheRead: vi.fn(),
  cacheWrite: vi.fn(),
  cacheDelete: vi.fn(),
  cacheQuery: vi.fn().mockResolvedValue([])
}))

describe('Diary Store', () => {
  beforeEach(() => {
    // Reset store state
    useDiaryStore.setState({
      entries: [],
      weeklySummary: null,
      isLoading: false,
      error: null
    })
  })

  afterEach(() => {
    // Clean up
    useDiaryStore.setState({
      entries: [],
      weeklySummary: null,
      isLoading: false,
      error: null
    })
  })

  describe('Sentiment Analysis', () => {
    it('should analyze positive sentiment correctly', () => {
      const text = 'I am so happy and excited! This is wonderful and amazing!'
      const result = analyzeSentiment(text)
      
      expect(result.sentiment).toBeGreaterThan(0)
      expect(result.moodScore).toBeGreaterThan(5)
      expect(result.moodScore).toBeLessThanOrEqual(10)
    })

    it('should analyze negative sentiment correctly', () => {
      const text = 'I am sad and depressed. Everything is terrible and awful.'
      const result = analyzeSentiment(text)
      
      expect(result.sentiment).toBeLessThan(0)
      expect(result.moodScore).toBeLessThan(5)
      expect(result.moodScore).toBeGreaterThanOrEqual(0)
    })

    it('should analyze neutral sentiment correctly', () => {
      const text = 'I went to the store today. The weather was okay.'
      const result = analyzeSentiment(text)
      
      expect(result.sentiment).toBeGreaterThanOrEqual(-0.5)
      expect(result.sentiment).toBeLessThanOrEqual(0.5)
      expect(result.moodScore).toBeGreaterThanOrEqual(2.5)
      expect(result.moodScore).toBeLessThanOrEqual(7.5)
    })

    it('should handle empty text', () => {
      const result = analyzeSentiment('')
      
      expect(result.sentiment).toBe(0)
      expect(result.moodScore).toBe(5)
    })

    it('should map sentiment to mood score correctly', () => {
      // Test boundary values
      const veryPositive = analyzeSentiment('amazing wonderful fantastic excellent great')
      expect(veryPositive.moodScore).toBeGreaterThan(7)
      
      const veryNegative = analyzeSentiment('terrible awful horrible bad worst')
      expect(veryNegative.moodScore).toBeLessThan(3)
    })
  })

  describe('Calming Mode Trigger', () => {
    it('should not trigger with less than 3 entries', () => {
      const store = useDiaryStore.getState()
      
      store.entries = [
        {
          id: 'entry1',
          userId: 'user1',
          date: Timestamp.now(),
          content: 'Sad day',
          sentiment: -0.5,
          moodScore: 2.5,
          tags: []
        }
      ]
      
      useDiaryStore.setState({ entries: store.entries })
      
      const shouldTrigger = useDiaryStore.getState().checkCalmingModeTrigger()
      expect(shouldTrigger).toBe(false)
    })

    it('should trigger with 3 consecutive negative entries', () => {
      const store = useDiaryStore.getState()
      
      store.entries = [
        {
          id: 'entry3',
          userId: 'user1',
          date: Timestamp.now(),
          content: 'Very sad',
          sentiment: -0.4,
          moodScore: 3,
          tags: []
        },
        {
          id: 'entry2',
          userId: 'user1',
          date: Timestamp.fromMillis(Date.now() - 86400000),
          content: 'Feeling down',
          sentiment: -0.5,
          moodScore: 2.5,
          tags: []
        },
        {
          id: 'entry1',
          userId: 'user1',
          date: Timestamp.fromMillis(Date.now() - 2 * 86400000),
          content: 'Not good',
          sentiment: -0.6,
          moodScore: 2,
          tags: []
        }
      ]
      
      useDiaryStore.setState({ entries: store.entries })
      
      const shouldTrigger = useDiaryStore.getState().checkCalmingModeTrigger()
      expect(shouldTrigger).toBe(true)
    })

    it('should not trigger with mixed sentiment entries', () => {
      const store = useDiaryStore.getState()
      
      store.entries = [
        {
          id: 'entry3',
          userId: 'user1',
          date: Timestamp.now(),
          content: 'Great day!',
          sentiment: 0.5,
          moodScore: 7.5,
          tags: []
        },
        {
          id: 'entry2',
          userId: 'user1',
          date: Timestamp.fromMillis(Date.now() - 86400000),
          content: 'Feeling down',
          sentiment: -0.5,
          moodScore: 2.5,
          tags: []
        },
        {
          id: 'entry1',
          userId: 'user1',
          date: Timestamp.fromMillis(Date.now() - 2 * 86400000),
          content: 'Not good',
          sentiment: -0.6,
          moodScore: 2,
          tags: []
        }
      ]
      
      useDiaryStore.setState({ entries: store.entries })
      
      const shouldTrigger = useDiaryStore.getState().checkCalmingModeTrigger()
      expect(shouldTrigger).toBe(false)
    })

    it('should not trigger with slightly negative entries (>= -0.3)', () => {
      const store = useDiaryStore.getState()
      
      store.entries = [
        {
          id: 'entry3',
          userId: 'user1',
          date: Timestamp.now(),
          content: 'Okay day',
          sentiment: -0.2,
          moodScore: 4,
          tags: []
        },
        {
          id: 'entry2',
          userId: 'user1',
          date: Timestamp.fromMillis(Date.now() - 86400000),
          content: 'Meh',
          sentiment: -0.1,
          moodScore: 4.5,
          tags: []
        },
        {
          id: 'entry1',
          userId: 'user1',
          date: Timestamp.fromMillis(Date.now() - 2 * 86400000),
          content: 'Not bad',
          sentiment: -0.2,
          moodScore: 4,
          tags: []
        }
      ]
      
      useDiaryStore.setState({ entries: store.entries })
      
      const shouldTrigger = useDiaryStore.getState().checkCalmingModeTrigger()
      expect(shouldTrigger).toBe(false)
    })
  })

  describe('Weekly Summary Generation', () => {
    it('should calculate average mood correctly', async () => {
      const store = useDiaryStore.getState()
      
      const now = new Date()
      const dayOfWeek = now.getDay()
      const startOfWeek = new Date(now)
      startOfWeek.setDate(now.getDate() - dayOfWeek)
      
      store.entries = [
        {
          id: 'entry1',
          userId: 'user1',
          date: Timestamp.fromDate(startOfWeek),
          content: 'Good day',
          sentiment: 0.5,
          moodScore: 7.5,
          tags: []
        },
        {
          id: 'entry2',
          userId: 'user1',
          date: Timestamp.fromDate(new Date(startOfWeek.getTime() + 86400000)),
          content: 'Great day',
          sentiment: 0.7,
          moodScore: 8.5,
          tags: []
        },
        {
          id: 'entry3',
          userId: 'user1',
          date: Timestamp.fromDate(new Date(startOfWeek.getTime() + 2 * 86400000)),
          content: 'Okay day',
          sentiment: 0.2,
          moodScore: 6,
          tags: []
        }
      ]
      
      useDiaryStore.setState({ entries: store.entries })
      
      await useDiaryStore.getState().generateWeeklySummary()
      
      const summary = useDiaryStore.getState().weeklySummary
      
      expect(summary).not.toBeNull()
      expect(summary!.averageMood).toBeCloseTo((7.5 + 8.5 + 6) / 3, 1)
    })

    it('should extract highlights from positive entries', async () => {
      const store = useDiaryStore.getState()
      
      const now = new Date()
      const dayOfWeek = now.getDay()
      const startOfWeek = new Date(now)
      startOfWeek.setDate(now.getDate() - dayOfWeek)
      
      store.entries = [
        {
          id: 'entry1',
          userId: 'user1',
          date: Timestamp.fromDate(startOfWeek),
          content: 'Amazing day with great achievements!',
          sentiment: 0.8,
          moodScore: 9,
          tags: []
        },
        {
          id: 'entry2',
          userId: 'user1',
          date: Timestamp.fromDate(new Date(startOfWeek.getTime() + 86400000)),
          content: 'Wonderful experience today',
          sentiment: 0.6,
          moodScore: 8,
          tags: []
        },
        {
          id: 'entry3',
          userId: 'user1',
          date: Timestamp.fromDate(new Date(startOfWeek.getTime() + 2 * 86400000)),
          content: 'Bad day',
          sentiment: -0.5,
          moodScore: 2.5,
          tags: []
        }
      ]
      
      useDiaryStore.setState({ entries: store.entries })
      
      await useDiaryStore.getState().generateWeeklySummary()
      
      const summary = useDiaryStore.getState().weeklySummary
      
      expect(summary).not.toBeNull()
      expect(summary!.highlights.length).toBe(2) // Only entries with sentiment > 0.5
    })

    it('should identify stress patterns', async () => {
      const store = useDiaryStore.getState()
      
      const now = new Date()
      const dayOfWeek = now.getDay()
      const startOfWeek = new Date(now)
      startOfWeek.setDate(now.getDate() - dayOfWeek)
      
      // Create 3 consecutive days with low mood (< 4)
      store.entries = [
        {
          id: 'entry1',
          userId: 'user1',
          date: Timestamp.fromDate(startOfWeek),
          content: 'Bad day',
          sentiment: -0.5,
          moodScore: 2.5,
          tags: []
        },
        {
          id: 'entry2',
          userId: 'user1',
          date: Timestamp.fromDate(new Date(startOfWeek.getTime() + 86400000)),
          content: 'Still bad',
          sentiment: -0.6,
          moodScore: 2,
          tags: []
        },
        {
          id: 'entry3',
          userId: 'user1',
          date: Timestamp.fromDate(new Date(startOfWeek.getTime() + 2 * 86400000)),
          content: 'Not good',
          sentiment: -0.4,
          moodScore: 3,
          tags: []
        }
      ]
      
      useDiaryStore.setState({ entries: store.entries })
      
      await useDiaryStore.getState().generateWeeklySummary()
      
      const summary = useDiaryStore.getState().weeklySummary
      
      expect(summary).not.toBeNull()
      expect(summary!.stressPatterns.length).toBeGreaterThan(0)
    })

    it('should return null summary when no entries this week', async () => {
      const store = useDiaryStore.getState()
      
      // Entry from last month
      const lastMonth = new Date()
      lastMonth.setMonth(lastMonth.getMonth() - 1)
      
      store.entries = [
        {
          id: 'entry1',
          userId: 'user1',
          date: Timestamp.fromDate(lastMonth),
          content: 'Old entry',
          sentiment: 0.5,
          moodScore: 7.5,
          tags: []
        }
      ]
      
      useDiaryStore.setState({ entries: store.entries })
      
      await useDiaryStore.getState().generateWeeklySummary()
      
      const summary = useDiaryStore.getState().weeklySummary
      
      expect(summary).toBeNull()
    })
  })

  describe('Get Recent Entries', () => {
    it('should return requested number of entries', () => {
      const store = useDiaryStore.getState()
      
      store.entries = [
        {
          id: 'entry1',
          userId: 'user1',
          date: Timestamp.now(),
          content: 'Entry 1',
          sentiment: 0,
          moodScore: 5,
          tags: []
        },
        {
          id: 'entry2',
          userId: 'user1',
          date: Timestamp.fromMillis(Date.now() - 86400000),
          content: 'Entry 2',
          sentiment: 0,
          moodScore: 5,
          tags: []
        },
        {
          id: 'entry3',
          userId: 'user1',
          date: Timestamp.fromMillis(Date.now() - 2 * 86400000),
          content: 'Entry 3',
          sentiment: 0,
          moodScore: 5,
          tags: []
        }
      ]
      
      useDiaryStore.setState({ entries: store.entries })
      
      const recent = useDiaryStore.getState().getRecentEntries(2)
      
      expect(recent.length).toBe(2)
      expect(recent[0].id).toBe('entry1')
      expect(recent[1].id).toBe('entry2')
    })

    it('should return all entries if count exceeds total', () => {
      const store = useDiaryStore.getState()
      
      store.entries = [
        {
          id: 'entry1',
          userId: 'user1',
          date: Timestamp.now(),
          content: 'Entry 1',
          sentiment: 0,
          moodScore: 5,
          tags: []
        }
      ]
      
      useDiaryStore.setState({ entries: store.entries })
      
      const recent = useDiaryStore.getState().getRecentEntries(10)
      
      expect(recent.length).toBe(1)
    })
  })
})
