import 'dart:convert';
import 'package:shared_preferences/shared_preferences.dart';
import '../models.dart';

/// Loads and persists the app data in SharedPreferences.
class StorageService {
  static const String _key = "hai_app_data_v1";

  static Future<Map<String, dynamic>> load() async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_key);
    if (raw == null) return seedData();
    try {
      final data = json.decode(raw) as Map<String, dynamic>;
      // Ensure every collection exists.
      data.putIfAbsent("services", () => seedData()["services"]);
      data.putIfAbsent("requests", () => seedData()["requests"]);
      data.putIfAbsent("projects", () => seedData()["projects"]);
      data.putIfAbsent("chat", () => seedData()["chat"]);
      data.putIfAbsent("meetings", () => seedData()["meetings"]);
      data.putIfAbsent("notifications", () => seedData()["notifications"]);
      return data;
    } catch (_) {
      return seedData();
    }
  }

  static Future<void> save(Map<String, dynamic> data) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_key, json.encode(data));
  }
}
