# Zenie App - API Documentation

## Overview

This document describes the Zustand stores (state management) and Firebase Cloud Functions that power the Zenie app.

## Zustand Stores

### 1. User Store (`useUserStore`)

**Purpose**: Manages user authentication, profile, and preferences.

**State**:
```typescript
{
  user: UserProfile | null
  preferences: UserPreferences | null
  isLoading: boolean
  error: string | null
}
```

**Actions**:
- `login(email, password)` - Authenticate user
- `logout()` - Sign out user
- `updateProfile(updates)` - Update user profile
- `updatePreferences(updates)` - Update user preferences

**Usage**:
```typescript
const { user, login, updatePreferences } = useUserStore()
await login('user@example.com', 'password')
await updatePreferences({ nudgeIntensity: 3 })
```

### 2. APE Store (`useAPEStore`)

**Purpose**: Adaptive Personality Engine - adjusts app behavior based on user state.

**State**:
```typescript
{
  state: APEState
  inputs: APEInputs
  lastEvaluation: number
}
```

**Actions**:
- `evaluateAPE()` - Run APE algorithm
- `triggerEvaluation(source)` - Trigger evaluation from event
- `updateInputs(inputs)` - Update APE inputs

**APE Inputs** (calculated automatically):
- `moodScore` (0-10) - From diary sentiment
- `lazinessScore` (0-10) - From idle time + task delays
- `focusScore` (0-10) - From focused vs distracted time
- `stressScore` (0-10) - From diary sentiment
- `timeOfDay` - morning/afternoon/evening/night
- `productivityTrend` - 7-day moving average
- `examProximity` - Days until nearest exam

**APE Outputs**:
- `tone` - gentle/playful/motivational/serious
- `colorScheme` - coolBlue/softYellow/tealPurple/amberAlert/nightTheme/morningTheme
- `uiDensity` - minimal/standard/detailed
- `taskSize` - micro/small/medium/large
- `nudgeIntensity` (0-5)
- `examMode` - boolean

### 3. Task Store (`useTaskStore`)

**Purpose**: Smart task management with auto-breakdown and priority scoring.

**Actions**:
- `createTask(task)` - Create task (auto-breaks down if >40 min)
- `updateTask(id, updates)` - Update task
- `deleteTask(id)` - Soft delete (archives)
- `completeTask(id)` - Mark complete
- `generateDailyPlan(hours, apeInputs, exams)` - Generate optimized plan
- `rescheduleTask(id, newDeadline)` - Reschedule task

**Priority Algorithm**:
```
priority = (deadlineWeight * 0.4) + (difficultyWeight * 0.3) + 
           (examUrgency * 0.2) + (lazinessModifier * 0.1)
```

### 4. Focus Store (`useFocusStore`)

**Purpose**: Pomodoro timer with distraction detection.

**Actions**:
- `startFocus(duration, breakDuration)` - Start session
- `pauseFocus()` - Pause timer
- `resumeFocus()` - Resume timer
- `endFocus()` - End session
- `logDistraction(app, duration)` - Log distraction

**Pomodoro Phases**:
1. Work (25 min default)
2. Short break (5 min)
3. Work (25 min)
4. Short break (5 min)
5. Work (25 min)
6. Long break (15 min)

### 5. Exam Store (`useExamStore`)

**Purpose**: Exam management and Exam Mode activation.

**Actions**:
- `createExam(exam)` - Create exam
- `updateExam(id, updates)` - Update exam
- `deleteExam(id)` - Delete exam
- `generateRevisionSchedule(examId)` - Generate schedule

**Exam Mode Activation**:
- Triggers when exam is ≤ 7 days away
- Changes: UI → minimal, colors → amber, nudges → max intensity
- Auto-deactivates after exam date passes

## Firebase Cloud Functions

### 1. analyzeJournalSentiment

**Purpose**: Analyze sentiment of diary entries.

**Endpoint**: `https://region-project.cloudfunctions.net/analyzeJournalSentiment`

**Request**:
```json
{
  "text": "Today was a great day! I completed all my tasks."
}
```

**Response**:
```json
{
  "sentiment": 0.8,
  "moodScore": 9.0
}
```

### 2. generateAIResponse

**Purpose**: Context-aware AI assistant.

**Rate Limit**: 50 requests/hour per user

**Request**:
```json
{
  "message": "Help me plan my day",
  "context": {
    "tasks": [...],
    "apeState": {...},
    "exams": [...],
    "analytics": {...}
  }
}
```

**Response**:
```json
{
  "response": "Based on your schedule...",
  "suggestions": ["Focus on high-priority tasks", "Take breaks"]
}
```

### 3. evaluateAPE

**Purpose**: Server-side APE evaluation.

**Request**:
```json
{
  "userId": "user123"
}
```

**Response**:
```json
{
  "state": {
    "tone": "motivational",
    "colorScheme": "softYellow",
    "examMode": false,
    ...
  }
}
```

