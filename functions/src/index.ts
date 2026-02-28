/**
 * Cloud Functions for Zenie App
 * 
 * This file exports all Cloud Functions for the Zenie app.
 */

import * as functions from 'firebase-functions'
import * as admin from 'firebase-admin'

// Initialize Firebase Admin SDK
admin.initializeApp()

// Export Firestore and Auth for use in other functions
export const db = admin.firestore()
export const auth = admin.auth()
export const storage = admin.storage()

/**
 * 1. analyzeJournalSentiment
 * 
 * Analyzes the sentiment of a diary entry text
 * Uses a simple sentiment analysis algorithm
 * 
 * @param text - The diary entry text to analyze
 * @returns { sentimentScore: number, moodScore: number }
 */
export const analyzeJournalSentiment = functions.https.onCall(async (data, context) => {
  // Verify authentication
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated')
  }

  const { text } = data

  if (!text || typeof text !== 'string') {
    throw new functions.https.HttpsError('invalid-argument', 'Text is required and must be a string')
  }

  // Simple sentiment analysis
  // In production, this would use a proper NLP library or API
  const sentimentScore = calculateSentiment(text)
  const moodScore = (sentimentScore + 1) * 5 // Map [-1, 1] to [0, 10]

  return {
    sentimentScore,
    moodScore
  }
})

/**
 * Helper function to calculate sentiment score
 * Simple keyword-based approach
 */
function calculateSentiment(text: string): number {
  const lowerText = text.toLowerCase()
  
  // Positive words
  const positiveWords = [
    'happy', 'joy', 'excited', 'great', 'amazing', 'wonderful', 'excellent',
    'good', 'love', 'fantastic', 'awesome', 'brilliant', 'perfect', 'beautiful',
    'grateful', 'thankful', 'blessed', 'proud', 'accomplished', 'successful'
  ]
  
  // Negative words
  const negativeWords = [
    'sad', 'angry', 'frustrated', 'stressed', 'anxious', 'worried', 'depressed',
    'bad', 'hate', 'terrible', 'awful', 'horrible', 'difficult', 'hard',
    'overwhelmed', 'tired', 'exhausted', 'disappointed', 'failed', 'struggling'
  ]
  
  let positiveCount = 0
  let negativeCount = 0
  
  positiveWords.forEach(word => {
    const regex = new RegExp(`\\b${word}\\b`, 'gi')
    const matches = lowerText.match(regex)
    if (matches) positiveCount += matches.length
  })
  
  negativeWords.forEach(word => {
    const regex = new RegExp(`\\b${word}\\b`, 'gi')
    const matches = lowerText.match(regex)
    if (matches) negativeCount += matches.length
  })
  
  const totalWords = positiveCount + negativeCount
  if (totalWords === 0) return 0 // Neutral
  
  // Calculate score in range [-1, 1]
  const score = (positiveCount - negativeCount) / totalWords
  return Math.max(-1, Math.min(1, score))
}

/**
 * 2. generateAIResponse
 * 
 * Generates AI assistant responses based on user message and context
 * Adapts tone based on APE state
 * 
 * @param message - User's message
 * @param context - User context (tasks, apeState, analytics, exams, diary)
 * @returns { response: string, suggestions: string[] }
 */
export const generateAIResponse = functions.https.onCall(async (data, context) => {
  // Verify authentication
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated')
  }

  const { message, userContext } = data

  if (!message || typeof message !== 'string') {
    throw new functions.https.HttpsError('invalid-argument', 'Message is required and must be a string')
  }

  // Rate limiting check (50 requests per hour)
  const userId = context.auth.uid
  const rateLimitKey = `ai_requests_${userId}`
  const rateLimitDoc = await db.collection('rateLimits').doc(rateLimitKey).get()
  
  if (rateLimitDoc.exists) {
    const data = rateLimitDoc.data()
    const now = Date.now()
    const hourAgo = now - 60 * 60 * 1000
    
    // Filter requests from last hour
    const recentRequests = (data?.requests || []).filter((timestamp: number) => timestamp > hourAgo)
    
    if (recentRequests.length >= 50) {
      throw new functions.https.HttpsError('resource-exhausted', 'Rate limit exceeded. Maximum 50 requests per hour.')
    }
    
    // Update rate limit
    await db.collection('rateLimits').doc(rateLimitKey).set({
      requests: [...recentRequests, now]
    })
  } else {
    // Create rate limit document
    await db.collection('rateLimits').doc(rateLimitKey).set({
      requests: [Date.now()]
    })
  }

  // Generate response based on context
  const response = generateContextualResponse(message, userContext)
  const suggestions = generateSuggestions(userContext)

  return {
    response,
    suggestions
  }
})

