import 'package:flutter/material.dart';
import '../services/storage_service.dart';
import '../services/data_accessors.dart';
import '../models.dart';

/// Completed projects screen: projects that reached 100%.
class CompletedScreen extends StatefulWidget {
  const CompletedScreen({super.key});

  @override
  State<CompletedScreen> createState() => _CompletedScreenState();
}

class _CompletedScreenState extends State<CompletedScreen> {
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

  @override
  Widget build(BuildContext context) {
    final accessors = DataAccessors(_data);
    final completed = accessors.projects.where((p) => p.status == ProjectStatus.completed).toList();
    if (completed.isEmpty) {
      return const Center(child: Text("No completed projects yet."));
    }
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        for (final p in completed)
          ListTile(
            leading: const Icon(Icons.check_circle),
            title: Text(p.title),
            subtitle: Text(p.kind),
          ),
      ],
    );
  }
}
