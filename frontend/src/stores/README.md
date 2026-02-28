# Zenie Stores

This directory contains Zustand state management stores for the Zenie app.

## Available Stores

### useUserStore

Manages user authentication, profile, and preferences.

**Features:**
- Firebase Authentication (login, logout, signup)
- User profile management (name, avatar, bio)
- User preferences (tone, theme, notifications, nudge intensity)
- Real-time Firestore sync
- Offline support with IndexedDB cache

**Usage:**

```typescript
import { useUserStore, initializeAuthListener } from '@/stores'

// Initialize auth listener (call once on app startup)
initializeAuthListener()

// In a component
function MyComponent() {
  const { profile, preferences, isAuthenticated, login, logout } = useUserStore()

  const handleLogin = async () => {
    try {
      await login('user@example.com', 'password')
      console.log('Logged in successfully')
    } catch (error) {
      console.error('Login failed:', error.message)
    }
  }

  const handleLogout = async () => {
    await logout()
  }

  const handleUpdateProfile = async () => {
    await updateProfile({ name: 'New Name' })
  }

  const handleUpdatePreferences = async () => {
    await updatePreferences({ tone: 'funny', nudgeIntensity: 5 })
  }

  return (
    <div>
      {isAuthenticated ? (
        <>
          <p>Welcome, {profile?.name}!</p>
          <p>Current tone: {preferences.tone}</p>
          <button onClick={handleLogout}>Logout</button>
        </>
      ) : (
        <button onClick={handleLogin}>Login</button>
      )}
    </div>
  )
}
```

**State:**
- `profile: UserProfile | null` - User profile data
- `preferences: UserPreferences` - User preferences
- `isAuthenticated: boolean` - Authentication status
- `isLoading: boolean` - Loading state
- `error: string | null` - Error message

**Actions:**
- `login(email, password)` - Authenticate user
- `signup(email, password, name)` - Create new account
- `logout()` - Sign out user
- `updateProfile(updates)` - Update profile fields
- `updatePreferences(updates)` - Update preference fields

**Types:**

```typescript
interface UserProfile {
  id: string
  uid: string
  name: string
  avatar: string
  bio: string
  createdAt: number
}

interface UserPreferences {
  tone: 'gentle' | 'motivational' | 'funny' | 'savage' | 'serious'
  theme: 'light' | 'dark' | 'auto'
  notifications: boolean
  nudgeIntensity: 1 | 2 | 3 | 4 | 5
  allowAPEColorChange: boolean
}
```

## Architecture

### Data Flow

1. **Authentication:**
   - User calls `login()` or `signup()`
   - Firebase Auth authenticates user
   - Real-time listeners are set up for profile and preferences
   - Store state is updated

2. **Profile Updates:**
   - User calls `updateProfile(updates)`
   - Data is written to IndexedDB cache immediately
   - Operation is queued for Firestore sync
   - If online, sync happens immediately
   - Store state is updated

3. **Preferences Updates:**
   - User calls `updatePreferences(updates)`
   - Data is written directly to Firestore
   - Real-time listener updates store state
   - Changes sync across all devices

4. **Real-time Sync:**
   - Firestore listeners detect changes from other devices
   - Store state is automatically updated
   - UI reflects changes immediately

### Offline Support

- Profile data is cached in IndexedDB
- Updates are queued when offline
- Queue is processed when connection is restored
- Users can view cached data while offline

### Error Handling

All actions handle errors gracefully and provide user-friendly error messages:

- `auth/user-not-found` → "No account found with this email."
- `auth/wrong-password` → "Incorrect password."
- `auth/network-request-failed` → "Network error. Please check your connection."
- `auth/email-already-in-use` → "An account with this email already exists."
- `auth/weak-password` → "Password is too weak. Use at least 6 characters."

## Testing

Tests are located in `useUserStore.test.ts` and cover:

- Initial state
- Authentication state management
- Profile management
- Preferences management
- Error handling
- Logout behavior

Run tests:
```bash
npm test -- useUserStore.test.ts
```

## Requirements

Implements requirements:
- **13.2.1**: Profile management (name, avatar, bio, account creation date, total focus time, streak)
- **13.2.2**: APE configuration (preview state, adjust CANE intensity, set communication tone, configure notifications)


---

### useAPEStore

Manages the Adaptive Personality Engine (APE) that continuously evaluates user state and adapts the app's personality, tone, and behavior.

**Features:**
- Collects and processes 9 input signals (mood, laziness, focus, etc.)
- Applies rule-based algorithm to generate APE state
- Automatic evaluation every 15 minutes
- Event-based triggers (task completion, diary entry, app open, focus end)
- Firestore sync for cross-device consistency
- Offline support via IndexedDB cache

**Usage:**

