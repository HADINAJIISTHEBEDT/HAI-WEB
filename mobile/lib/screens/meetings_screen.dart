import 'package:flutter/material.dart';
import '../services/storage_service.dart';
import '../services/data_accessors.dart';
import '../services/notification_service.dart';
import '../services/app_events.dart';
import '../models.dart';

/// Meetings screen: list booked meetings and book new ones.
class MeetingsScreen extends StatefulWidget {
  const MeetingsScreen({super.key});

  @override
  State<MeetingsScreen> createState() => _MeetingsScreenState();
}

class _MeetingsScreenState extends State<MeetingsScreen> {
  Map<String, dynamic> _data = {};
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final data = await StorageService.load();
    if (!mounted) return;
    setState(() {
      _data = data;
      _loading = false;
    });
  }

  Future<void> _bookMeeting() async {
    final draft = await showModalBottomSheet<_MeetingDraft>(
      context: context,
      isScrollControlled: true,
      builder: (_) => const _MeetingForm(),
    );
    if (draft == null) return;

    final data = await StorageService.load();
    final accessors = DataAccessors(data);

    final meeting = Meeting(
      id: "m${DateTime.now().millisecondsSinceEpoch}",
      title: draft.title,
      when: draft.when,
      notes: draft.notes,
      cancelled: false,
    );
    accessors.setMeetings([...accessors.meetings, meeting]);

    final note = AppNotification(
      id: "n${DateTime.now().millisecondsSinceEpoch}",
      title: "Meeting booked",
      body: "${meeting.title} · ${meeting.when}",
      at: DateTime.now().toIso8601String(),
    );
    accessors.setNotifications([note, ...accessors.notifications]);

    await StorageService.save(data);
    await NotificationService.show(note.title, note.body);
    AppEvents.notifyDataChanged();

    if (!mounted) return;
    setState(() => _data = data);
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text("Meeting booked.")),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) {
      return const Center(child: CircularProgressIndicator());
    }
    final accessors = DataAccessors(_data);
    final meetings = accessors.meetings;
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        const Text(
          "Meetings",
          style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
        ),
        const SizedBox(height: 8),
        if (meetings.isEmpty)
          const Padding(
            padding: EdgeInsets.symmetric(vertical: 16),
            child: Text("No meetings booked yet."),
          ),
        for (final m in meetings)
          Card(
            child: ListTile(
              leading: Icon(
                m.cancelled ? Icons.event_busy : Icons.event_available,
              ),
              title: Text(m.title),
              subtitle: Text(
                m.notes.isEmpty ? m.when : "${m.when}\n${m.notes}",
              ),
              isThreeLine: m.notes.isNotEmpty,
              trailing: Text(m.cancelled ? "Cancelled" : "Confirmed"),
            ),
          ),
        const SizedBox(height: 12),
        ElevatedButton.icon(
          onPressed: _bookMeeting,
          icon: const Icon(Icons.calendar_month),
          label: const Text("Book a meeting"),
        ),
      ],
    );
  }
}

class _MeetingDraft {
  final String title;
  final String when;
  final String notes;

  _MeetingDraft({required this.title, required this.when, required this.notes});
}

class _MeetingForm extends StatefulWidget {
  const _MeetingForm();

  @override
  State<_MeetingForm> createState() => _MeetingFormState();
}

class _MeetingFormState extends State<_MeetingForm> {
  final _formKey = GlobalKey<FormState>();
  final _titleController = TextEditingController(text: "Project discovery call");
  final _notesController = TextEditingController();
  DateTime? _date;
  TimeOfDay? _time;

  @override
  void dispose() {
    _titleController.dispose();
    _notesController.dispose();
    super.dispose();
  }

  String _two(int n) => n.toString().padLeft(2, "0");

  String _formatWhen(DateTime date, TimeOfDay time) {
    final hour = _two(time.hour);
    final minute = _two(time.minute);
    return "${date.year}-${_two(date.month)}-${_two(date.day)} $hour:$minute";
  }

  Future<void> _pickDate() async {
    final now = DateTime.now();
    final picked = await showDatePicker(
      context: context,
      initialDate: now.add(const Duration(days: 1)),
      firstDate: now,
      lastDate: now.add(const Duration(days: 365)),
    );
    if (picked != null) setState(() => _date = picked);
  }

  Future<void> _pickTime() async {
    final picked = await showTimePicker(
      context: context,
      initialTime: const TimeOfDay(hour: 10, minute: 0),
    );
    if (picked != null) setState(() => _time = picked);
  }

  void _submit() {
    if (!_formKey.currentState!.validate()) return;
    if (_date == null || _time == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text("Please pick a date and time.")),
      );
      return;
    }
    Navigator.of(context).pop(
      _MeetingDraft(
        title: _titleController.text.trim(),
        when: _formatWhen(_date!, _time!),
        notes: _notesController.text.trim(),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.of(context).viewInsets.bottom;
    return Padding(
      padding: EdgeInsets.fromLTRB(16, 16, 16, 16 + bottomInset),
      child: Form(
        key: _formKey,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Text(
              "Book a meeting",
              style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _titleController,
              decoration: const InputDecoration(labelText: "Meeting title"),
              validator: (v) =>
                  (v == null || v.trim().isEmpty) ? "Required" : null,
            ),
            const SizedBox(height: 8),
            Row(
              children: [
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: _pickDate,
                    icon: const Icon(Icons.date_range),
                    label: Text(
                      _date == null
                          ? "Pick date"
                          : "${_date!.year}-${_two(_date!.month)}-${_two(_date!.day)}",
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: _pickTime,
                    icon: const Icon(Icons.access_time),
                    label: Text(
                      _time == null
                          ? "Pick time"
                          : "${_two(_time!.hour)}:${_two(_time!.minute)}",
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8),
            TextFormField(
              controller: _notesController,
              decoration: const InputDecoration(
                labelText: "Notes (optional)",
              ),
              maxLines: 3,
            ),
            const SizedBox(height: 16),
            ElevatedButton(
              onPressed: _submit,
              child: const Text("Confirm booking"),
            ),
          ],
        ),
      ),
    );
  }
}
