import 'package:flutter/material.dart';
import '../services/storage_service.dart';
import '../services/data_accessors.dart';
import '../models.dart';

/// Chat screen: simple rule-based replies from the HAI assistant.
class ChatScreen extends StatefulWidget {
  const ChatScreen({super.key});

  @override
  State<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends State<ChatScreen> {
  final _data = Map<String, dynamic>{};
  final _controller = TextEditingController();
  List<ChatMessage> _messages = [];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final data = await StorageService.load();
    setState(() => _data = data);
  }

  void _send() {
    final text = _controller.text.trim();
    if (text.isEmpty) return;
    setState(() {
      _messages = [
        ..._messages,
        ChatMessage(
          id: "m${DateTime.now().millisecondsSinceEpoch}",
          fromUser: true,
          text: text,
          at: DateTime.now().toIso8601String(),
        ),
      ];
    });
    _controller.clear();
    _reply(text);
  }

  void _reply(String text) {
    final lower = text.toLowerCase();
    String reply;
    if (lower.contains("service") || lower.contains("what do you do")) {
      reply = "We build websites, mobile apps and AI solutions.";
    } else if (lower.contains("price") || lower.contains("estimate")) {
      reply = "Use the Estimate tab to get an instant price estimate.";
    } else if (lower.contains("project")) {
      reply = "Open the Projects tab to track progress.";
    } else if (lower.contains("meeting")) {
      reply = "Open the Meetings tab to book a meeting.";
    } else if (lower.contains("hello") || lower.contains("hi")) {
      reply = "Hello! How can I help?";
    } else {
      reply = "Thanks for your message. I can help with services, estimates, projects and meetings.";
    }
    setState(() {
      _messages = [
        ..._messages,
        ChatMessage(
          id: "m${DateTime.now().millisecondsSinceEpoch}",
          fromUser: false,
          text: reply,
          at: DateTime.now().toIso8601String(),
        ),
      ];
    });
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Expanded(
          child: ListView(
            padding: const EdgeInsets.all(8),
            children: [
              for (final m in _messages)
                ListTile(
                  title: Text(m.fromUser ? "You" : "HAI Assistant", style: const TextStyle(fontWeight: FontWeight.bold)),
                  subtitle: Text(m.text),
                ),
            ],
          ),
        ),
        Padding(
          padding: const EdgeInsets.all(8),
          child: Row(
            children: [
              Expanded(
                child: TextField(
                  controller: _controller,
                  onSubmitted: (_) => _send(),
                  decoration: const InputDecoration(hintText: "Message..."),
                ),
              ),
              IconButton(onPressed: _send, icon: const Icon(Icons.send)),
            ],
          ),
        ),
      ],
    );
  }
}
