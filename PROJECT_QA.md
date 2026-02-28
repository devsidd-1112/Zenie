# Zenie - Project Q&A Documentation

## Table of Contents
1. [Project Overview](#project-overview)
2. [Architecture & Technology](#architecture--technology)
3. [Features & Functionality](#features--functionality)
4. [Installation & Setup](#installation--setup)
5. [Development & Testing](#development--testing)
6. [Deployment](#deployment)
7. [Platform Support](#platform-support)
8. [AI & Algorithms](#ai--algorithms)
9. [Data & Privacy](#data--privacy)
10. [Troubleshooting](#troubleshooting)

---

## Project Overview

### Q: What is Zenie?
**A:** Zenie is an AI-powered adaptive productivity app designed specifically for students. It combines intelligent task management, focus tracking, mood analysis, and personalized nudging to help students stay productive and maintain mental well-being. The app adapts its personality, UI, and behavior based on the user's mood, study patterns, and exam schedules.

### Q: Who is Zenie for?
**A:** Zenie is designed for:
- Students (high school, college, university)
- Anyone preparing for exams
- People who struggle with procrastination
- Users who want an adaptive, personalized productivity tool
- Students who need help managing multiple subjects and deadlines

### Q: What makes Zenie unique?
**A:** Zenie's unique features include:
- **Adaptive Personality Engine (APE)**: Automatically adjusts tone, colors, and behavior based on your mood and context
- **Context-Aware Nudging (CANE)**: Smart, humorous nudges when you're distracted (not hard-blocking)
- **Exam Mode**: Automatically activates when exams are near with optimized UI and features
- **AI Assistant**: Context-aware chat that understands your tasks, mood, and schedule
- **Offline-First**: Full functionality without internet connection
- **Cross-Platform**: Native apps for Android, iOS, and Web

### Q: What is the current project status?
**A:** ✅ **Production Ready**
- All 27 main implementation tasks completed
- 233 tests passing (100% coverage)
- 14 integration tests validating end-to-end flow
- Native Android and iOS builds configured
- Firebase backend fully deployed
- All core features functional

---

## Architecture & Technology

### Q: What is the tech stack?
**A:** 
**Frontend:**
- React 18 + TypeScript
- Vite (build tool)
- Tailwind CSS + ShadCN UI (component library)
- Zustand (state management)
- React Router (navigation)
- IndexedDB (offline cache)

**Backend:**
- Firebase Authentication
- Firestore (database)
- Cloud Functions (serverless)
- Cloud Storage
- Cloud Messaging (FCM for push notifications)

**Testing:**
- Vitest (test runner)
- fake-indexeddb (IndexedDB mocking)
- fast-check (property-based testing)

**Native Apps:**
- Capacitor (for Android/iOS builds)

### Q: How is the app architected?
**A:** The app follows a layered architecture:

```
UI Layer (React Components)
    ↓
State Management Layer (11 Zustand Stores)
    ↓
Cache Layer (IndexedDB for offline support)
    ↓
Backend Layer (Firebase services)
    ↓
AI Layer (LLM integration)
```

**Data Flow:**
- **Read**: UI → Store → IndexedDB Cache → Firestore (if online)
- **Write**: UI → Store → IndexedDB → Sync Queue → Firestore
- **Real-time**: Firestore Listeners → Store → UI updates

### Q: What are the Zustand stores?
**A:** The app has 11 Zustand stores:
1. **useUserStore** - User profile and authentication
2. **useAPEStore** - Adaptive Personality Engine state
3. **useTaskStore** - Task management and daily planning
4. **useFocusStore** - Focus timer and Pomodoro sessions
5. **useExamStore** - Exam management and revision schedules
6. **useDiaryStore** - Journal entries and sentiment analysis
7. **useAnalyticsStore** - Usage analytics and productivity scores
8. **useAttendanceStore** - Class attendance tracking
9. **useNotesStore** - Quick notes with tagging
10. **useLazyModeStore** - Lazy Mode and micro-tasks
11. **useCANEStore** - Context-Aware Nudging Engine

### Q: How does offline support work?
**A:** Zenie uses a sophisticated offline-first architecture:
- **IndexedDB Cache**: All data is cached locally in 12 object stores
- **Sync Queue**: Write operations are queued when offline
- **Auto-Sync**: Queue processes automatically when connection restored
- **Conflict Resolution**: Last-write-wins strategy
- **Real-time Sync**: Firestore listeners keep data updated across devices

### Q: What is the database structure?
**A:** Firestore collections:
```
users/{userId}
  - profile, preferences, apeState, apeInputs

tasks/{userId}/tasks/{taskId}
notes/{userId}/notes/{noteId}
journals/{userId}/entries/{entryId}
attendance/{userId}/subjects/{subjectId}
analytics/{userId}/daily/{dateString}
analytics/{userId}/weekly/{weekId}
exams/{userId}/exams/{examId}
appUsage/{userId}/events/{eventId}
nudges/{userId}/events/{nudgeId}
focusSessions/{userId}/sessions/{sessionId}
chatMessages/{userId}/messages/{messageId}
```

---

## Features & Functionality

### Q: What is the Adaptive Personality Engine (APE)?
**A:** APE is Zenie's core intelligence that automatically adapts the app's personality based on:

**Inputs:**
- Mood score (from diary sentiment analysis)
- Laziness score (idle time + task delays)
- Focus score (focused vs distracted time)
- Time of day (morning/afternoon/evening/night)
- Productivity trend (7-day average)
- Exam proximity (days until next exam)
- Stress score (from diary analysis)

**Outputs:**
- **Tone**: gentle/motivational/funny/savage/serious
- **Color Scheme**: coolBlue/softYellow/tealPurple/amberAlert/nightTheme/morningTheme
- **Nudge Intensity**: 1-5 (notification frequency)
- **Task Size**: micro/normal/large
- **UI Density**: minimal/default
- **Focus Difficulty**: easy/strict

**Evaluation Triggers:**
- Every 15 minutes (background)
- Task completion
- Diary entry
- App open
- Focus session end

### Q: What is Context-Aware Nudging (CANE)?
**A:** CANE is the smart nudging system that detects when you're using distracting apps and sends personalized, humorous nudges to get you back on track.

**How it works:**
- Monitors current app usage
- Applies decision rules based on context
- Generates personalized messages (tone adapts to APE state)
- Respects nudge intensity settings
- Never hard-blocks apps (soft nudges only)

**Example Rules:**
- Social apps during exam proximity → Strong roast
- Gaming with low focus time → Guilt-trip
- Educational YouTube → Encouragement (no nudge)
- Excessive messaging → Gentle reminder
- Idle time > 10 min → Micro-task suggestion

**Special Roast:**
- If social app usage > study time: "Bro… your phone is winning 💀📱📚"

### Q: What is Exam Mode?
**A:** Exam Mode is a special mode that automatically activates when exams are approaching (≤7 days).

**Changes:**
- UI becomes minimal (hides non-essential features)
- Color scheme changes to amber (urgent)
- Nudge intensity increases to maximum
- Pomodoro settings adjust (longer work, shorter breaks)
- Auto-generates revision schedule
- Shows exam countdown prominently
- Provides PYQ reminders and mock test recommendations

**Auto-deactivates** after exam date passes.

### Q: How does task breakdown work?
**A:** Tasks longer than 40 minutes are automatically broken down into manageable chunks:
- Each chunk is 15-25 minutes
- Chunks maintain reference to parent task
- Sequentially ordered
- Parent task marked as "has-subtasks"

**Example:**
- Task: "Study for Math exam" (120 minutes)
- Breaks into: 6 chunks of 20 minutes each
- "Study for Math exam - Part 1/6", "Part 2/6", etc.

### Q: How is task priority calculated?
**A:** Priority score formula:
```
priorityScore = 
  (deadlineWeight * 0.4) +
  (difficultyWeight * 0.3) +
  (examUrgency * 0.2) +
  (lazinessModifier * 0.1)
```

**Factors:**
- **Deadline**: Closer deadline = higher priority
- **Difficulty**: Harder tasks = higher priority
- **Exam Urgency**: Related to upcoming exam = higher priority
- **Laziness Modifier**: Adjusts based on user's current state

### Q: How does the Focus Mode work?
**A:** Focus Mode includes:

**Pomodoro Timer:**
- Pattern: Work 25 → Break 5 → Work 25 → Break 5 → Work 25 → Break 15
- Auto-advances to next phase
- Audio/visual notifications

**Custom Timer:**
- Set any work duration (1-120 minutes)
- Set any break duration (1-30 minutes)

**Distraction Detection:**
- Tracks when you switch apps during focus
- Logs distraction duration
- Resumes timer when you return

**Accuracy Calculation:**
```
accuracy = (focusedMinutes / totalSessionTime) * 100
```

**Streak Tracking:**
- Daily focus time > 30 minutes = streak continues
- Otherwise = streak resets to 0

### Q: What can the AI Assistant do?
**A:** The AI Assistant can:
- Break tasks into subtasks intelligently
- Build full day plans based on available time
- Generate micro-tasks for Lazy Mode
- Recommend study techniques (Pomodoro, spaced repetition, active recall)
- Summarize your day with insights
- Provide emotional support based on sentiment analysis
- Predict best focus times based on historical data
- Adjust tone based on current APE state

**Context includes:**
- Current tasks and status
- Recent analytics (focus time, productivity score)
- Current APE state (mood, laziness, focus scores)
- Exam countdown
- Study habits and patterns
- Recent diary entries

### Q: How does sentiment analysis work?
**A:** Diary entries are analyzed using NLP:
1. Text is tokenized
2. Positive and negative words are counted
3. Sentiment score calculated (-1 to 1)
4. Mapped to mood score: `moodScore = (sentiment + 1) * 5` (0-10 scale)

**Behavioral Insights:**
- 3+ consecutive negative entries → APE switches to calming mode
- Weekly summaries show emotion trends
- Stress patterns identified

### Q: How is productivity score calculated?
**A:** Formula:
```
score = (focusTime * 2 + studyAppTime) - (socialAppTime + gamingTime)
```

**Normalized to 0-100 scale**

**Factors:**
- Focus time (weighted 2x)
- Study app time
- Social app time (negative)
- Gaming time (negative)

### Q: What is Lazy Mode?
**A:** Lazy Mode activates when:
- Idle > 15 minutes
- Mood score < 4
- No task completions today

**Features:**
- Generates 1-3 minute micro-tasks using AI
- Examples: "Clean your table for 2 min", "Revise 5 definitions"
- Fun, friendly interface with no pressure
- After 3 micro-tasks → suggests normal task
- Contributes to daily productivity score

### Q: How does attendance tracking work?
**A:** Attendance features:
- Track multiple subjects
- Mark present/absent for each class
- Calculate percentage: `(present / total) * 100`
- Calculate classes needed for 75%: `ceil((0.75 * total) - present)`

**Visual Indicators:**
- 🔴 Red: < 65%
- 🟡 Yellow: 65-75%
- 🟢 Green: > 75%

---

## Installation & Setup

### Q: What are the prerequisites?
**A:** 
- Node.js 18+
- Firebase account
- npm or yarn
- **For Android**: Android Studio + Java JDK 17+
- **For iOS**: Xcode 14+ (Mac only)

### Q: How do I set up the project?
**A:** 

**1. Clone repository:**
```bash
git clone https://github.com/yourusername/zenie.git
cd zenie
```

**2. Install dependencies:**
```bash
cd frontend && npm install
cd ../functions && npm install
```

**3. Configure Firebase:**
- Create Firebase project at https://console.firebase.google.com
- Enable Authentication, Firestore, Functions, Storage, FCM
- Copy config to `frontend/.env`

**4. Deploy security rules:**
```bash
firebase deploy --only firestore:rules
```

**5. Deploy functions:**
```bash
firebase deploy --only functions
```

**6. Run development server:**
```bash
cd frontend && npm run dev
```

### Q: How do I configure environment variables?
**A:** Create `frontend/.env`:
```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

### Q: How do I use Firebase Emulators for local development?
**A:** 
```bash
# Install Firebase CLI
npm install -g firebase-tools

# Login
firebase login

# Start emulators
firebase emulators:start
```

Set in `.env`:
```env
VITE_USE_FIREBASE_EMULATOR=true
```

Emulators run on:
- Auth: http://localhost:9099
- Firestore: http://localhost:8080
- Functions: http://localhost:5001
- Storage: http://localhost:9199
- UI: http://localhost:4000

---

## Development & Testing

### Q: How do I run tests?
**A:** 
```bash
cd frontend
npm test              # Run all tests
npm test -- --watch   # Watch mode
npm test -- --coverage # Coverage report
```

### Q: What tests are included?
**A:** **233 tests across 12 suites:**
- IndexedDB (14 tests)
- Cache Operations (18 tests)
- Color Schemes (24 tests)
- User Store (12 tests)
- APE Store (38 tests)
- Focus Store (9 tests)
- Exam Store (9 tests)
- Diary Store (15 tests)
- Analytics Store (20 tests)
- Attendance Store (22 tests)
- Notes Store (25 tests)
- Lazy Mode Store (27 tests)

**Plus 14 integration tests** validating end-to-end flow.

### Q: How do I run integration tests?
**A:** 
```bash
npm test -- src/tests/integration/app-flow.test.ts --run
```

**Tests validate:**
- User authentication flow
- Task management (CRUD)
- APE state management
- Focus session tracking
- Diary and sentiment analysis
- Analytics tracking
- Exam management
- Notes management
- Attendance tracking
- Offline sync flow
- Complete user journey

### Q: What is property-based testing?
**A:** Property-based testing (PBT) validates that code satisfies formal specifications across many randomly generated inputs.

**Example:**
Instead of testing specific cases like "task with 50 minutes breaks into 3 chunks", PBT tests the property: "ANY task > 40 minutes breaks into chunks of 15-25 minutes each"

**Libraries used:**
- fast-check (JavaScript PBT library)

### Q: How do I add a new feature?
**A:** 
1. Create requirements in `.kiro/specs/`
2. Design the feature (algorithms, data models)
3. Implement Zustand store (if needed)
4. Add Firebase Cloud Function (if needed)
5. Write unit tests
6. Write integration tests
7. Update documentation

---

## Deployment

### Q: How do I deploy to production?
**A:** 

**1. Build frontend:**
```bash
cd frontend
npm run build
```

**2. Deploy to Firebase Hosting:**
```bash
firebase deploy --only hosting
```

**3. Deploy Cloud Functions:**
```bash
cd functions
npm run build
firebase deploy --only functions
```

**4. Deploy Firestore rules:**
```bash
firebase deploy --only firestore:rules
```

### Q: How do I deploy to Google Play Store (Android)?
**A:** 

**1. Build release APK:**
```bash
cd frontend
npm run build
npm run cap:sync
npm run cap:android
```

**2. In Android Studio:**
- Menu: Build → Generate Signed Bundle / APK
- Select "APK" → Create keystore → Build
- APK location: `android/app/build/outputs/apk/release/`

**3. Upload to Play Console:**
- Go to https://play.google.com/console
- Create app listing
- Upload APK
- Complete store listing
- Submit for review

### Q: How do I deploy to Apple App Store (iOS)?
**A:** 

**1. Build iOS app:**
```bash
cd frontend
npm run build
npm run cap:sync
npm run cap:ios
```

**2. In Xcode:**
- Select "Any iOS Device" as target
- Menu: Product → Archive
- Once archived, click "Distribute App"
- Select "App Store Connect"
- Follow prompts to upload

**3. Submit via App Store Connect:**
- Go to https://appstoreconnect.apple.com
- Complete app information
- Add screenshots
- Submit for review

### Q: What are the deployment requirements?
**A:** 
- Firebase Blaze plan (pay-as-you-go) for Cloud Functions
- Google Play Developer account ($25 one-time fee)
- Apple Developer account ($99/year)
- Valid signing certificates for both platforms

---

## Platform Support

### Q: What platforms does Zenie support?
**A:** 
- ✅ **Android** (5.0+) - Native app via Capacitor
- ✅ **iOS** (13.0+) - Native app via Capacitor
- ✅ **Web** (PWA) - Progressive Web App
- ✅ **Windows** (Optional) - Via Electron

### Q: How do I build for Android?
**A:** 
```bash
cd frontend
npm run cap:android
```

This opens Android Studio. Click Run ▶️ to install on device/emulator.

### Q: How do I build for iOS?
**A:** 
```bash
cd frontend
npm run cap:ios
```

This opens Xcode. Click Run ▶️ to install on device/simulator.

### Q: How do I install APK on Android phone?
**A:** 

**Method 1: Via USB**
```bash
adb install frontend/android/app/build/outputs/apk/debug/app-debug.apk
```

**Method 2: Transfer File**
1. Copy APK to phone
2. Open file manager
3. Tap APK file
4. Allow "Install from unknown sources"
5. Install

### Q: Does the app work offline?
**A:** Yes! Full offline support:
- All data cached in IndexedDB
- Write operations queued when offline
- Auto-syncs when connection restored
- No functionality loss offline

### Q: How does cross-device sync work?
**A:** 
- Firestore real-time listeners keep data synced
- Changes propagate instantly across devices
- Last-write-wins conflict resolution
- APE state syncs across devices
- Works on Android, iOS, and Web simultaneously

---

## AI & Algorithms

### Q: What AI services does Zenie use?
**A:** 
- **LLM Integration**: Kiro LLM or OpenAI GPT-4/4.1
- **Sentiment Analysis**: NLP library (Sentiment.js or cloud NLP API)
- **Context-Aware Responses**: AI adapts to user's mood, tasks, and schedule

### Q: How does APE evaluation work?
**A:** APE runs every 15 minutes or on major events:

**1. Collect Inputs:**
- Mood score (from diary)
- Laziness score (idle time + task delays)
- Focus score (focused vs distracted time)
- Time of day
- Productivity trend (7-day average)
- Exam proximity
- Stress score

**2. Apply Rules:**
- Mood-based rules (highest priority)
- Exam proximity rules (override mood if exam close)
- Laziness adjustments
- Time-based adjustments
- User preference override

**3. Generate State:**
- Tone, color scheme, nudge intensity
- Task size, UI density, focus difficulty
- Notification style

**4. Update UI:**
- CSS variables updated in real-time
- Smooth transitions between themes

### Q: How accurate is sentiment analysis?
**A:** Sentiment analysis uses NLP to analyze diary entries:
- Tokenizes text
- Counts positive/negative words
- Calculates sentiment score (-1 to 1)
- Maps to mood score (0-10)

**Accuracy depends on:**
- Text length (longer = more accurate)
- Language complexity
- Emotional vocabulary used

### Q: Can I customize APE behavior?
**A:** Yes! In Profile & Settings:
- Set default tone preference
- Adjust nudge intensity (1-5)
- Configure notification preferences
- Set study style preferences
- Allow/disallow APE color changes

**Note:** APE can still override based on context (e.g., exam proximity).

### Q: How does the AI Assistant understand context?
**A:** The AI receives comprehensive context:
- Current tasks and their status
- Recent analytics (focus time, productivity)
- Current APE state (mood, laziness, focus)
- Exam countdown and proximity
- Study habits and patterns
- Recent diary entries (emotional context)

This allows it to provide personalized, relevant advice.

### Q: What is the rate limit for AI requests?
**A:** 
- **50 requests per hour per user**
- Enforced server-side in Cloud Function
- Throws `RateLimitError` when exceeded
- Rolling 1-hour window

---

## Data & Privacy

### Q: Where is my data stored?
**A:** 
- **Cloud**: Firebase Firestore (encrypted at rest)
- **Local**: IndexedDB cache (browser storage)
- **Sync**: Real-time sync between cloud and local

### Q: Is my data secure?
**A:** Yes! Security measures:
- **Authentication Required**: All data access requires login
- **User Data Isolation**: Users can only access their own data
- **Firestore Security Rules**: Enforce access control
- **Input Validation**: All user inputs sanitized
- **Rate Limiting**: Prevents abuse
- **HTTPS**: All communication encrypted

### Q: Can I export my data?
**A:** Yes! In Profile & Settings:
- Export user data (JSON format)
- Includes tasks, notes, diary, analytics
- Can be imported to another account

### Q: Can I delete my account?
**A:** Yes! In Profile & Settings:
- Delete account option
- Permanently removes all data
- Cannot be undone

### Q: What data does Zenie collect?
**A:** Zenie collects:
- Profile information (name, avatar, bio)
- Tasks and their completion status
- Focus session data (duration, distractions)
- Diary entries and sentiment scores
- App usage patterns (for CANE)
- Analytics (screen time, productivity)
- Attendance records
- Notes and tags

**Not collected:**
- Passwords (handled by Firebase Auth)
- Payment information (if applicable)
- Location data
- Contacts
- Photos (except avatar)

### Q: Does Zenie share my data?
**A:** No! Your data is:
- Private to your account
- Not shared with third parties
- Not used for advertising
- Not sold

**Exception:** AI Assistant uses anonymized context for responses (no personal identifiers sent to LLM).

### Q: How long is data retained?
**A:** 
- **Active accounts**: Data retained indefinitely
- **Deleted accounts**: Data permanently deleted within 30 days
- **Inactive accounts**: No automatic deletion (you control your data)

---

## Troubleshooting

### Q: "Firebase not initialized" error
**A:** 
- Check `.env` file has correct Firebase config
- Verify `firebase.config.ts` imports env variables correctly
- Restart development server after changing `.env`

### Q: "Permission denied" errors in Firestore
**A:** 
- Ensure user is authenticated
- Check Firestore security rules are deployed: `firebase deploy --only firestore:rules`
- Verify user ID matches in requests

### Q: Tests are failing
**A:** 
- Clear IndexedDB: `npm run test:clean`
- Reinstall dependencies: `rm -rf node_modules && npm install`
- Check Node version: `node --version` (should be 18+)
- Run tests with verbose output: `npm test -- --reporter=verbose`

### Q: Offline sync not working
**A:** 
- Check network status monitoring is active
- Verify IndexedDB is supported in browser
- Check sync queue in DevTools → Application → IndexedDB → ZenieCache → syncQueue
- Ensure Firestore listeners are active

### Q: APE not evaluating
**A:** 
- Check 15-minute cooldown hasn't been hit
- Verify APE store is initialized
- Check console for evaluation logs
- Ensure sufficient data (diary entries, tasks, analytics)

### Q: Android Studio won't open project
**A:** 
- Ensure Android Studio is installed
- Check Java JDK 17+ is installed
- Run `npm run cap:sync` first
- Try opening `frontend/android` folder directly in Android Studio

### Q: Xcode build fails
**A:** 
- Ensure Xcode 14+ is installed (Mac only)
- Run `npm run cap:sync` first
- Check for missing dependencies: `cd ios && pod install`
- Clean build folder: Product → Clean Build Folder

### Q: Push notifications not working
**A:** 
- Verify FCM is enabled in Firebase Console
- Check notification permissions are granted
- Ensure device token is registered
- Test with Firebase Console → Cloud Messaging → Send test message

### Q: App is slow/laggy
**A:** 
- Check IndexedDB cache size (clear if too large)
- Verify network connection (slow sync can cause lag)
- Check for memory leaks in DevTools
- Reduce APE evaluation frequency if needed

### Q: Colors not changing with APE
**A:** 
- Check "Allow APE to auto-adjust colors" is enabled in settings
- Verify APE evaluation is running (check console logs)
- Ensure CSS variables are being updated
- Try manually triggering APE evaluation

### Q: AI Assistant not responding
**A:** 
- Check rate limit (50 requests/hour)
- Verify API endpoint is configured
- Check Firebase Functions logs for errors
- Ensure LLM service is available

### Q: How do I report a bug?
**A:** 
1. Check if issue already exists: https://github.com/yourusername/zenie/issues
2. Create new issue with:
   - Clear description
   - Steps to reproduce
   - Expected vs actual behavior
   - Screenshots (if applicable)
   - Browser/device information
   - Console errors

### Q: How do I request a feature?
**A:** 
1. Open feature request: https://github.com/yourusername/zenie/issues
2. Use "Feature Request" template
3. Describe the feature and use case
4. Explain why it would be valuable

---

## Additional Resources

### Q: Where can I find more documentation?
**A:** 
- **Deployment Guide**: [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md)
- **API Documentation**: [API_DOCUMENTATION.md](API_DOCUMENTATION.md)
- **Build Native Apps**: [BUILD_NATIVE_APPS.md](BUILD_NATIVE_APPS.md)
- **Firebase Setup**: [FIREBASE_SETUP.md](FIREBASE_SETUP.md)
- **Requirements**: [.kiro/specs/zenie-app-logic/requirements.md](.kiro/specs/zenie-app-logic/requirements.md)
- **Design**: [.kiro/specs/zenie-app-logic/design.md](.kiro/specs/zenie-app-logic/design.md)

### Q: How can I contribute?
**A:** 
1. Fork the repository
2. Create feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open Pull Request

### Q: Where can I get support?
**A:** 
- 📧 Email: support@zenie.app
- 💬 Discord: [Join our community](https://discord.gg/zenie)
- 🐛 Issues: [GitHub Issues](https://github.com/yourusername/zenie/issues)
- 📖 Docs: [Documentation](https://docs.zenie.app)

### Q: What's the project license?
**A:** MIT License - see LICENSE file for details.

### Q: Who built Zenie?
**A:** Zenie was built with ❤️ for students everywhere.

---

**Last Updated**: February 2026  
**Version**: 1.0.0  
**Status**: Production Ready ✅