```typescript
import { useAPEStore, initializeAPE, cleanupAPE } from '@/stores'

// Initialize APE (call once on login)
await initializeAPE('user-id')

// In a component
function MyComponent() {
  const { state, inputs, evaluateAPE, updateInputs, triggerEvaluation } = useAPEStore()

  // Manually trigger evaluation
  const handleEvaluate = async () => {
    await evaluateAPE()
  }

  // Update inputs (called by other stores)
  const handleUpdateInputs = () => {
    updateInputs({ moodScore: 8, lazinessScore: 3 })
  }

  // Trigger evaluation on event
  const handleTaskComplete = async () => {
    await triggerEvaluation('task-completion')
  }

  return (
    <div>
      <p>Current tone: {state.tone}</p>
      <p>Color scheme: {state.colorScheme}</p>
      <p>Nudge intensity: {state.nudgeIntensity}</p>
      <p>Mood score: {inputs.moodScore}</p>
    </div>
  )
}

// Cleanup on logout
cleanupAPE()
```

**State:**
- `state: APEState` - Current APE configuration
- `inputs: APEInputs` - Input signals
- `isEvaluating: boolean` - Evaluation in progress
- `error: string | null` - Error message

**Actions:**
- `evaluateAPE()` - Run APE algorithm
- `updateInputs(inputs)` - Update input signals
- `applyColorScheme(scheme)` - Apply color scheme to UI
- `startAutoEvaluation(userId)` - Start 15-minute timer
- `stopAutoEvaluation()` - Stop timer
- `triggerEvaluation(reason)` - Manually trigger evaluation

**Requirements:** 1.2.1, 1.2.2, 1.2.3, 1.2.4, 1.2.5, 1.2.6, 1.2.7, 1.2.8

---

### useTaskStore

Manages tasks with intelligent features including automatic breakdown, priority scoring, daily plan generation, and auto-rescheduling.

**Features:**
- CRUD operations for tasks
- Automatic task breakdown for large tasks (>40 minutes)
- Priority scoring algorithm based on deadline, difficulty, exam urgency, and laziness
- Daily plan generation with time allocation and micro-task insertion
- Auto-rescheduling for missed tasks
- Firestore sync with offline support via IndexedDB cache

**Usage:**

```typescript
import { useTaskStore, initializeTaskStore, cleanupTaskStore } from '@/stores'

// Initialize task store (call once on login)
await initializeTaskStore('user-id')

// In a component
function MyComponent() {
  const { 
    tasks, 
    dailyPlan, 
    createTask, 
    updateTask, 
    completeTask, 
    generateDailyPlan 
  } = useTaskStore()

  const handleCreateTask = async () => {
    await createTask({
      title: 'Study for exam',
      description: 'Review chapters 1-5',
      estimatedTime: 60,
      deadline: Date.now() + 86400000, // Tomorrow
      difficulty: 4
    })
  }

  const handleCompleteTask = async (taskId: string) => {
    await completeTask(taskId)
  }

  const handleGeneratePlan = async () => {
    const apeInputs = useAPEStore.getState().inputs
    const exams = [] // Get from exam store
    await generateDailyPlan(8, apeInputs, exams) // 8 available hours
  }

  return (
    <div>
      <h2>Tasks ({tasks.length})</h2>
      {tasks.map(task => (
        <div key={task.id}>
          <p>{task.title} - Priority: {task.priority.toFixed(1)}</p>
          <button onClick={() => handleCompleteTask(task.id)}>Complete</button>
        </div>
      ))}
      <h2>Daily Plan ({dailyPlan.length} tasks)</h2>
      {dailyPlan.map(task => (
        <div key={task.id}>{task.title}</div>
      ))}
    </div>
  )
}

// Cleanup on logout
cleanupTaskStore()
```

**State:**
- `tasks: Task[]` - All tasks
- `dailyPlan: Task[]` - Optimized daily plan
- `isLoading: boolean` - Loading state
- `error: string | null` - Error message

**Actions:**
- `createTask(task)` - Create new task (auto-breaks down if >40 min)
- `updateTask(id, updates)` - Update task fields
- `deleteTask(id)` - Soft delete (archive) task
- `completeTask(id)` - Mark task as completed
- `breakdownTask(id)` - Manually break down task
- `generateDailyPlan(hours, apeInputs, exams)` - Generate optimized plan
- `rescheduleTask(id, newDeadline)` - Reschedule task

**Requirements:** 4.2.1, 4.2.2, 4.2.3, 4.2.4, 4.2.5, 4.2.6

---

### useFocusStore

Manages focus sessions with Pomodoro timer, distraction detection, accuracy calculation, and streak tracking.

