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
- `shared_preferences` for persistence. The Android implementation is pinned
  to `shared_preferences_android` 2.4.x: the 2.5.x line was rewritten on
  `package:jni` and pulls in a CMake/NDK native build that this app does not
  need.
- `compileSdk = 37` (Android 17 platform, installed in this SDK);
  `minSdk 24`, `targetSdk` from Flutter.
- Flutter/AGP normally provision NDK `28.2.13676358` to strip the engine's
  native `.so` libraries. This machine skips the ~713 MB NDK download with a
  minimal NDK version marker plus `packaging.jniLibs.keepDebugSymbols`
  (`**/*.so`); see "Building on this machine" below.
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

A normal first Android build downloads Gradle, the Android Gradle plugin, the
Android NDK (~713 MB) and the matching Android platform; on a slow connection
this can take a long time. A JDK 17 (or the JBR bundled with Android Studio) is
required. Note that Flutter prefers Android Studio's bundled JBR over
`JAVA_HOME` when both are present. On this machine platform `android-37` is
installed and the NDK download is skipped via the local workaround below.

The easiest way to build and deploy to a phone is the helper script, which is
compatible with the Windows PowerShell 5.1 that opens when you right-click
"Run with PowerShell":

```powershell
cd mobile
powershell -ExecutionPolicy Bypass -File .\run-on-phone.ps1
```

It runs `flutter pub get`, detects the first connected device's CPU ABI, and
builds only that architecture (`--target-platform`), then installs and
launches the app. With no device it builds a universal APK and prints its path.

```powershell
# Much smaller, shareable APK (recommended for sideloading)
powershell -ExecutionPolicy Bypass -File .\run-on-phone.ps1 -Release
# Reuse an APK already in build\... without rebuilding
powershell -ExecutionPolicy Bypass -File .\run-on-phone.ps1 -SkipBuild
```

The local no-NDK workaround keeps native symbols, so a **universal debug APK is
~1.4 GB**; the script's ABI-targeted debug APK is smaller, and `-Release`
produces a tens-of-MB APK. You can also copy any built APK to the phone and
sideload it manually.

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

`flutter analyze` reports only info-level `deprecated_member_use` notices for
`package:flutter/material.dart` (newer Flutter points to
`package:material_ui`); there are no errors or warnings. `flutter test` runs
the Home smoke test and passes.

## Building on this machine (slow connection / no NDK)

The committed Android config uses `compileSdk = 37` (the platform installed in
`%LOCALAPPDATA%\Android\Sdk`) and keeps native symbols:

```kotlin
// android/app/build.gradle.kts
compileSdk = 37
ndkVersion = flutter.ndkVersion // 28.2.13676358
// packaging { jniLibs { keepDebugSymbols.add("**/*.so") } }
```

To stop Flutter/AGP downloading the ~713 MB NDK, a minimal marker folder with
a `source.properties` is enough to pass the version check:

```properties
# %LOCALAPPDATA%\Android\Sdk\ndk\28.2.13676358\source.properties
Pkg.Desc = Android NDK
Pkg.Revision = 28.2.13676358
Pkg.BaseRevision = 28.2.13676358
Pkg.ReleaseName = r28c
```

`keepDebugSymbols("**/*.so")` then lets AGP skip the missing NDK strip tool.
Trade-off: the universal **debug** APK keeps full engine symbols and is
~1.4 GB. For a small APK use `-Release` (release engine libraries are already
stripped) or build one ABI with `--target-platform android-arm64`. On a normal
setup with the real NDK installed, the `keepDebugSymbols` block can be removed
for normal-sized debug APKs. A successful build produced
`build/app/outputs/flutter-apk/app-debug.apk` (package
`com.haimobile.hai_app`, label **HAI**).

## Build troubleshooting

- **`Timeout waiting to lock build logic queue ... Owner PID ...`** — an
  earlier Gradle build is still running or was interrupted and left a lock.
  Stop lingering `java`/`dart` build processes, delete
  `mobile/android/.gradle`, and rebuild.
- **NDK / platform download is slow or restarts** — these are one-time SDK
  requirements on a standard setup. Let the SDK download finish, or install
  `ndk;28.2.13676358` and `platforms;android-37` with `sdkmanager`. The NDK
  archive is `android-ndk-r28c-windows.zip` and can also be downloaded from
  `https://dl.google.com/android/repository/` and extracted to
  `%LOCALAPPDATA%\Android\Sdk\ndk\28.2.13676358`. This machine instead uses the
  marker workaround described in "Building on this machine".
- **`flutter test`/build cannot delete `build\...`** — the project lives under
  OneDrive, which can briefly lock freshly written files. Close any process
  using the folder, remove `mobile/build`, and retry.

## Connecting the real HAI backend

The app currently runs fully offline with local seed data. To connect it to
the existing HAI web backend (Supabase/Node API), replace the load/save calls
in `lib/services/storage_service.dart` with HTTP calls to the same endpoints
used by the website (`api-service.js`).
