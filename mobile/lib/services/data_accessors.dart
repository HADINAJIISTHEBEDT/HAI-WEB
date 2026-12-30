import '../models.dart';

/// Accessors for projects, requests, meetings and notifications.
class DataAccessors {
  final Map<String, dynamic> _data;

  DataAccessors(this._data);

  List<ServiceItem> get services {
    final raw = _data["services"] as List? ?? [];
    return raw.map((e) => ServiceItem.fromMap(Map<String, dynamic>.from(e))).toList();
  }

  List<HAIRequest> get requests {
    final raw = _data["requests"] as List? ?? [];
    return raw.map((e) => HAIRequest.fromMap(Map<String, dynamic>.from(e))).toList();
  }

  List<Project> get projects {
    final raw = _data["projects"] as List? ?? [];
    return raw.map((e) => Project.fromMap(Map<String, dynamic>.from(e))).toList();
  }

  List<ChatMessage> get chat {
    final raw = _data["chat"] as List? ?? [];
    return raw.map((e) => ChatMessage.fromMap(Map<String, dynamic>.from(e))).toList();
  }

  List<Meeting> get meetings {
    final raw = _data["meetings"] as List? ?? [];
    return raw.map((e) => Meeting.fromMap(Map<String, dynamic>.from(e))).toList();
  }

  List<AppNotification> get notifications {
    final raw = _data["notifications"] as List? ?? [];
    return raw.map((e) => AppNotification.fromMap(Map<String, dynamic>.from(e))).toList();
  }

  void setServices(List<ServiceItem> value) {
    _data["services"] = value.map((s) => s.toMap()).toList();
  }

  void setRequests(List<HAIRequest> value) {
    _data["requests"] = value.map((r) => r.toMap()).toList();
  }

  void setProjects(List<Project> value) {
    _data["projects"] = value.map((p) => p.toMap()).toList();
  }

  void setChat(List<ChatMessage> value) {
    _data["chat"] = value.map((c) => c.toMap()).toList();
  }

  void setMeetings(List<Meeting> value) {
    _data["meetings"] = value.map((m) => m.toMap()).toList();
  }

  void setNotifications(List<AppNotification> value) {
    _data["notifications"] = value.map((n) => n.toMap()).toList();
  }
}
