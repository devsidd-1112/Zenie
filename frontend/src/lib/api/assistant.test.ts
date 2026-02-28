/**
 * AI Assistant API Tests
 * 
 * Tests for the AI assistant API functions
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { 
  sendMessageToAI, 
  saveChatMessage, 
  loadChatHistory,
  sendAndPersistMessage,
  getFallbackResponse,
  RateLimitError,
  AIServiceError,
  type AIContext
} from './assistant'

// Mock Firebase
vi.mock('../../firebase.config', () => ({
  functions: {},
  db: {}
}))

vi.mock('firebase/functions', () => ({
  httpsCallable: vi.fn()
}))

vi.mock('firebase/firestore', () => ({
  collection: vi.fn(),
  addDoc: vi.fn(),
  query: vi.fn(),
  orderBy: vi.fn(),
  limit: vi.fn(),
  getDocs: vi.fn(),
  Timestamp: {
    now: vi.fn(() => ({ toMillis: () => Date.now() }))
  }
}))

describe('AI Assistant API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getFallbackResponse', () => {
    it('should return task-related fallback for task queries', () => {
      const response = getFallbackResponse('help me with my tasks')
      expect(response.response).toContain('task list')
      expect(response.response).toContain('Tasks tab')
    })

    it('should return focus-related fallback for focus queries', () => {
      const response = getFallbackResponse('I need to focus')
      expect(response.response).toContain('focus session')
      expect(response.response).toContain('Focus tab')
    })

    it('should return exam-related fallback for exam queries', () => {
      const response = getFallbackResponse('when is my exam')
      expect(response.response).toContain('exam countdown')
      expect(response.response).toContain('Exam tab')
    })

    it('should return generic fallback for other queries', () => {
      const response = getFallbackResponse('hello')
      expect(response.response).toContain('try again')
    })

    it('should always include base message', () => {
      const response = getFallbackResponse('test')
      expect(response.response).toContain("I'm having trouble connecting")
    })

    it('should return empty suggestions array', () => {
      const response = getFallbackResponse('test')
      expect(response.suggestions).toEqual([])
    })
  })

  describe('Error Classes', () => {
    it('should create RateLimitError with default message', () => {
      const error = new RateLimitError()
      expect(error.name).toBe('RateLimitError')
      expect(error.message).toContain('Rate limit exceeded')
      expect(error.message).toContain('50 requests per hour')
    })

    it('should create RateLimitError with custom message', () => {
      const customMessage = 'Custom rate limit message'
      const error = new RateLimitError(customMessage)
      expect(error.message).toBe(customMessage)
    })

    it('should create AIServiceError with default message', () => {
      const error = new AIServiceError()
      expect(error.name).toBe('AIServiceError')
      expect(error.message).toContain('AI assistant temporarily unavailable')
    })

    it('should create AIServiceError with custom message', () => {
      const customMessage = 'Custom service error'
      const error = new AIServiceError(customMessage)
      expect(error.message).toBe(customMessage)
    })
  })

  describe('AIContext Type', () => {
    it('should accept valid context structure', () => {
      const context: AIContext = {
        tasks: [
          {
            title: 'Test Task',
            deadline: new Date(),
            status: 'pending',
            priority: 5
          }
        ],
        apeState: {
          tone: 'friendly',
          moodScore: 7,
          lazinessScore: 3,
          examMode: false
        },
        exams: [
          {
            name: 'Math Exam',
            date: new Date()
          }
        ],
        analytics: {
          productivityScore: 75,
          focusTime: 120
        },
        recentDiary: [
          {
            sentiment: 0.5,
            moodScore: 7
          }
        ]
      }

      expect(context).toBeDefined()
      expect(context.tasks).toHaveLength(1)
      expect(context.apeState?.tone).toBe('friendly')
    })

    it('should accept partial context', () => {
      const context: AIContext = {
        tasks: []
      }

      expect(context).toBeDefined()
      expect(context.tasks).toEqual([])
    })

    it('should accept empty context', () => {
      const context: AIContext = {}

      expect(context).toBeDefined()
    })
  })
})
