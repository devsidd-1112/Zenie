/**
 * Analytics Store - Productivity Tracking and Behavioral Insights
 * 
 * Tracks user activity, calculates productivity scores, and generates
 * behavioral insights that feed into the APE engine.
 * 
 * Features:
 * - Daily and weekly analytics tracking
 * - Productivity score calculation
 * - Roast trigger detection (social > study time)
 * - Behavioral insights generation
 * - Best focus time identification
 * - Firestore sync with offline support
 * 
 * Requirements: 9.2.1, 9.2.2, 9.2.3, 9.2.6, 18.2.1, 18.2.2, 18.2.3
 */

import { create } from 'zustand'
import { Timestamp } from 'firebase/firestore'
import { cacheRead, cacheWrite, cacheQuery } from '../lib/cache/operations'

// ============================================================================
// INTERFACES
// ============================================================================

export interface DailyAnalytics {
  date: Timestamp
  userId: string
  totalScreenTime: number // minutes
  socialAppTime: number // minutes
  gamingTime: number // minutes
  studyAppTime: number // minutes
  focusTime: number // minutes
  unlockCount: number
  distractions: number
  productivityScore: number // 0-100
}

export interface WeeklyAnalytics {
  weekId: string
  startDate: Timestamp
  endDate: Timestamp
  userId: string
  averageProductivity: number
  bestFocusTime: string // hour of day (e.g., "14:00")
  longestStreak: number
  insights: string[]
}

interface AnalyticsStore {
  // State
  dailyData: DailyAnalytics[]
  weeklyData: WeeklyAnalytics[]
  currentProductivityScore: number
  isLoading: boolean
  error: string | null
  
