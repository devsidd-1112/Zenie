/**
 * API Module
 * 
 * Centralized API functions for the Zenie app
 */

export {
  sendMessageToAI,
  saveChatMessage,
  loadChatHistory,
  sendAndPersistMessage,
  getFallbackResponse,
  RateLimitError,
  AIServiceError
} from './assistant'

export type {
  AIContext,
  AIResponse,
  ChatMessage
} from './assistant'
