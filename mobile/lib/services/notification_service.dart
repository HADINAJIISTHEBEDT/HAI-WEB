import 'package:flutter/services.dart';
import 'package:flutter/foundation.dart';

/// Native Android helper (Kotlin) exposed over a MethodChannel.
/// Used to post project notifications from the app.
class NotificationService {
  static final MethodChannel _channel = MethodChannel("hai_android");

  static Future<void> show(String title, String body) async {
    try {
      await _channel.invokeMethod("showNotification", <String, String>{
        "title": title,
        "body": body,
      });
    } catch (e) {
      // Native plugin not linked; notification is skipped in that case.
      debugPrint("Notification unavailable: $e");
    }
  }

  static Future<void> notify(String title, String body) => show(title, body);
}
