import 'package:flutter/material.dart';
import '../services/storage_service.dart';
import '../services/data_accessors.dart';
import '../models.dart';

/// Meetings screen: list and "book" a new meeting by adding one.
class MeetingsScreen extends StatefulWidget {
  const MeetingsScreen({super.key});

  @override
  State<MeetingsScreen> createState() => _MeetingsScreenState();
}

class _MeetingsScreenState extends State<MeetingsScreen> {
  Map<String, dynamic> _data = {};

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final data = await StorageService.load();
    setState(() => _data = data);
  }

  Future<void> _addMeeting() async {
    final data = await StorageService.load();
    final accessors = DataAccessors(data);
    final m = Meeting(
      id: "m${DateTime.now().millisecondsSinceEpoch}",
      title: "New meeting",
      when: "To be scheduled",
      notes: "",
      cancelled: false,
    );
    accessors.setMeetings([...accessors.meetings, m]);
    await StorageService.save(data);
    setState(() => _data = data);
  }

  @override
  Widget build(BuildContext context) {
    final accessors = DataAccessors(_data);
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        for (final m in accessors.meetings)
          Card(
            child: ListTile(
              title: Text(m.title),
              subtitle: Text(m.when),
              trailing: Text(m.cancelled ? "Cancelled" : "Confirmed"),
            ),
          ),
        ElevatedButton(onPressed: _addMeeting, child: const Text("Book a meeting")),
      ],
    );
  }
}