### 4. generateMicroTasks

**Purpose**: Generate micro-tasks for Lazy Mode.

**Request**:
```json
{
  "userId": "user123",
  "context": {
    "moodScore": 3,
    "recentTasks": [...]
  }
}
```

**Response**:
```json
{
  "microTasks": [
    "Organize 5 files on desktop",
    "Review tomorrow's schedule",
    "Drink water and stretch"
  ]
}
```

## Complete API Reference

See individual store files in `frontend/src/stores/` for detailed TypeScript interfaces and full API documentation.

## AI Assistant API (`lib/api/assistant`)

### Overview

The AI Assistant API provides a clean interface for interacting with the Zenie AI assistant, handling rate limiting, error handling, and message persistence.

### Functions

#### `sendMessageToAI(userId, message, context)`

Send a message to the AI assistant and get a response.

**Parameters**:
- `userId` (string) - User ID
- `message` (string) - User's message
- `context` (AIContext) - User context including tasks, APE state, exams, analytics, diary

**Returns**: `Promise<AIResponse>`
```typescript
{
  response: string
  suggestions?: string[]
}
```

**Throws**:
- `RateLimitError` - If rate limit exceeded (50 requests/hour)
- `AIServiceError` - If service unavailable
- `Error` - For authentication or other errors

**Example**:
```typescript
import { sendMessageToAI } from '@/lib/api'

const response = await sendMessageToAI(userId, 'Help me plan my day', {
  tasks: [...],
  apeState: {...},
  exams: [...]
})
```

#### `saveChatMessage(userId, role, content, context?)`

Save a chat message to Firestore.

**Parameters**:
- `userId` (string) - User ID
- `role` ('user' | 'assistant') - Message role
- `content` (string) - Message content
- `context` (AIContext, optional) - Context for user messages

**Returns**: `Promise<string>` - Message ID

**Example**:
```typescript
const messageId = await saveChatMessage(
  userId, 
  'user', 
  'Hello Zenie!',
  { tasks: [...] }
)
```

#### `loadChatHistory(userId, messageLimit?)`

Load chat history from Firestore.

**Parameters**:
- `userId` (string) - User ID
- `messageLimit` (number, optional) - Max messages to load (default: 50)

**Returns**: `Promise<ChatMessage[]>` - Array of messages in chronological order

**Example**:
```typescript
const history = await loadChatHistory(userId, 50)
```

#### `sendAndPersistMessage(userId, message, context)`

Convenience function that sends a message to AI and persists both user and assistant messages.

**Parameters**:
- `userId` (string) - User ID
- `message` (string) - User's message
- `context` (AIContext) - User context

**Returns**: `Promise<AIResponse>` - AI response

**Example**:
```typescript
const response = await sendAndPersistMessage(userId, 'Help me focus', context)
```

#### `getFallbackResponse(message)`

Get a fallback response when AI is unavailable.

**Parameters**:
- `message` (string) - User's message

**Returns**: `AIResponse` - Fallback response with helpful suggestions

**Example**:
```typescript
const fallback = getFallbackResponse('help with tasks')
// Returns: { response: "I'm having trouble... Try checking your task list!", suggestions: [] }
```

### Types

#### `AIContext`
```typescript
interface AIContext {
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
```

#### `ChatMessage`
```typescript
interface ChatMessage {
  id?: string
  userId: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Timestamp
  context?: AIContext
}
```

### Error Handling

The API provides custom error classes for better error handling:

**RateLimitError**: Thrown when user exceeds 50 requests per hour
```typescript
try {
  await sendMessageToAI(userId, message, context)
} catch (error) {
  if (error instanceof RateLimitError) {
    // Show rate limit message to user
  }
}
```

**AIServiceError**: Thrown when AI service is unavailable
```typescript
try {
  await sendMessageToAI(userId, message, context)
} catch (error) {
  if (error instanceof AIServiceError) {
    // Show fallback response
    const fallback = getFallbackResponse(message)
  }
}
```

### Firestore Structure

Chat messages are stored in Firestore:
```
chatMessages/{userId}/messages/{messageId}
  - userId: string
  - role: 'user' | 'assistant'
  - content: string
  - timestamp: Timestamp
  - context?: AIContext (only for user messages)
```

### Rate Limiting

- **Limit**: 50 requests per hour per user
- **Enforcement**: Server-side in cloud function
- **Error**: Throws `RateLimitError` when exceeded
- **Reset**: Rolling 1-hour window

### Best Practices

1. **Always persist messages**: Use `sendAndPersistMessage()` instead of calling functions separately
2. **Handle errors gracefully**: Catch `RateLimitError` and `AIServiceError` and show appropriate UI
3. **Provide fallbacks**: Use `getFallbackResponse()` when AI is unavailable
4. **Load history on mount**: Call `loadChatHistory()` when component mounts to show previous conversations
5. **Include context**: Always provide relevant context (tasks, APE state, etc.) for better AI responses
