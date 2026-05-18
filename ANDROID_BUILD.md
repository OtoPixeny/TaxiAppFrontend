# Android Build Instructions

This project is set up with Capacitor to build an Android APK/AAB from the Next.js application.

## Prerequisites

- Node.js installed
- Android Studio installed
- Java JDK 17 or higher
- Android SDK with API level 33+

## Build Scripts

The following npm scripts are available for building the Android app:

### Build and Sync
```bash
npm run cap:build
```
This builds the Next.js app for production and syncs the files with Capacitor.

### Build Debug APK
```bash
npm run cap:android:debug
```
Builds a debug APK. The output will be in `android/app/build/outputs/apk/debug/app-debug.apk`

### Build Release APK
```bash
npm run cap:android:release
```
Builds a release APK. The output will be in `android/app/build/outputs/apk/release/app-release.apk`

### Build Release AAB (for Play Store)
```bash
npm run cap:android:bundle
```
Builds a release AAB (Android App Bundle) for the Google Play Store. The output will be in `android/app/build/outputs/bundle/release/app-release.aab`

### Open Android Studio
```bash
npm run cap:open:android
```
Opens the project in Android Studio for manual building and configuration.

## Manual Build Steps

If you prefer to build manually:

1. Build the Next.js app:
```bash
npm run build
```

2. Sync with Capacitor:
```bash
npx cap sync android
```

3. Open in Android Studio:
```bash
npx cap open android
```

4. In Android Studio:
   - Build > Build Bundle(s) / APK(s) > Build APK(s) for debug
   - Build > Generate Signed Bundle / APK for release

## Configuration

The Capacitor configuration is in `capacitor.config.json`:
- App ID: `com.pixeny.taxiapp`
- App Name: `Taxi App`
- Web Directory: `out` (Next.js static export)

## Notes

- The Next.js app is configured for static export (`output: 'export'` in next.config.mjs)
- Server-side features (API routes, server actions) are mocked for the static build
- For production, you may need to configure signing keys for release builds