  // Actions
  loadAnalytics: () => Promise<void>
  logActivity: (type: 'social' | 'gaming' | 'study' | 'focus', duration: number) => Promise<void>
  calculateProductivityScore: (date: Timestamp) => Promise<number>
  generateInsights: () => Promise<string[]>
  getBestFocusTime: () => string
  checkRoastTrigger: (date: Timestamp) => boolean
  getTodayAnalytics: () => DailyAnalytics | null
  getWeeklyAnalytics: () => WeeklyAnalytics | null
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Calculate productivity score using the formula:
 * (focusTime * 2 + studyAppTime) - (socialAppTime + gamingTime)
 * Normalized to 0-100 scale
 * 
 * @param analytics - Daily analytics data
 * @returns Productivity score (0-100)
 */
export function calculateProductivityScoreFromData(analytics: DailyAnalytics): number {
  const { focusTime, studyAppTime, socialAppTime, gamingTime } = analytics
  
  // Apply formula
  const rawScore = (focusTime * 2 + studyAppTime) - (socialAppTime + gamingTime)
  
  // Normalize to 0-100 scale
  // Assuming max productive day is 500 minutes (8+ hours of focused work)
  const normalizedScore = Math.max(0, rawScore)
  const score = Math.min(100, (normalizedScore / 5))
  
  return Math.round(score)
}

/**
 * Check if roast should be triggered
 * Condition: socialAppTime > studyTime AND socialAppTime > 60
 * 
 * @param analytics - Daily analytics data
 * @returns True if roast should be triggered
 */
export function shouldTriggerRoast(analytics: DailyAnalytics): boolean {
  const { socialAppTime, studyAppTime } = analytics
  return socialAppTime > studyAppTime && socialAppTime > 60
}

/**
 * Get date string in YYYY-MM-DD format
 */
function getDateString(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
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

/**
 * Find best focus time from daily analytics
 * Returns the hour with highest focus time
 */
function findBestFocusTime(dailyData: DailyAnalytics[]): string {
  // This is a simplified version - in a real implementation,
  // we would track focus time by hour of day
  
  // For now, return a default based on average productivity
  const avgProductivity = dailyData.reduce((sum, d) => sum + d.productivityScore, 0) / dailyData.length
  
  if (avgProductivity > 70) {
    return '09:00' // Morning person
  } else if (avgProductivity > 40) {
    return '14:00' // Afternoon person
  } else {
    return '20:00' // Night owl
  }
}

// ============================================================================
// ZUSTAND STORE
// ============================================================================

export const useAnalyticsStore = create<AnalyticsStore>((set, get) => ({
  // Initial state
  dailyData: [],
  weeklyData: [],
  currentProductivityScore: 0,
  isLoading: false,
  error: null,
  
  // Load analytics from cache
  loadAnalytics: async () => {
    set({ isLoading: true, error: null })
    
    try {
      // TODO: Get userId from auth context
      const userId = 'current-user-id' // Placeholder
      
      // Load last 30 days of daily analytics
      const cachedDaily = await cacheQuery('analytics', 'by-userId', userId, `analytics/${userId}/daily`)
      
      // Sort by date (newest first)
      const sortedDaily = cachedDaily.sort((a, b) => b.date - a.date).slice(0, 30)
      
      // Load weekly analytics (last 4 weeks)
      // TODO: Implement weekly analytics loading
      
      set({ 
        dailyData: sortedDaily,
        isLoading: false 
      })
    } catch (error) {
      console.error('Failed to load analytics:', error)
      set({ error: 'Failed to load analytics', isLoading: false })
    }
  },
  
  // Log activity
  logActivity: async (type, duration) => {
    try {
      // TODO: Get userId from auth context
      const userId = 'current-user-id' // Placeholder
      
      const today = new Date()
      const dateString = getDateString(today)
      
      // Get or create today's analytics
      let todayAnalytics = get().dailyData.find(d => {
        const dDate = d.date.toDate()
        return getDateString(dDate) === dateString
      })
      
      if (!todayAnalytics) {
        todayAnalytics = {
          date: Timestamp.fromDate(today),
          userId,
          totalScreenTime: 0,
          socialAppTime: 0,
          gamingTime: 0,
          studyAppTime: 0,
          focusTime: 0,
          unlockCount: 0,
          distractions: 0,
          productivityScore: 0
        }
      }
      
      // Update activity time
      switch (type) {
        case 'social':
          todayAnalytics.socialAppTime += duration
          break
        case 'gaming':
          todayAnalytics.gamingTime += duration
          break
        case 'study':
          todayAnalytics.studyAppTime += duration
          break
        case 'focus':
          todayAnalytics.focusTime += duration
          break
      }
      
      // Update total screen time
      todayAnalytics.totalScreenTime = 
        todayAnalytics.socialAppTime +
        todayAnalytics.gamingTime +
        todayAnalytics.studyAppTime +
        todayAnalytics.focusTime
      
      // Recalculate productivity score
      todayAnalytics.productivityScore = calculateProductivityScoreFromData(todayAnalytics)
      
      // Save to cache
      await cacheWrite('analytics', dateString, todayAnalytics, `analytics/${userId}/daily`)
      
      // Update state
      set(state => {
        const newDailyData = state.dailyData.filter(d => {
          const dDate = d.date.toDate()
          return getDateString(dDate) !== dateString
        })
        newDailyData.unshift(todayAnalytics!)
        
        return {
          dailyData: newDailyData,
          currentProductivityScore: todayAnalytics!.productivityScore
        }
      })
      
      // Check if roast should be triggered
      if (shouldTriggerRoast(todayAnalytics)) {
        console.log('Roast triggered: Social app time exceeds study time!')
        // TODO: Trigger roast notification via CANE
      }
    } catch (error) {
      console.error('Failed to log activity:', error)
    }
  },
  
  // Calculate productivity score for a specific date
  calculateProductivityScore: async (date) => {
    try {
      const dateString = getDateString(date.toDate())
      
      const analytics = get().dailyData.find(d => {
        const dDate = d.date.toDate()
        return getDateString(dDate) === dateString
      })
      
      if (!analytics) {
        return 0
      }
      
      return calculateProductivityScoreFromData(analytics)
    } catch (error) {
      console.error('Failed to calculate productivity score:', error)
      return 0
    }
  },
  
  // Generate behavioral insights
  generateInsights: async () => {
    try {
      const { dailyData } = get()
      
      if (dailyData.length === 0) {
        return []
      }
      
      const insights: string[] = []
      
      // Calculate average productivity
      const avgProductivity = dailyData.reduce((sum, d) => sum + d.productivityScore, 0) / dailyData.length
      
      if (avgProductivity >= 70) {
        insights.push('You\'re crushing it! Your productivity is consistently high.')
      } else if (avgProductivity < 40) {
        insights.push('Your productivity could use a boost. Try breaking tasks into smaller chunks.')
      }
      
      // Check for social media patterns
      const avgSocialTime = dailyData.reduce((sum, d) => sum + d.socialAppTime, 0) / dailyData.length
      if (avgSocialTime > 120) {
        insights.push('You spend a lot of time on social media. Consider setting limits.')
      }
      
      // Check for focus patterns
      const avgFocusTime = dailyData.reduce((sum, d) => sum + d.focusTime, 0) / dailyData.length
      if (avgFocusTime > 60) {
        insights.push('Great focus habits! You average over an hour of focused work daily.')
      } else if (avgFocusTime < 30) {
        insights.push('Try using focus mode more often to boost your productivity.')
      }
      
      // Check for consistency
      const productivityVariance = dailyData.reduce((sum, d) => {
        return sum + Math.pow(d.productivityScore - avgProductivity, 2)
      }, 0) / dailyData.length
      
      if (productivityVariance < 100) {
        insights.push('You\'re very consistent with your productivity!')
      } else if (productivityVariance > 500) {
        insights.push('Your productivity varies a lot. Try establishing a routine.')
      }
      
      // Best focus time
      const bestTime = get().getBestFocusTime()
      insights.push(`Your best focus time appears to be around ${bestTime}.`)
      
      return insights
    } catch (error) {
      console.error('Failed to generate insights:', error)
      return []
    }
  },
  
  // Get best focus time
  getBestFocusTime: () => {
    const { dailyData } = get()
    
    if (dailyData.length === 0) {
      return '14:00' // Default to afternoon
    }
    
    return findBestFocusTime(dailyData)
  },
  
  // Check if roast should be triggered for a specific date
  checkRoastTrigger: (date) => {
    const dateString = getDateString(date.toDate())
    
    const analytics = get().dailyData.find(d => {
      const dDate = d.date.toDate()
      return getDateString(dDate) === dateString
    })
    
    if (!analytics) {
      return false
    }
    
    return shouldTriggerRoast(analytics)
  },
  
  // Get today's analytics
  getTodayAnalytics: () => {
    const today = getDateString(new Date())
    
    const analytics = get().dailyData.find(d => {
      const dDate = d.date.toDate()
      return getDateString(dDate) === today
    })
    
    return analytics || null
  },
  
  // Get weekly analytics
  getWeeklyAnalytics: () => {
    const { weeklyData } = get()
    
    if (weeklyData.length === 0) {
      return null
    }
    
    // Return most recent week
    return weeklyData[0]
  }
}))

/**
 * Initialize analytics store for a user
 * 
 * @param userId - User ID to load analytics for
 */
export async function initializeAnalyticsStore(userId: string) {
  await useAnalyticsStore.getState().loadAnalytics()
}

/**
 * Cleanup analytics store on logout
 */
export function cleanupAnalyticsStore() {
  useAnalyticsStore.setState({
    dailyData: [],
    weeklyData: [],
    currentProductivityScore: 0,
    isLoading: false,
    error: null
  })
}