/**
 * Helper function to generate contextual AI response
 */
function generateContextualResponse(message: string, context: any): string {
  const tone = context?.apeState?.tone || 'friendly'
  const messageLower = message.toLowerCase()
  
  // Determine response based on message content
  let response = ''
  
  if (messageLower.includes('task') || messageLower.includes('todo')) {
    const taskCount = context?.tasks?.length || 0
    response = `You have ${taskCount} tasks. `
    
    if (tone === 'sarcastic') {
      response += "Wow, look at you being all productive! Want me to add another one to the pile?"
    } else if (tone === 'gentle') {
      response += "Take your time with them. Remember to break them down if they feel overwhelming."
    } else {
      response += "Let's tackle them one at a time. Which one would you like to start with?"
    }
  } else if (messageLower.includes('focus') || messageLower.includes('concentrate')) {
    if (tone === 'sarcastic') {
      response = "Focus? In this economy? But seriously, try a Pomodoro session. Even you can handle 25 minutes."
    } else if (tone === 'gentle') {
      response = "Finding it hard to focus? That's okay. Let's start with a short 15-minute session and see how it goes."
    } else {
      response = "Great! Let's start a focus session. I recommend the Pomodoro technique - 25 minutes of work followed by a 5-minute break."
    }
  } else if (messageLower.includes('exam') || messageLower.includes('test')) {
    const daysUntilExam = context?.examProximity || 30
    
    if (daysUntilExam <= 7) {
      response = `Your exam is in ${daysUntilExam} days. `
      if (tone === 'sarcastic') {
        response += "Time to panic? Nah, just kidding. But seriously, let's get that revision schedule going."
      } else {
        response += "Let's make sure you're prepared. I can help you create a revision schedule."
      }
    } else {
      response = `You have ${daysUntilExam} days until your exam. Plenty of time to prepare! Let's create a study plan.`
    }
  } else if (messageLower.includes('stress') || messageLower.includes('anxious') || messageLower.includes('overwhelm')) {
    if (tone === 'gentle') {
      response = "I hear you. It's okay to feel overwhelmed sometimes. Let's break things down into smaller, manageable pieces. What's one small thing you can do right now?"
    } else {
      response = "Feeling stressed? Let's take a step back. Try taking a short break, maybe some deep breaths. Then we can tackle things one at a time."
    }
  } else {
    // Generic response
    if (tone === 'sarcastic') {
      response = "Well, well, well... look who needs help. What can I do for you today?"
    } else if (tone === 'gentle') {
      response = "I'm here to help. What would you like to work on today?"
    } else {
      response = "Hey! How can I assist you today? I can help with tasks, focus sessions, exam prep, and more."
    }
  }
  
  return response
}

/**
 * Helper function to generate suggestions
 */
function generateSuggestions(context: any): string[] {
  const suggestions: string[] = []
  
  // Task-based suggestions
  if (context?.tasks && context.tasks.length > 0) {
    const pendingTasks = context.tasks.filter((t: any) => t.status === 'pending')
    if (pendingTasks.length > 0) {
      suggestions.push(`Start your highest priority task: ${pendingTasks[0].title}`)
    }
  }
  
  // Focus-based suggestions
  const focusTime = context?.analytics?.focusTime || 0
  if (focusTime < 30) {
    suggestions.push('Start a focus session to build your streak')
  }
  
  // Exam-based suggestions
  if (context?.examProximity && context.examProximity <= 14) {
    suggestions.push('Review your exam revision schedule')
  }
  
  // Mood-based suggestions
  if (context?.apeState?.moodScore && context.apeState.moodScore < 4) {
    suggestions.push('Try some micro-tasks to build momentum')
  }
  
  return suggestions.slice(0, 3) // Return max 3 suggestions
}

/**
 * 3. evaluateAPE
 * 
 * Runs the APE algorithm evaluation for a user
 * Fetches all required inputs and updates APE state
 */
