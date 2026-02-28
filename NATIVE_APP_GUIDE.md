# Zenie Native App Build Guide

This guide explains how to build and run Zenie as a native app on Android, iOS, and Windows.

## 📱 Overview

Zenie is now configured as a **cross-platform native app** using Capacitor, which wraps the React web app into native containers for:
- ✅ **Android** (APK/AAB for Google Play Store)
- ✅ **iOS** (IPA for Apple App Store)
- ✅ **Windows** (via Electron - optional)

---

## 🚀 Quick Start

### Prerequisites

**For Android:**
- Android Studio (latest version)
- Java JDK 17+
- Android SDK (API 33+)

**For iOS (Mac only):**
- Xcode 14+
- CocoaPods
- macOS 12+

**For All Platforms:**
- Node.js 18+
- npm or yarn

---

## 📦 Building the Apps

### 1. Initial Setup (One-time)

```bash
cd frontend

# Install dependencies (if not already done)
npm install

# Build the web app
npm run build

# Sync with native platforms
npx cap sync
```

---

## 🤖 Android App

### Option A: Run in Android Studio (Recommended)

1. **Open Android Studio:**
```bash
npm run cap:android
```
This will:
- Build the web app
- Sync files to Android project
- Open Android Studio automatically

2. **In Android Studio:**
- Wait for Gradle sync to complete
- Click the green "Run" button (▶️)
- Select your device/emulator
- App will install and launch

### Option B: Run from Command Line

```bash
# Run on connected device
npm run cap:run:android

# Or manually
npx cap run android
```

### Building APK for Distribution

1. **Open Android Studio** (via `npm run cap:android`)

2. **Build APK:**
   - Menu: Build → Build Bundle(s) / APK(s) → Build APK(s)
   - APK location: `frontend/android/app/build/outputs/apk/debug/app-debug.apk`

3. **Build Release APK (for Play Store):**
   - Menu: Build → Generate Signed Bundle / APK
   - Select "APK" → Next
   - Create/select keystore
   - Choose "release" build variant
   - APK location: `frontend/android/app/build/outputs/apk/release/app-release.apk`

### Installing APK on Device

```bash
# Via ADB
adb install frontend/android/app/build/outputs/apk/debug/app-debug.apk

# Or transfer APK to device and install manually
```

---

## 🍎 iOS App (Mac Only)

### Option A: Run in Xcode (Recommended)

1. **Open Xcode:**
```bash
npm run cap:ios
```

2. **In Xcode:**
   - Select your device/simulator from the top toolbar
   - Click the "Run" button (▶️)
   - App will build and launch

### Option B: Run from Command Line

```bash
# Run on connected device
npm run cap:run:ios

# Or manually
npx cap run ios
```

### Building IPA for Distribution

1. **Open Xcode** (via `npm run cap:ios`)

2. **Configure Signing:**
   - Select "App" target
   - Go to "Signing & Capabilities"
   - Select your Team
   - Xcode will automatically manage provisioning

3. **Archive the App:**
   - Menu: Product → Archive
   - Wait for archive to complete
   - Organizer window will open

4. **Distribute:**
   - Click "Distribute App"
   - Choose distribution method:
     - **App Store Connect** (for App Store)
     - **Ad Hoc** (for testing)
     - **Development** (for local testing)

---

## 💻 Windows App (Optional - Using Electron)

For Windows desktop app, you can use Electron:

### Setup Electron

```bash
cd frontend
npm install @capacitor-community/electron
npx cap add @capacitor-community/electron
```

### Build Windows App

```bash
npm run build
npx cap sync @capacitor-community/electron
npx cap open @capacitor-community/electron
```

This will create a Windows executable in the electron build folder.

---

## 🔄 Development Workflow

### Making Changes

1. **Edit your React code** in `frontend/src/`

2. **Rebuild and sync:**
```bash
npm run cap:sync
```

3. **Reopen in IDE:**
```bash
# For Android
npm run cap:android

# For iOS
npm run cap:ios
```

4. **Run the app** from the IDE

### Live Reload (Development)

For faster development, use live reload:

1. **Start dev server:**
```bash
npm run dev
```

2. **Update capacitor.config.json:**
```json
{
  "server": {
    "url": "http://YOUR_IP:5173",
    "cleartext": true
  }
}
```

3. **Sync and run:**
```bash
npx cap sync
npx cap run android  # or ios
```

Now changes will reload automatically!

---

## 📝 Configuration

### App Name and Bundle ID

Edit `frontend/capacitor.config.json`:

```json
{
  "appId": "com.zenie.app",
  "appName": "Zenie",
  "webDir": "dist"
}
```

### Android Configuration

Edit `frontend/android/app/build.gradle`:

