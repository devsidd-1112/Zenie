# AI Assistant API

## Overview

The AI Assistant API provides a clean, type-safe interface for interacting with the Zenie AI assistant. It handles:

- ✅ Rate limiting (50 requests/hour)
- ✅ Error handling with custom error classes
- ✅ Message persistence to Firestore
- ✅ Chat history loading
- ✅ Fallback responses when AI is unavailable
- ✅ Context-aware AI responses

## Quick Start

```typescript
import { 
  sendAndPersistMessage, 
  loadChatHistory,
  RateLimitError,
  AIServiceError 
} from '@/lib/api'

// Load chat history
const history = await loadChatHistory(userId, 50)

// Send message and persist
try {
  const response = await sendAndPersistMessage(userId, 'Help me plan my day', {
    tasks: [...],
    apeState: {...},
    exams: [...]
  })
  
  console.log(response.response)
} catch (error) {
  if (error instanceof RateLimitError) {
    // Show rate limit message
  } else if (error instanceof AIServiceError) {
    // Show fallback response
  }
}
```

## Features

### 1. Message Persistence

All chat messages are automatically saved to Firestore with:
- User ID
- Role (user/assistant)
- Content
- Timestamp
- Context (for user messages)

### 2. Rate Limiting

The API enforces a 50 requests/hour limit per user:
- Throws `RateLimitError` when exceeded
- Rolling 1-hour window
- Server-side enforcement

### 3. Error Handling

Custom error classes for better error handling:
- `RateLimitError` - Rate limit exceeded
- `AIServiceError` - Service unavailable

### 4. Fallback Responses

When AI is unavailable, the API provides contextual fallback responses:
- Task-related queries → "Try checking your task list!"
- Focus queries → "Try starting a focus session!"
- Exam queries → "Check your exam countdown!"

### 5. Context-Aware Responses

The AI adapts its responses based on:
- Current tasks and priorities
- APE state (mood, laziness, exam mode)
- Upcoming exams
- Recent analytics (productivity, focus time)
- Recent diary entries (sentiment, mood)

## API Reference

See [API_DOCUMENTATION.md](../../../../API_DOCUMENTATION.md) for complete API reference.

## Implementation Details

### Firestore Structure

```
chatMessages/{userId}/messages/{messageId}
  - userId: string
  - role: 'user' | 'assistant'
  - content: string
  - timestamp: Timestamp
  - context?: AIContext
```

### Security Rules

Chat messages are protected by Firestore security rules:
- Users can only read/write their own messages
- Authentication required
- Automatic user ID validation

### Indexes

Firestore composite index for efficient queries:
- Collection: `messages`
- Fields: `userId` (ASC), `timestamp` (DESC)

## Testing

Run tests with:
```bash
npm test -- assistant.test.ts --run
```

Tests cover:
- Fallback response generation
- Error class creation
- Type validation
- Context structure

## Integration

The AI Assistant API is integrated with:
- **AIAssistant screen** (`frontend/src/app/screens/AIAssistant.tsx`)
- **Cloud Functions** (`functions/src/index.ts` - `generateAIResponse`)
- **Firestore** (message persistence and history)
- **APE Store** (context for AI responses)
- **Task Store** (task context)
- **Exam Store** (exam context)
- **Analytics Store** (productivity context)
- **Diary Store** (mood context)

## Requirements Validated

✅ **Requirement 6.2.4**: Chat message persistence with timestamp and role
✅ **Requirement 6.2.5**: Rate limiting (50 requests/hour) and error handling
✅ **Requirement 6.2.2**: AI context includes tasks, APE state, analytics, exams, diary
✅ **Requirement 6.2.3**: AI responses adapt to APE tone

## Next Steps

Optional tasks (can be implemented later):
- [ ] Property test for chat message persistence (Task 19.3)
- [ ] Unit tests for AI endpoint (Task 19.4)
- [ ] Streaming responses support
- [ ] Message editing/deletion
- [ ] Conversation threading