export const evaluateAPE = functions.https.onCall(async (data, context) => {
  // Verify authentication
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated')
  }

  const userId = context.auth.uid

  try {
    // Fetch all required data
    const [tasksSnapshot, diarySnapshot, analyticsSnapshot, examsSnapshot, apeStateDoc] = await Promise.all([
      db.collection('tasks').doc(userId).collection('tasks').get(),
      db.collection('diary').doc(userId).collection('entries').orderBy('createdAt', 'desc').limit(7).get(),
      db.collection('analytics').doc(userId).collection('daily').orderBy('date', 'desc').limit(7).get(),
      db.collection('exams').doc(userId).collection('exams').get(),
      db.collection('apeState').doc(userId).get()
    ])

    // Calculate APE inputs
    const tasks = tasksSnapshot.docs.map(doc => doc.data())
    const diaryEntries = diarySnapshot.docs.map(doc => doc.data())
    const analyticsData = analyticsSnapshot.docs.map(doc => doc.data())
    const exams = examsSnapshot.docs.map(doc => doc.data())
    const currentApeState = apeStateDoc.data() || {}

    // Calculate laziness score
    const now = Date.now()
    const lastActivityTime = currentApeState.lastActivityTime || now
    const idleMinutes = (now - lastActivityTime) / (60 * 1000)
    
    const pendingTasks = tasks.filter((t: any) => t.status === 'pending')
    const overdueTasks = pendingTasks.filter((t: any) => t.deadline && t.deadline < now)
    const delayScore = overdueTasks.length / Math.max(pendingTasks.length, 1)
    
    const lazinessScore = Math.min(10, (idleMinutes / 30) * 5 + delayScore * 5)

    // Calculate focus score
    const recentAnalytics = analyticsData[0] || {}
    const focusedTime = recentAnalytics.focusTime || 0
    const distractedTime = recentAnalytics.distractedTime || 0
    const totalTime = focusedTime + distractedTime
    const focusScore = totalTime > 0 ? (focusedTime / totalTime) * 10 : 5

    // Calculate stress score from diary sentiment
    const recentSentiments = diaryEntries.map((e: any) => e.sentimentScore || 0)
    const avgSentiment = recentSentiments.length > 0
      ? recentSentiments.reduce((sum: number, s: number) => sum + s, 0) / recentSentiments.length
      : 0
    const stressScore = (1 - avgSentiment) * 5 // Map [1, -1] to [0, 10]

    // Determine time of day
    const hour = new Date().getHours()
    let timeOfDay = 'afternoon'
    if (hour >= 5 && hour < 12) timeOfDay = 'morning'
    else if (hour >= 12 && hour < 17) timeOfDay = 'afternoon'
    else if (hour >= 17 && hour < 21) timeOfDay = 'evening'
    else timeOfDay = 'night'

    // Calculate productivity trend
    const productivityScores = analyticsData.map((a: any) => a.productivityScore || 0)
    const productivityTrend = productivityScores.length > 0
      ? productivityScores.reduce((sum: number, s: number) => sum + s, 0) / productivityScores.length
      : 50

    // Calculate exam proximity
    const upcomingExams = exams
      .filter((e: any) => e.date > now)
      .sort((a: any, b: any) => a.date - b.date)
    const examProximity = upcomingExams.length > 0
      ? Math.floor((upcomingExams[0].date - now) / (24 * 60 * 60 * 1000))
      : 999

    // Calculate mood score
    const moodScore = Math.max(0, Math.min(10, 10 - stressScore))

    // Apply APE rules
    let tone = 'friendly'
    let colorScheme = 'coolBlue'
    let taskSize = 'medium'
    let nudgeIntensity = 3

    // Mood-based rules
    if (moodScore >= 7) {
      tone = 'sarcastic'
      colorScheme = 'softYellow'
    } else if (moodScore <= 3) {
      tone = 'gentle'
      colorScheme = 'coolBlue'
    }

    // Laziness-based adjustments
    if (lazinessScore >= 7) {
      taskSize = 'micro'
      nudgeIntensity = 5
    } else if (lazinessScore >= 4) {
      taskSize = 'small'
      nudgeIntensity = 4
    }

    // Exam proximity override
    if (examProximity <= 3) {
      tone = 'serious'
      colorScheme = 'amberAlert'
      nudgeIntensity = 5
    } else if (examProximity <= 7) {
      nudgeIntensity = Math.max(nudgeIntensity, 4)
    }

    // Time-based theme
    if (timeOfDay === 'night') {
      colorScheme = 'nightTheme'
    } else if (timeOfDay === 'morning') {
      colorScheme = 'morningTheme'
    }

    // Update APE state in Firestore
    const newApeState = {
      moodScore,
      lazinessScore,
      focusScore,
      stressScore,
      timeOfDay,
      productivityTrend,
      examProximity,
      tone,
      colorScheme,
      taskSize,
      nudgeIntensity,
      lastEvaluationTime: now,
      lastActivityTime: now
    }

    await db.collection('apeState').doc(userId).set(newApeState, { merge: true })

    return newApeState
  } catch (error) {
    console.error('Error evaluating APE:', error)
    throw new functions.https.HttpsError('internal', 'Failed to evaluate APE')
  }
})