```gradle
android {
    defaultConfig {
        applicationId "com.zenie.app"
        minSdkVersion 22
        targetSdkVersion 34
        versionCode 1
        versionName "1.0.0"
    }
}
```

### iOS Configuration

Edit `frontend/ios/App/App/Info.plist`:

```xml
<key>CFBundleDisplayName</key>
<string>Zenie</string>
<key>CFBundleIdentifier</key>
<string>com.zenie.app</string>
<key>CFBundleVersion</key>
<string>1.0.0</string>
```

---

## 🎨 App Icons and Splash Screens

### Generate Icons

1. **Create a 1024x1024 icon** (PNG with transparency)

2. **Use Capacitor Asset Generator:**
```bash
npm install -g @capacitor/assets
npx capacitor-assets generate --iconBackgroundColor '#ffffff' --iconBackgroundColorDark '#000000' --splashBackgroundColor '#ffffff' --splashBackgroundColorDark '#000000'
```

Or manually place icons in:
- Android: `frontend/android/app/src/main/res/`
- iOS: `frontend/ios/App/App/Assets.xcassets/`

---

## 🔌 Native Plugins

Zenie uses these Capacitor plugins:

- **@capacitor/app** - App lifecycle
- **@capacitor/storage** - Native storage
- **@capacitor/push-notifications** - FCM notifications
- **@capacitor/network** - Network status
- **@capacitor/splash-screen** - Splash screen

### Adding More Plugins

```bash
npm install @capacitor/[plugin-name]
npx cap sync
```

---

## 🐛 Troubleshooting

### Android Issues

**Gradle sync failed:**
```bash
cd frontend/android
./gradlew clean
cd ..
npx cap sync android
```

**App not updating:**
```bash
npm run build
npx cap sync android
# Then rebuild in Android Studio
```

**ADB not found:**
- Add Android SDK platform-tools to PATH
- Restart terminal

### iOS Issues

**Pod install failed:**
```bash
cd frontend/ios/App
pod install --repo-update
cd ../..
npx cap sync ios
```

**Signing errors:**
- Check Apple Developer account
- Verify bundle ID is unique
- Update provisioning profiles

**App not updating:**
```bash
npm run build
npx cap sync ios
# Clean build in Xcode: Product → Clean Build Folder
```

---

## 📱 Testing on Real Devices

### Android

1. **Enable Developer Options** on your Android device:
   - Settings → About Phone → Tap "Build Number" 7 times

2. **Enable USB Debugging:**
   - Settings → Developer Options → USB Debugging

3. **Connect device via USB**

4. **Verify connection:**
```bash
adb devices
```

5. **Run app:**
```bash
npm run cap:run:android
```

### iOS

1. **Connect iPhone/iPad via USB**

2. **Trust computer** on device

3. **Select device in Xcode**

4. **Run app** (may need to trust developer certificate on device)

---

## 🚀 Publishing to Stores

### Google Play Store (Android)

1. **Create Google Play Console account**

2. **Generate signed AAB:**
   - Android Studio → Build → Generate Signed Bundle
   - Select "Android App Bundle"
   - Create/use keystore
   - Build release AAB

3. **Upload to Play Console:**
   - Create new app
   - Upload AAB
   - Fill in store listing
   - Submit for review

### Apple App Store (iOS)

1. **Create Apple Developer account** ($99/year)

2. **Create App ID** in Apple Developer Portal

3. **Archive and upload:**
   - Xcode → Product → Archive
   - Distribute → App Store Connect
   - Upload

4. **Submit in App Store Connect:**
   - Fill in app information
   - Add screenshots
   - Submit for review

---

## 📊 Build Commands Reference

```bash
# Development
npm run dev                    # Start dev server
npm run build                  # Build web app
npm run cap:sync              # Sync to native platforms

# Android
npm run cap:android           # Open Android Studio
npm run cap:run:android       # Run on Android device
npx cap sync android          # Sync Android only

# iOS
npm run cap:ios               # Open Xcode
npm run cap:run:ios           # Run on iOS device
npx cap sync ios              # Sync iOS only

# Both platforms
npx cap sync                  # Sync all platforms
npx cap update                # Update Capacitor
```

---

## 🎯 Next Steps

1. ✅ **Test on real devices** (Android & iOS)
2. ✅ **Configure app icons and splash screens**
3. ✅ **Set up Firebase for native apps** (add google-services.json and GoogleService-Info.plist)
4. ✅ **Test push notifications**
5. ✅ **Build release versions**
6. ✅ **Submit to app stores**

---

## 📞 Support

- **Capacitor Docs:** https://capacitorjs.com/docs
- **Android Studio:** https://developer.android.com/studio
- **Xcode:** https://developer.apple.com/xcode/

---

**Made with ❤️ for students everywhere**

