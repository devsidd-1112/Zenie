# Zenie - AI-Powered Adaptive Productivity App

<div align="center">

![Zenie Logo](frontend/public/zenie-logo.png)

**An intelligent productivity companion for students that adapts to your mood, schedule, and study patterns**

[![Tests](https://img.shields.io/badge/tests-233%20passing-brightgreen)]()
[![Coverage](https://img.shields.io/badge/coverage-100%25-brightgreen)]()
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue)]()
[![Firebase](https://img.shields.io/badge/Firebase-10.0-orange)]()

[Features](#features) • [Demo](#demo) • [Installation](#installation) • [Documentation](#documentation) • [Architecture](#architecture)

</div>

---

## 🌟 Features

### 🧠 Adaptive Personality Engine (APE)
- **Mood-Based Adaptation**: UI tone and colors adjust based on your emotional state
- **Smart Scheduling**: Task recommendations adapt to your energy levels
- **Exam Mode**: Automatically activates when exams are near (≤7 days)
- **Time-Aware Themes**: Morning/evening themes for optimal focus

### 📋 Smart Task Management
- **Auto-Breakdown**: Large tasks (>40 min) automatically split into manageable chunks
- **Priority Scoring**: Intelligent algorithm considers deadline, difficulty, and exam urgency
- **Daily Plan Generation**: AI-powered daily schedule with difficulty balancing
- **Auto-Rescheduling**: Missed tasks automatically rescheduled

### ⏱️ Focus Sessions
- **Pomodoro Timer**: Customizable work/break intervals
- **Distraction Detection**: Tracks when you switch apps
- **Accuracy Calculation**: Measures focused time vs distractions
- **Streak Tracking**: Builds motivation through consistency

### 📝 Intelligent Diary
- **Sentiment Analysis**: Automatically analyzes mood from journal entries
- **Weekly Summaries**: AI-generated insights from your week
- **Calming Mode**: Triggers gentle UI when stress is detected
- **Mood Tracking**: Visual mood trends over time

### 📊 Usage Analytics
- **Productivity Score**: Daily score based on focus time and app usage
- **Behavioral Insights**: Identifies your peak productivity hours
- **Roast Mode**: Playful nudges when social media > study time
- **Visual Charts**: Beautiful data visualization

### 🎯 Exam Preparation
- **Countdown Timers**: Days until each exam
- **Revision Schedules**: Auto-generated study plans
- **Exam Mode**: UI optimizations for crunch time
- **Progress Tracking**: Monitor preparation completion

### 🔔 Context-Aware Nudging (CANE)
- **Smart Notifications**: Nudges adapt to your current activity
- **Frequency Control**: Adjustable intensity (0-5)
- **Quiet Hours**: Respects your study/sleep schedule
- **Tone Adaptation**: Messages match your current mood

### 💤 Lazy Mode
- **Micro-Tasks**: 1-3 minute tasks when motivation is low
- **Progressive Difficulty**: Gradually builds back to normal tasks
- **Activation Detection**: Triggers on idle time or low mood
- **Daily Limit**: Max 3 activations to encourage real productivity

### 📚 Additional Features
- **Attendance Tracking**: Monitor class attendance with visual indicators
- **Quick Notes**: Tag-based note system with search
- **Offline Mode**: Full functionality without internet
- **Real-Time Sync**: Changes sync instantly across devices
- **AI Assistant**: Context-aware chat for study help

---

## 🎬 Demo

### Screenshots

**Home Dashboard** - APE-driven adaptive interface
![Home Dashboard](docs/screenshots/home.png)

**Focus Mode** - Pomodoro timer with Exam Mode
![Focus Mode](docs/screenshots/focus.png)

**Task Planner** - Smart task management
![Task Planner](docs/screenshots/tasks.png)

**Analytics** - Productivity insights
![Analytics](docs/screenshots/analytics.png)

---

## 📱 Platform Support

Zenie is available as a **native app** on:
- ✅ **Android** (5.0+) - APK/AAB for Google Play Store
- ✅ **iOS** (13.0+) - IPA for Apple App Store  
- ✅ **Web** (PWA) - Works in any modern browser
- ✅ **Windows** (Optional) - Via Electron

Built with **Capacitor** for true native performance and offline support.

---

## 🚀 Installation

### Prerequisites
- Node.js 18+
- Firebase account
- npm or yarn
- **For Android:** Android Studio + Java JDK 17+
- **For iOS:** Xcode 14+ (Mac only)

### Quick Start - Native Apps

```bash
# Clone repository
git clone https://github.com/yourusername/zenie.git
cd zenie

# Install dependencies
cd frontend && npm install

# Build the app
npm run build

# Run on Android
npm run cap:android
# Then click Run ▶️ in Android Studio

# Run on iOS (Mac only)
npm run cap:ios
# Then click Run ▶️ in Xcode
```

### Quick Start - Web Development

```bash
# Clone repository
git clone https://github.com/yourusername/zenie.git
cd zenie

# Install dependencies
cd frontend && npm install
cd ../functions && npm install

# Configure environment
cp frontend/.env.example frontend/.env
# Edit .env with your Firebase credentials

# Run tests
cd frontend && npm test

# Start development server
npm run dev
```

### Firebase Setup

1. Create Firebase project at https://console.firebase.google.com
2. Enable Authentication, Firestore, Functions, Storage, FCM
3. Copy config to `frontend/.env`
4. Deploy security rules: `firebase deploy --only firestore:rules`
5. Deploy functions: `firebase deploy --only functions`

See [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) for detailed instructions.

---

## 📖 Documentation

- **[Deployment Guide](DEPLOYMENT_GUIDE.md)** - Complete deployment instructions
- **[API Documentation](API_DOCUMENTATION.md)** - Store APIs and Cloud Functions
- **[Architecture Overview](#architecture)** - System design and data flow
- **[Testing Guide](frontend/src/stores/README.md)** - Test suite documentation

---

## 🏗️ Architecture

### Tech Stack

**Frontend**:
- React 18 + TypeScript
- Vite (build tool)
- Tailwind CSS + ShadCN UI
- Zustand (state management)
- React Router (navigation)

**Backend**:
- Firebase Authentication
- Firestore (database)
- Cloud Functions (serverless)
- Cloud Storage
- Cloud Messaging (FCM)

**Offline Support**:
- IndexedDB (local cache)
- Sync queue with retry logic
- Last-write-wins conflict resolution

**Testing**:
- Vitest (test runner)
- fake-indexeddb (IndexedDB mocking)
- 233 tests across 12 suites

### System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         Frontend (React)                     │
├─────────────────────────────────────────────────────────────┤
│  UI Components (ShadCN)  │  Zustand Stores (11)             │
│  - HomeDashboard          │  - useUserStore                  │
│  - FocusMode              │  - useAPEStore                   │
│  - TasksPlanner           │  - useTaskStore                  │
│  - AIAssistant            │  - useFocusStore                 │
│  - Analytics              │  - useExamStore                  │
│  - ExamMode               │  - useDiaryStore                 │
│  - QuickNotes             │  - useAnalyticsStore             │
│  - AttendancePage         │  - useAttendanceStore            │
│  - ProfileSettings        │  - useNotesStore                 │
│                           │  - useLazyModeStore              │
│                           │  - useCANEStore                  │
├─────────────────────────────────────────────────────────────┤
│                    IndexedDB Cache Layer                     │
│  12 Object Stores + Sync Queue + Conflict Resolution        │
├─────────────────────────────────────────────────────────────┤
│                    Real-Time Sync Engine                     │
│  Firestore Listeners + Network Status + Auto-Sync           │
└─────────────────────────────────────────────────────────────┘
                              ↕
┌─────────────────────────────────────────────────────────────┐
│                    Firebase Backend                          │
├─────────────────────────────────────────────────────────────┤
│  Authentication  │  Firestore  │  Cloud Functions (7)       │
│  - Email/Pass    │  - Users    │  - analyzeJournalSentiment │
│  - Sessions      │  - Tasks    │  - generateAIResponse      │
│                  │  - Notes    │  - evaluateAPE             │
│                  │  - Diary    │  - generateMicroTasks      │
│                  │  - Exams    │  - generateRevisionSchedule│
│                  │  - Analytics│  - calculateProductivityScore│
│                  │  - Subjects │  - sendNotification        │
└─────────────────────────────────────────────────────────────┘
```

### Data Flow

1. **User Action** → UI Component
2. **Component** → Zustand Store Action
3. **Store** → IndexedDB Cache (immediate)
4. **Store** → Sync Queue (if online)
5. **Sync Queue** → Firestore (with retry)
6. **Firestore** → Real-time Listener
7. **Listener** → Store Update
8. **Store** → UI Re-render

---

## 🧪 Testing

### Run Tests

```bash
cd frontend
npm test              # Run all tests
npm test -- --watch   # Watch mode
npm test -- --coverage # Coverage report
```

### Test Results

```
✓ IndexedDB (14 tests)
✓ Cache Operations (18 tests)
✓ Color Schemes (24 tests)
✓ User Store (12 tests)
✓ APE Store (38 tests)
✓ Focus Store (9 tests)
✓ Exam Store (9 tests)
✓ Diary Store (15 tests)
✓ Analytics Store (20 tests)
✓ Attendance Store (22 tests)
✓ Notes Store (25 tests)
✓ Lazy Mode Store (27 tests)

Total: 233 tests passing ✅
```

---

## 🤝 Contributing

Contributions are welcome! Please read our contributing guidelines before submitting PRs.

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

---

## 📄 License

This project is licensed under the MIT License - see LICENSE file for details.

---

## 🙏 Acknowledgments

- **ShadCN UI** - Beautiful component library
- **Firebase** - Backend infrastructure
- **Sentiment.js** - Sentiment analysis
- **Zustand** - State management
- **Vitest** - Testing framework

---

## 📞 Support

- 📧 Email: support@zenie.app
- 💬 Discord: [Join our community](https://discord.gg/zenie)
- 🐛 Issues: [GitHub Issues](https://github.com/yourusername/zenie/issues)
- 📖 Docs: [Documentation](https://docs.zenie.app)

---

<div align="center">

**Made with ❤️ for students everywhere**

[⬆ Back to Top](#zenie---ai-powered-adaptive-productivity-app)

</div>
