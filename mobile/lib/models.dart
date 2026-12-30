// ---------------------------------------------------------------------------
// Models for the official HAI mobile app.
// ---------------------------------------------------------------------------

class ServiceItem {
  final String id;
  final String name;
  final String description;
  final String icon; // emoji

  ServiceItem({required this.id, required this.name, required this.description, required this.icon});

  Map<String, dynamic> toMap() => {
        "id": id,
        "name": name,
        "description": description,
        "icon": icon,
      };

  factory ServiceItem.fromMap(Map<String, dynamic> map) {
    return ServiceItem(
      id: map["id"] ?? "",
      name: map["name"] ?? "",
      description: map["description"] ?? "",
      icon: map["icon"] ?? "✨",
    );
  }
}

class HAIRequest {
  final String id;
  final String type; // "website" | "mobile" | "ai"
  final String summary;
  final String contactName;
  final String contactEmail;
  final String createdAt;

  HAIRequest({
    required this.id,
    required this.type,
    required this.summary,
    required this.contactName,
    required this.contactEmail,
    required this.createdAt,
  });

  Map<String, dynamic> toMap() => {
        "id": id,
        "type": type,
        "summary": summary,
        "contactName": contactName,
        "contactEmail": contactEmail,
        "createdAt": createdAt,
      };

  factory HAIRequest.fromMap(Map<String, dynamic> map) {
    return HAIRequest(
      id: map["id"] ?? "",
      type: map["type"] ?? "website",
      summary: map["summary"] ?? "",
      contactName: map["contactName"] ?? "",
      contactEmail: map["contactEmail"] ?? "",
      createdAt: map["createdAt"] ?? "",
    );
  }
}

class ProjectStatus {
  static const String planning = "planning";
  static const String inProgress = "in_progress";
  static const String completed = "completed";
}

class ProjectUpdate {
  final String text;
  final String at;

  ProjectUpdate({required this.text, required this.at});
}

class Project {
  final String id;
  final String title;
  final String kind; // "website" | "mobile" | "ai"
  String status; // planning | in_progress | completed
  int progress; // 0-100
  List<ProjectUpdate> updates;

  Project({
    required this.id,
    required this.title,
    required this.kind,
    required this.status,
    this.progress = 0,
    List<ProjectUpdate>? updates,
  }) : updates = updates ?? <ProjectUpdate>[];

  Map<String, dynamic> toMap() => {
        "id": id,
        "title": title,
        "kind": kind,
        "status": status,
        "progress": progress,
        "updates": updates.map((u) => {"text": u.text, "at": u.at}).toList(),
      };

  factory Project.fromMap(Map<String, dynamic> map) {
    final project = Project(
      id: map["id"] ?? "",
      title: map["title"] ?? "",
      kind: map["kind"] ?? "website",
      status: map["status"] ?? ProjectStatus.planning,
      progress: (map["progress"] as num?)?.toInt() ?? 0,
    );
    final raw = map["updates"];
    if (raw is List) {
      for (final u in raw) {
        if (u is Map) {
          project.updates.add(ProjectUpdate(text: u["text"] ?? "", at: u["at"] ?? ""));
        }
      }
    }
    return project;
  }
}

class ChatMessage {
  final String id;
  final bool fromUser;
  final String text;
  final String at;

  ChatMessage({required this.id, required this.fromUser, required this.text, required this.at});

  Map<String, dynamic> toMap() => {
        "id": id,
        "fromUser": fromUser,
        "text": text,
        "at": at,
      };

  factory ChatMessage.fromMap(Map<String, dynamic> map) {
    return ChatMessage(
      id: map["id"] ?? "",
      fromUser: map["fromUser"] == true,
      text: map["text"] ?? "",
      at: map["at"] ?? "",
    );
  }
}

class Meeting {
  final String id;
  final String title;
  final String when; // human readable
  final String notes;
  final bool cancelled;

  Meeting({required this.id, required this.title, required this.when, required this.notes, required this.cancelled});

  Map<String, dynamic> toMap() => {
        "id": id,
        "title": title,
        "when": when,
        "notes": notes,
        "cancelled": cancelled,
      };

  factory Meeting.fromMap(Map<String, dynamic> map) {
    return Meeting(
      id: map["id"] ?? "",
      title: map["title"] ?? "",
      when: map["when"] ?? "",
      notes: map["notes"] ?? "",
      cancelled: map["cancelled"] == true,
    );
  }
}

class AppNotification {
  final String id;
  final String title;
  final String body;
  final String at;

  AppNotification({required this.id, required this.title, required this.body, required this.at});

  Map<String, dynamic> toMap() => {
        "id": id,
        "title": title,
        "body": body,
        "at": at,
      };

  factory AppNotification.fromMap(Map<String, dynamic> map) {
    return AppNotification(
      id: map["id"] ?? "",
      title: map["title"] ?? "",
      body: map["body"] ?? "",
      at: map["at"] ?? "",
    );
  }
}

// Seed data used when nothing is stored yet.
Map<String, dynamic> seedData() {
  final now = DateTime.now().toIso8601String();
  return {
    "services": [
      {"id": "s1", "name": "Web Development", "description": "Fast, responsive websites and web apps.", "icon": "🌐"},
      {"id": "s2", "name": "Mobile Apps", "description": "Android and iOS apps from one codebase.", "icon": "📱"},
      {"id": "s3", "name": "AI Solutions", "description": "Chatbots, automation and AI integrations.", "icon": "🤖"},
    ],
    "requests": [
      {
        "id": "r1",
        "type": "website",
        "summary": "Company landing page with booking form",
        "contactName": "Jane Doe",
        "contactEmail": "jane@example.com",
        "createdAt": now,
      }
    ],
    "projects": [
      {
        "id": "p1",
        "title": "HAI Marketing Site",
        "kind": "website",
        "status": "completed",
        "progress": 100,
        "updates": [
          {"text": "Site launched.", "at": now},
        ],
      },
      {
        "id": "p2",
        "title": "HAI Customer App",
        "kind": "mobile",
        "status": "in_progress",
        "progress": 60,
        "updates": [
          {"text": "Screens built.", "at": now},
        ],
      }
    ],
    "chat": [
      {"id": "c1", "fromUser": false, "text": "Hi! I am the HAI assistant. Ask me about services.", "at": now}
    ],
    "meetings": [
      {"id": "m1", "title": "Discovery call", "when": "Tomorrow 10:00", "notes": "Discuss your project.", "cancelled": false}
    ],
    "notifications": [
      {"id": "n1", "title": "Project update", "body": "HAI Customer App is 60% complete.", "at": now}
    ],
  };
}