**Features:**
- Pomodoro timer with customizable work/break durations
- Phase transitions: work → break → work → break → work → long break
- Distraction detection and logging
- Focus accuracy calculation
- Streak tracking (consecutive days with >= 30 min focus)
- Firestore sync with offline support via IndexedDB cache

**Usage:**

```typescript
import { useFocusStore, initializeFocusStore, cleanupFocusStore } from '@/stores'

// Initialize focus store (call once on login)
await initializeFocusStore('user-id')

// In a component
function MyComponent() {
  const { 
    currentSession,
    isActive,
    isPaused,
    timeRemaining,
    phase,
    streak,
    totalFocusTime,
    startFocus,
    pauseFocus,
    resumeFocus,
    endFocus,
    logDistraction,
    endDistraction
  } = useFocusStore()

  const handleStartFocus = () => {
    startFocus(25, 5) // 25 min work, 5 min break
  }

  const handleStartCustom = () => {
    startFocus(45, 10) // 45 min work, 10 min break
  }

  const handlePause = () => {
    pauseFocus()
  }

  const handleResume = () => {
    resumeFocus()
  }

  const handleEnd = async () => {
    await endFocus()
  }

  const handleDistraction = () => {
    logDistraction('Instagram')
  }

  const handleReturnToFocus = () => {
    endDistraction()
  }

  // Format time remaining
  const minutes = Math.floor(timeRemaining / 60)
  const seconds = timeRemaining % 60

  return (
    <div>
      {isActive ? (
        <>
          <h2>Focus Session - {phase}</h2>
          <p>{minutes}:{seconds.toString().padStart(2, '0')}</p>
          <p>Accuracy: {currentSession?.accuracy.toFixed(1)}%</p>
          <p>Distractions: {currentSession?.distractions}</p>
          {isPaused ? (
            <button onClick={handleResume}>Resume</button>
          ) : (
            <button onClick={handlePause}>Pause</button>
          )}
          <button onClick={handleEnd}>End Session</button>
        </>
      ) : (
        <>
          <button onClick={handleStartFocus}>Start Pomodoro (25/5)</button>
          <button onClick={handleStartCustom}>Start Custom (45/10)</button>
        </>
      )}
      <p>Current Streak: {streak} days</p>
      <p>Today's Focus Time: {totalFocusTime} minutes</p>
    </div>
  )
}

// Cleanup on logout
cleanupFocusStore()
```

**State:**
- `currentSession: FocusSession | null` - Active session
- `isActive: boolean` - Session in progress
- `isPaused: boolean` - Session paused
- `timeRemaining: number` - Seconds remaining in current phase
- `phase: 'work' | 'break' | 'long-break' | 'idle'` - Current phase
- `cycleCount: number` - Current Pomodoro cycle (1-3)
- `streak: number` - Consecutive days with >= 30 min focus
- `totalFocusTime: number` - Total minutes focused today
- `sessions: FocusSession[]` - Recent sessions (last 30 days)

**Actions:**
- `startFocus(workDuration?, breakDuration?)` - Start focus session
- `pauseFocus()` - Pause current session
- `resumeFocus()` - Resume paused session
- `endFocus()` - End session and save to Firestore
- `logDistraction(appName)` - Log distraction event
- `endDistraction()` - End current distraction
- `calculateAccuracy()` - Get current session accuracy
- `calculateStreak()` - Recalculate streak

**Types:**

```typescript
interface FocusSession {
  id: string
  userId: string
  startTime: number
  endTime?: number
  duration: number // minutes
  distractions: number
  distractionTime: number // minutes
  accuracy: number // percentage (0-100)
  type: 'pomodoro' | 'custom'
  workDuration: number // minutes
  breakDuration: number // minutes
  phase: 'work' | 'break' | 'long-break'
  cycleCount: number
}
```

**Algorithms:**

1. **Focus Accuracy Calculation:**
   ```
   focusedMinutes = totalSessionTime - distractionTime
   accuracy = (focusedMinutes / totalSessionTime) * 100
   ```

2. **Streak Calculation:**
   - Groups sessions by day
   - Counts consecutive days with >= 30 minutes focus
   - Resets to 0 if any day has < 30 minutes
   - Breaks on gaps in days

3. **Phase Transitions:**
   - Work → Break (after work phase)
   - Break → Work (after break phase)
   - Work → Long Break (after 3rd work phase)
   - Long Break → Work (cycle resets)

**Requirements:** 5.2.1, 5.2.2, 5.2.3, 5.2.4, 5.2.5, 5.2.6

**Tests:**

Tests are located in `useFocusStore.test.ts` and cover:
- Focus accuracy calculation with various distraction scenarios
- Streak calculation with consecutive days
- Streak reset on days with < 30 minutes
- Streak aggregation of multiple sessions per day
- Streak breaks on gaps in days

Run tests:
```bash
npm test -- useFocusStore.test.ts
```
