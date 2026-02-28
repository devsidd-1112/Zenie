/**
 * AI Assistant API
 * 
 * Provides a clean interface for interacting with the AI assistant
 * Handles rate limiting, error handling, and message persistence
 */

import { httpsCallable, HttpsCallableResult } from 'firebase/functions'
import { functions, db } from '../../firebase.config'
import { collection, addDoc, query, orderBy, limit, getDocs, Timestamp } from 'firebase/firestore'

/**
 * AI Request Context
 */
export interface AIContext {
  tasks?: Array<{
    title: string
    deadline: any
    status: string
    priority: number
  }>
  apeState?: {
    tone: string
    moodScore: number
    lazinessScore: number
    examMode?: boolean
  }
  exams?: Array<{
    name: string
    date: any
  }>
  analytics?: {
    productivityScore: number
    focusTime: number
  } | null
  recentDiary?: Array<{
    sentiment: number
    moodScore: number
  }>
}

/**
 * AI Response
 */
export interface AIResponse {
  response: string
  suggestions?: string[]
}

/**
 * Chat Message
 */
export interface ChatMessage {
  id?: string
  userId: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Timestamp
  context?: AIContext
}

/**
 * Rate limit error
 */
export class RateLimitError extends Error {
  constructor(message: string = 'Rate limit exceeded. Maximum 50 requests per hour.') {
    super(message)
    this.name = 'RateLimitError'
  }
}

/**
 * AI service unavailable error
 */
export class AIServiceError extends Error {
  constructor(message: string = 'AI assistant temporarily unavailable') {
    super(message)
    this.name = 'AIServiceError'
  }
}

/**
 * Send message to AI assistant
 * 
 * @param userId - User ID
 * @param message - User message
 * @param context - User context (tasks, apeState, etc.)
 * @returns AI response with message and suggestions
 * @throws RateLimitError if rate limit exceeded
 * @throws AIServiceError if service unavailable
 */
export async function sendMessageToAI(
  userId: string,
  message: string,
  context: AIContext
): Promise<AIResponse> {
  try {
    // Call cloud function
    const generateAIResponse = httpsCallable<
      { message: string; userContext: AIContext },
      AIResponse
    >(functions, 'generateAIResponse')

    const result: HttpsCallableResult<AIResponse> = await generateAIResponse({
      message,
      userContext: context
    })

    return result.data
  } catch (error: any) {
    console.error('AI request error:', error)

    // Handle specific error codes
    if (error.code === 'functions/resource-exhausted') {
      throw new RateLimitError()
    }

    if (error.code === 'functions/unavailable' || error.code === 'functions/deadline-exceeded') {
      throw new AIServiceError()
    }

    if (error.code === 'functions/unauthenticated') {
      throw new Error('Authentication required. Please log in again.')
    }

    // Generic error
    throw new AIServiceError('Failed to get AI response. Please try again.')
  }
}

/**
 * Save chat message to Firestore
 * 
 * @param userId - User ID
 * @param role - Message role (user or assistant)
 * @param content - Message content
 * @param context - Optional context for user messages
 * @returns Message ID
 */
export async function saveChatMessage(
  userId: string,
  role: 'user' | 'assistant',
  content: string,
  context?: AIContext
): Promise<string> {
  try {
    const messagesRef = collection(db, 'chatMessages', userId, 'messages')
    
    const message: Omit<ChatMessage, 'id'> = {
      userId,
      role,
      content,
      timestamp: Timestamp.now(),
      ...(context && { context })
    }

    const docRef = await addDoc(messagesRef, message)
    return docRef.id
  } catch (error) {
    console.error('Error saving chat message:', error)
    throw new Error('Failed to save message')
  }
}

/**
 * Load chat history from Firestore
 * 
 * @param userId - User ID
 * @param messageLimit - Maximum number of messages to load (default: 50)
 * @returns Array of chat messages
 */
export async function loadChatHistory(
  userId: string,
  messageLimit: number = 50
): Promise<ChatMessage[]> {
  try {
    const messagesRef = collection(db, 'chatMessages', userId, 'messages')
    const q = query(messagesRef, orderBy('timestamp', 'desc'), limit(messageLimit))
    
    const snapshot = await getDocs(q)
    
    const messages: ChatMessage[] = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as ChatMessage))

    // Return in chronological order (oldest first)
    return messages.reverse()
  } catch (error) {
    console.error('Error loading chat history:', error)
    return []
  }
}

/**
 * Send message and persist to Firestore
 * 
 * This is a convenience function that combines sending a message to AI
 * and persisting both user and assistant messages to Firestore
 * 
 * @param userId - User ID
 * @param message - User message
 * @param context - User context
 * @returns AI response
 */
export async function sendAndPersistMessage(
  userId: string,
  message: string,
  context: AIContext
): Promise<AIResponse> {
  // Save user message
  await saveChatMessage(userId, 'user', message, context)

  // Get AI response
  const response = await sendMessageToAI(userId, message, context)

  // Save assistant response
  await saveChatMessage(userId, 'assistant', response.response)

  return response
}

/**
 * Get fallback response when AI is unavailable
 * 
 * @param message - User message
 * @returns Fallback response
 */
export function getFallbackResponse(message: string): AIResponse {
  const messageLower = message.toLowerCase()

  let response = "I'm having trouble connecting right now. "

  if (messageLower.includes('task') || messageLower.includes('todo')) {
    response += "Try checking your task list in the Tasks tab!"
  } else if (messageLower.includes('focus')) {
    response += "Try starting a focus session in the Focus tab!"
  } else if (messageLower.includes('exam')) {
    response += "Check your exam countdown in the Exam tab!"
  } else {
    response += "Please try again in a moment!"
  }

  return {
    response,
    suggestions: []
  }
}