/**
 * 4. generateMicroTasks
 * 
 * Generates micro-tasks for Lazy Mode based on user context
 * 
 * @param userId - User ID
 * @param context - User context (moodScore, recentTasks)
 * @returns { microTasks: MicroTask[] }
 */
export const generateMicroTasks = functions.https.onCall(async (data, context) => {
  // Verify authentication
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated')
  }

  const { userContext } = data
  const moodScore = userContext?.moodScore || 5

  // Generate 3-5 micro-tasks based on mood
  const microTasks: any[] = []
  
  // Generic micro-tasks
  const genericTasks = [
    { title: 'Organize your desk', estimatedTime: 2, difficulty: 1 },
    { title: 'Review tomorrow\'s schedule', estimatedTime: 3, difficulty: 1 },
    { title: 'Write down 3 things you\'re grateful for', estimatedTime: 2, difficulty: 1 },
    { title: 'Stretch for 2 minutes', estimatedTime: 2, difficulty: 1 },
    { title: 'Drink a glass of water', estimatedTime: 1, difficulty: 1 },
    { title: 'Read one page of a book', estimatedTime: 3, difficulty: 1 },
    { title: 'Clear 5 unread emails', estimatedTime: 3, difficulty: 2 },
    { title: 'Update your to-do list', estimatedTime: 2, difficulty: 1 },
    { title: 'Take 5 deep breaths', estimatedTime: 1, difficulty: 1 },
    { title: 'Write a quick journal entry', estimatedTime: 3, difficulty: 1 }
  ]

  // Select random micro-tasks
  const count = moodScore < 4 ? 3 : 5
  const shuffled = genericTasks.sort(() => 0.5 - Math.random())
  const selected = shuffled.slice(0, count)

  selected.forEach((task, index) => {
    microTasks.push({
      id: `micro-${Date.now()}-${index}`,
      title: task.title,
      estimatedTime: task.estimatedTime,
      difficulty: task.difficulty,
      status: 'pending',
      createdAt: Date.now()
    })
  })

  return { microTasks }
})

/**
 * 5. generateRevisionSchedule
 * 
 * Generates a revision schedule for an exam
 * 
 * @param examId - Exam ID
 * @param syllabusUnits - Array of syllabus units
 * @param daysLeft - Days until exam
 * @returns { schedule: RevisionBlock[] }
 */
export const generateRevisionSchedule = functions.https.onCall(async (data, context) => {
  // Verify authentication
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated')
  }

  const { examId, syllabusUnits, daysLeft } = data

  if (!examId || !syllabusUnits || !Array.isArray(syllabusUnits) || !daysLeft) {
    throw new functions.https.HttpsError('invalid-argument', 'Invalid parameters')
  }

  // Calculate units per day
  const unitsPerDay = Math.ceil(syllabusUnits.length / daysLeft)
  
  const schedule: any[] = []
  let unitIndex = 0
  const now = Date.now()
  const oneDayMs = 24 * 60 * 60 * 1000

  for (let day = 0; day < daysLeft; day++) {
    const date = now + (day * oneDayMs)
    const dayUnits = []

    for (let i = 0; i < unitsPerDay && unitIndex < syllabusUnits.length; i++) {
      dayUnits.push(syllabusUnits[unitIndex])
      unitIndex++
    }

    if (dayUnits.length > 0) {
      schedule.push({
        id: `revision-${examId}-day${day}`,
        examId,
        date,
        units: dayUnits,
        completed: false,
        duration: dayUnits.length * 30 // 30 minutes per unit
      })
    }
  }

  return { schedule }
})

/**
 * 6. calculateProductivityScore
 * 
 * Calculates productivity score for a given date
 * 
 * @param userId - User ID
 * @param date - Date string (YYYY-MM-DD)
 * @returns { score: number, breakdown: object }
 */
