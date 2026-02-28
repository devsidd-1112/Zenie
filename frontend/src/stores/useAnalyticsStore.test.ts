import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { useAnalyticsStore, calculateProductivityScoreFromData, shouldTriggerRoast } from './useAnalyticsStore'
import { Timestamp } from 'firebase/firestore'
import 'fake-indexeddb/auto'

// Mock cache operations
vi.mock('../lib/cache/operations', () => ({
  cacheRead: vi.fn(),
  cacheWrite: vi.fn(),
  cacheDelete: vi.fn(),
  cacheQuery: vi.fn().mockResolvedValue([])
}))

describe('Analytics Store', () => {
  beforeEach(() => {
    // Reset store state
    useAnalyticsStore.setState({
      dailyData: [],
      weeklyData: [],
      currentProductivityScore: 0,
      isLoading: false,
      error: null
    })
  })

  afterEach(() => {
    // Clean up
    useAnalyticsStore.setState({
      dailyData: [],
      weeklyData: [],
      currentProductivityScore: 0,
      isLoading: false,
      error: null
    })
  })

  describe('Productivity Score Calculation', () => {
    it('should calculate productivity score correctly with positive values', () => {
      const analytics = {
        date: Timestamp.now(),
        userId: 'user1',
        totalScreenTime: 300,
        socialAppTime: 30,
        gamingTime: 20,
        studyAppTime: 100,
        focusTime: 150,
        unlockCount: 50,
        distractions: 5,
        productivityScore: 0
      }
      
      // Formula: (focusTime * 2 + studyAppTime) - (socialAppTime + gamingTime)
      // (150 * 2 + 100) - (30 + 20) = 400 - 50 = 350
      // Normalized: min(100, 350 / 5) = min(100, 70) = 70
      const score = calculateProductivityScoreFromData(analytics)
      
      expect(score).toBe(70)
    })

    it('should calculate productivity score correctly with high focus time', () => {
      const analytics = {
        date: Timestamp.now(),
        userId: 'user1',
        totalScreenTime: 500,
        socialAppTime: 0,
        gamingTime: 0,
        studyAppTime: 200,
        focusTime: 300,
        unlockCount: 20,
        distractions: 2,
        productivityScore: 0
      }
      
      // Formula: (300 * 2 + 200) - (0 + 0) = 800
      // Normalized: min(100, 800 / 5) = min(100, 160) = 100
      const score = calculateProductivityScoreFromData(analytics)
      
      expect(score).toBe(100)
    })

    it('should return 0 for negative productivity', () => {
      const analytics = {
        date: Timestamp.now(),
        userId: 'user1',
        totalScreenTime: 300,
        socialAppTime: 200,
        gamingTime: 150,
        studyAppTime: 20,
        focusTime: 10,
        unlockCount: 100,
        distractions: 20,
        productivityScore: 0
      }
      
      // Formula: (10 * 2 + 20) - (200 + 150) = 40 - 350 = -310
      // Normalized: max(0, -310) = 0
      const score = calculateProductivityScoreFromData(analytics)
      
      expect(score).toBe(0)
    })

    it('should handle zero values', () => {
      const analytics = {
        date: Timestamp.now(),
        userId: 'user1',
        totalScreenTime: 0,
        socialAppTime: 0,
        gamingTime: 0,
        studyAppTime: 0,
        focusTime: 0,
        unlockCount: 0,
        distractions: 0,
        productivityScore: 0
      }
      
      const score = calculateProductivityScoreFromData(analytics)
      
      expect(score).toBe(0)
    })

    it('should cap score at 100', () => {
      const analytics = {
        date: Timestamp.now(),
        userId: 'user1',
        totalScreenTime: 1000,
        socialAppTime: 0,
        gamingTime: 0,
        studyAppTime: 500,
        focusTime: 500,
        unlockCount: 10,
        distractions: 1,
        productivityScore: 0
      }
      
      // Formula: (500 * 2 + 500) - 0 = 1500
      // Normalized: min(100, 1500 / 5) = min(100, 300) = 100
      const score = calculateProductivityScoreFromData(analytics)
      
      expect(score).toBe(100)
    })
  })

  describe('Roast Trigger', () => {
    it('should trigger roast when social > study and social > 60', () => {
      const analytics = {
        date: Timestamp.now(),
        userId: 'user1',
        totalScreenTime: 200,
        socialAppTime: 120,
        gamingTime: 20,
        studyAppTime: 60,
        focusTime: 0,
        unlockCount: 80,
        distractions: 10,
        productivityScore: 0
      }
      
      const shouldTrigger = shouldTriggerRoast(analytics)
      
      expect(shouldTrigger).toBe(true)
    })

    it('should not trigger roast when social <= study', () => {
      const analytics = {
        date: Timestamp.now(),
        userId: 'user1',
        totalScreenTime: 200,
        socialAppTime: 60,
        gamingTime: 20,
        studyAppTime: 120,
        focusTime: 0,
        unlockCount: 50,
        distractions: 5,
        productivityScore: 0
      }
      
      const shouldTrigger = shouldTriggerRoast(analytics)
      
      expect(shouldTrigger).toBe(false)
    })

    it('should not trigger roast when social <= 60', () => {
      const analytics = {
        date: Timestamp.now(),
        userId: 'user1',
        totalScreenTime: 100,
        socialAppTime: 50,
        gamingTime: 10,
        studyAppTime: 40,
        focusTime: 0,
        unlockCount: 30,
        distractions: 3,
        productivityScore: 0
      }
      
      const shouldTrigger = shouldTriggerRoast(analytics)
      
      expect(shouldTrigger).toBe(false)
    })

    it('should not trigger roast when both conditions not met', () => {
      const analytics = {
        date: Timestamp.now(),
        userId: 'user1',
        totalScreenTime: 100,
        socialAppTime: 30,
        gamingTime: 10,
        studyAppTime: 60,
        focusTime: 0,
        unlockCount: 20,
        distractions: 2,
        productivityScore: 0
      }
      
      const shouldTrigger = shouldTriggerRoast(analytics)
      
      expect(shouldTrigger).toBe(false)
    })

    it('should trigger roast at exactly 61 minutes', () => {
      const analytics = {
        date: Timestamp.now(),
        userId: 'user1',
        totalScreenTime: 100,
        socialAppTime: 61,
        gamingTime: 0,
        studyAppTime: 39,
        focusTime: 0,
        unlockCount: 40,
        distractions: 5,
        productivityScore: 0
      }
      
      const shouldTrigger = shouldTriggerRoast(analytics)
      
      expect(shouldTrigger).toBe(true)
    })
  })

  describe('Insights Generation', () => {
    it('should generate positive insight for high productivity', async () => {
      const store = useAnalyticsStore.getState()
      
      store.dailyData = [
        {
          date: Timestamp.now(),
          userId: 'user1',
          totalScreenTime: 400,
          socialAppTime: 20,
          gamingTime: 10,
          studyAppTime: 150,
          focusTime: 220,
          unlockCount: 30,
          distractions: 3,
          productivityScore: 85
        },
        {
          date: Timestamp.fromMillis(Date.now() - 86400000),
          userId: 'user1',
          totalScreenTime: 380,
          socialAppTime: 25,
          gamingTime: 15,
          studyAppTime: 140,
          focusTime: 200,
          unlockCount: 35,
          distractions: 4,
          productivityScore: 78
        }
      ]
      
      useAnalyticsStore.setState({ dailyData: store.dailyData })
      
      const insights = await useAnalyticsStore.getState().generateInsights()
      
      expect(insights.length).toBeGreaterThan(0)
      expect(insights.some(i => i.includes('crushing it') || i.includes('consistently high'))).toBe(true)
    })

    it('should generate improvement insight for low productivity', async () => {
      const store = useAnalyticsStore.getState()
      
      store.dailyData = [
        {
          date: Timestamp.now(),
          userId: 'user1',
          totalScreenTime: 300,
          socialAppTime: 150,
          gamingTime: 100,
          studyAppTime: 30,
          focusTime: 20,
          unlockCount: 100,
          distractions: 15,
          productivityScore: 20
        },
        {
          date: Timestamp.fromMillis(Date.now() - 86400000),
          userId: 'user1',
          totalScreenTime: 320,
          socialAppTime: 160,
          gamingTime: 110,
          studyAppTime: 30,
          focusTime: 20,
          unlockCount: 110,
          distractions: 18,
          productivityScore: 18
        }
      ]
      
      useAnalyticsStore.setState({ dailyData: store.dailyData })
      
      const insights = await useAnalyticsStore.getState().generateInsights()
      
      expect(insights.length).toBeGreaterThan(0)
      expect(insights.some(i => i.includes('boost') || i.includes('smaller chunks'))).toBe(true)
    })

    it('should generate social media warning for high usage', async () => {
      const store = useAnalyticsStore.getState()
      
      store.dailyData = [
        {
          date: Timestamp.now(),
          userId: 'user1',
          totalScreenTime: 400,
          socialAppTime: 200,
          gamingTime: 50,
          studyAppTime: 100,
          focusTime: 50,
          unlockCount: 120,
          distractions: 20,
          productivityScore: 40
        },
        {
          date: Timestamp.fromMillis(Date.now() - 86400000),
          userId: 'user1',
          totalScreenTime: 380,
          socialAppTime: 180,
          gamingTime: 60,
          studyAppTime: 90,
          focusTime: 50,
          unlockCount: 115,
          distractions: 18,
          productivityScore: 38
        }
      ]
      
      useAnalyticsStore.setState({ dailyData: store.dailyData })
      
      const insights = await useAnalyticsStore.getState().generateInsights()
      
      expect(insights.length).toBeGreaterThan(0)
      expect(insights.some(i => i.includes('social media') && i.includes('limits'))).toBe(true)
    })

    it('should return empty array when no data', async () => {
      const insights = await useAnalyticsStore.getState().generateInsights()
      
      expect(insights).toEqual([])
    })
  })

  describe('Best Focus Time', () => {
    it('should return morning time for high productivity', () => {
      const store = useAnalyticsStore.getState()
      
      store.dailyData = [
        {
          date: Timestamp.now(),
          userId: 'user1',
          totalScreenTime: 400,
          socialAppTime: 20,
          gamingTime: 10,
          studyAppTime: 150,
          focusTime: 220,
          unlockCount: 30,
          distractions: 3,
          productivityScore: 85
        }
      ]
      
      useAnalyticsStore.setState({ dailyData: store.dailyData })
      
      const bestTime = useAnalyticsStore.getState().getBestFocusTime()
      
      expect(bestTime).toBe('09:00')
    })

    it('should return afternoon time for medium productivity', () => {
      const store = useAnalyticsStore.getState()
      
      store.dailyData = [
        {
          date: Timestamp.now(),
          userId: 'user1',
          totalScreenTime: 300,
          socialAppTime: 50,
          gamingTime: 30,
          studyAppTime: 100,
          focusTime: 120,
          unlockCount: 50,
          distractions: 8,
          productivityScore: 55
        }
      ]
      
      useAnalyticsStore.setState({ dailyData: store.dailyData })
      
      const bestTime = useAnalyticsStore.getState().getBestFocusTime()
      
      expect(bestTime).toBe('14:00')
    })

    it('should return evening time for low productivity', () => {
      const store = useAnalyticsStore.getState()
      
      store.dailyData = [
        {
          date: Timestamp.now(),
          userId: 'user1',
          totalScreenTime: 300,
          socialAppTime: 150,
          gamingTime: 100,
          studyAppTime: 30,
          focusTime: 20,
          unlockCount: 100,
          distractions: 15,
          productivityScore: 20
        }
      ]
      
      useAnalyticsStore.setState({ dailyData: store.dailyData })
      
      const bestTime = useAnalyticsStore.getState().getBestFocusTime()
      
      expect(bestTime).toBe('20:00')
    })

    it('should return default when no data', () => {
      const bestTime = useAnalyticsStore.getState().getBestFocusTime()
      
      expect(bestTime).toBe('14:00')
    })
  })

  describe('Get Today Analytics', () => {
    it('should return today\'s analytics when available', () => {
      const store = useAnalyticsStore.getState()
      
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      
      store.dailyData = [
        {
          date: Timestamp.fromDate(today),
          userId: 'user1',
          totalScreenTime: 200,
          socialAppTime: 50,
          gamingTime: 30,
          studyAppTime: 70,
          focusTime: 50,
          unlockCount: 40,
          distractions: 5,
          productivityScore: 50
        }
      ]
      
      useAnalyticsStore.setState({ dailyData: store.dailyData })
      
      const todayAnalytics = useAnalyticsStore.getState().getTodayAnalytics()
      
      expect(todayAnalytics).not.toBeNull()
      expect(todayAnalytics!.userId).toBe('user1')
    })

    it('should return null when no data for today', () => {
      const store = useAnalyticsStore.getState()
      
      const yesterday = new Date()
      yesterday.setDate(yesterday.getDate() - 1)
      yesterday.setHours(0, 0, 0, 0)
      
      store.dailyData = [
        {
          date: Timestamp.fromDate(yesterday),
          userId: 'user1',
          totalScreenTime: 200,
          socialAppTime: 50,
          gamingTime: 30,
          studyAppTime: 70,
          focusTime: 50,
          unlockCount: 40,
          distractions: 5,
          productivityScore: 50
        }
      ]
      
      useAnalyticsStore.setState({ dailyData: store.dailyData })
      
      const todayAnalytics = useAnalyticsStore.getState().getTodayAnalytics()
      
      expect(todayAnalytics).toBeNull()
    })
  })
})
