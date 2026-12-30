# HAI Mobile App (Flutter + Kotlin)

Official HAI (HAI Software Intelligence) Android app. One Flutter/Dart
codebase with a small Kotlin native module for notifications.

## Features

1. **Explore services** – Home tab lists HAI services and the latest notifications.
2. **Request a project** – Request a website, mobile app, or AI solution (with validation).
3. **Instant price estimate** – Choose type, duration and complexity for an indicative quote.
4. **Track project progress** – Projects tab with progress bars and step updates.
5. **Chat with the HAI assistant** – On-device rule-based assistant (no backend required).
6. **Book meetings** – Bottom-sheet form with date/time pickers and notes.
7. **Project notifications** – In-app notification list **and** native Android push via Kotlin.
8. **Completed projects** – Dedicated tab for finished projects.

All data is stored locally with `shared_preferences` and seeded on first launch.

## Tech stack

- Flutter 3.50 / Dart 3.14 (Material 3)
- Android: Kotlin, Gradle 9.5, Android Gradle Plugin 9.3 (Kotlin DSL)
- `shared_preferences` for persistence
- Kotlin `MethodChannel` (`hai_android`) posts notifications through
  `android/app/src/main/kotlin/com/haimobile/HaiAndroid.kt`

## Run it

Install Flutter (https://flutter.dev) and an Android SDK, then:

```powershell
cd mobile
flutter pub get
flutter run -d android
```

Build an APK:

```powershell
flutter build apk --debug
# output: build\app\outputs\flutter-apk\app-debug.apk

flutter build apk --release
# output: build\app\outputs\flutter-apk\app-release.apk
```

The first Android build downloads Gradle and the Android Gradle plugin;
a JDK 17 (or the JBR bundled with Android Studio) is required.

## Project layout

```
mobile/
  pubspec.yaml
  analysis_options.yaml
  lib/
    main.dart                     # App shell + bottom navigation (7 tabs)
    models.dart                   # Service, HAIRequest, Project, Meeting, ...
    services/
      storage_service.dart        # SharedPreferences load/save + seed
      data_accessors.dart         # Typed access to stored collections
      notification_service.dart   # Dart side of the hai_android channel
      app_events.dart             # Tiny revision notifier for live refresh
    screens/
      home_screen.dart            # Services + notifications
      request_screen.dart         # Website / mobile / AI request form
      estimate_screen.dart        # Price calculator
      projects_screen.dart        # Progress tracker
      chat_screen.dart            # Assistant chat
      meetings_screen.dart        # Meeting list + booking form
      completed_screen.dart       # Finished projects
  android/                        # Flutter-generated Android project (Kotlin DSL)
    app/src/main/kotlin/com/haimobile/hai_app/MainActivity.kt
    app/src/main/kotlin/com/haimobile/HaiAndroid.kt
  test/widget_test.dart           # Home smoke test
```

## Verify

```powershell
flutter analyze
flutter test
```

`flutter analyze` reports only info-level deprecation notices for
`package:flutter/material.dart` on the newest Flutter; there are no errors.

## Connecting the real HAI backend

The app currently runs fully offline with local seed data. To connect it to
the existing HAI web backend (Supabase/Node API), replace the load/save calls
in `lib/services/storage_service.dart` with HTTP calls to the same endpoints
used by the website (`api-service.js`).