export const calculateProductivityScore = functions.https.onCall(async (data, context) => {
  // Verify authentication
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated')
  }

  const { userId, date } = data

  if (!userId || !date) {
    throw new functions.https.HttpsError('invalid-argument', 'userId and date are required')
  }

  try {
    // Fetch analytics data for the date
    const analyticsDoc = await db
      .collection('analytics')
      .doc(userId)
      .collection('daily')
      .doc(date)
      .get()

    if (!analyticsDoc.exists) {
      return { score: 0, breakdown: {} }
    }

    const data = analyticsDoc.data()
    const focusTime = data?.focusTime || 0
    const studyAppTime = data?.studyAppTime || 0
    const socialAppTime = data?.socialAppTime || 0
    const gamingTime = data?.gamingTime || 0

    // Formula: (focusTime * 2 + studyAppTime) - (socialAppTime + gamingTime)
    const rawScore = (focusTime * 2 + studyAppTime) - (socialAppTime + gamingTime)
    
    // Normalize to 0-100 scale
    // Assume max productive time is 8 hours (480 minutes)
    const maxScore = 480 * 2 // focusTime weighted 2x
    const score = Math.max(0, Math.min(100, (rawScore / maxScore) * 100))

    return {
      score: Math.round(score),
      breakdown: {
        focusTime,
        studyAppTime,
        socialAppTime,
        gamingTime,
        rawScore
      }
    }
  } catch (error) {
    console.error('Error calculating productivity score:', error)
    throw new functions.https.HttpsError('internal', 'Failed to calculate productivity score')
  }
})

/**
 * 7. sendNotification
 * 
 * Sends FCM notification to user's devices
 * Respects user preferences and quiet hours
 * 
 * @param userId - User ID
 * @param type - Notification type
 * @param message - Notification message
 * @param data - Additional data
 * @returns { success: boolean }
 */
export const sendNotification = functions.https.onCall(async (data, context) => {
  // Verify authentication
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated')
  }

  const { userId, type, message, notificationData } = data

  if (!userId || !type || !message) {
    throw new functions.https.HttpsError('invalid-argument', 'userId, type, and message are required')
  }

  try {
    // Fetch user preferences
    const userDoc = await db.collection('users').doc(userId).get()
    const preferences = userDoc.data()?.preferences || {}

    // Check if notifications are enabled
    if (preferences.notificationsEnabled === false) {
      return { success: false, reason: 'Notifications disabled by user' }
    }

    // Check quiet hours
    const now = new Date()
    const currentHour = now.getHours()
    const quietHoursStart = preferences.quietHoursStart || 22
    const quietHoursEnd = preferences.quietHoursEnd || 7

    const isQuietHours = quietHoursStart > quietHoursEnd
      ? (currentHour >= quietHoursStart || currentHour < quietHoursEnd)
      : (currentHour >= quietHoursStart && currentHour < quietHoursEnd)

    if (isQuietHours) {
      return { success: false, reason: 'Quiet hours active' }
    }

    // Get user's FCM tokens
    const tokensDoc = await db.collection('fcmTokens').doc(userId).get()
    const tokens = tokensDoc.data()?.tokens || []

    if (tokens.length === 0) {
      return { success: false, reason: 'No FCM tokens registered' }
    }

    // Send notification
    const payload = {
      notification: {
        title: 'Zenie',
        body: message
      },
      data: {
        type,
        ...notificationData
      }
    }

    const response = await admin.messaging().sendToDevice(tokens, payload)

    // Clean up invalid tokens
    const tokensToRemove: string[] = []
    response.results.forEach((result, index) => {
      if (result.error) {
        console.error('Error sending to token:', tokens[index], result.error)
        if (
          result.error.code === 'messaging/invalid-registration-token' ||
          result.error.code === 'messaging/registration-token-not-registered'
        ) {
          tokensToRemove.push(tokens[index])
        }
      }
    })

    if (tokensToRemove.length > 0) {
      const remainingTokens = tokens.filter((t: string) => !tokensToRemove.includes(t))
      await db.collection('fcmTokens').doc(userId).set({ tokens: remainingTokens })
    }

    return { success: true, sentCount: response.successCount }
  } catch (error) {
    console.error('Error sending notification:', error)
    throw new functions.https.HttpsError('internal', 'Failed to send notification')
  }
})
