# HAI Mobile App (Flutter + Kotlin)

An official HAI mobile app for Android. Features:

- Explore your services.
- Request a website, mobile app, or AI solution.
- Get an instant price estimate.
- Track project progress.
- Chat with the HAI AI assistant.
- Book meetings.
- Project notifications (posted via a small Kotlin helper).
- Access completed projects.

## Setup

1. Install Flutter (https://flutter.dev) and the Android SDK / Android Studio.
2. In this folder run:
   ```
   flutter pub get
   flutter run -d android
   ```
3. The app stores data in `SharedPreferences` (seeded on first run).

## Note

Run lutter create --platforms=android . first if the ndroid/ folder is missing the standard Flutter Gradle files; then merge ndroid/app/src/main/java/com/haimobile/MainActivity.kt with the generated one and keep HaiAndroid.kt.

## Project layout

- `lib/main.dart` – app shell with bottom navigation.
- `lib/models.dart` – Service, HAIRequest, Project, ChatMessage, Meeting, AppNotification.
- `lib/services/storage_service.dart` – persistence.
- `lib/services/data_accessors.dart` – typed access to stored data.
- `lib/services/notification_service.dart` – posts native notifications via Kotlin.
- `lib/screens/` – Home, Request, Estimate, Projects, Chat, Meetings, Completed.
- `android/app/src/main/kotlin/com/haimobile/HaiAndroid.kt` – Kotlin notification helper.
- `android/app/src/main/java/com/haimobile/MainActivity.kt` – registers the method channel.

Note: the target is Android only (as you specified). Kotlin is used for the native notification module; the UI is Flutter/Dart.
