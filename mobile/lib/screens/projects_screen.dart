import 'package:flutter/material.dart';
import '../services/storage_service.dart';
import '../services/data_accessors.dart';
import '../models.dart';

/// Projects screen: track progress of each project.
class ProjectsScreen extends StatefulWidget {
  const ProjectsScreen({super.key});

  @override
  State<ProjectsScreen> createState() => _ProjectsScreenState();
}

class _ProjectsScreenState extends State<ProjectsScreen> {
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

  Future<void> _advance(Project project) async {
    final data = await StorageService.load();
    final accessors = DataAccessors(data);
    final idx = accessors.projects.indexWhere((p) => p.id == project.id);
    if (idx < 0) return;
    var p = accessors.projects[idx];
    if (p.status == ProjectStatus.completed) return;
    p.progress = p.progress + 25;
    if (p.progress >= 100) {
      p.status = ProjectStatus.completed;
      p.updates = [
        ...p.updates,
        ProjectUpdate(text: "Project completed.", at: DateTime.now().toIso8601String()),
      ];
    } else {
      p.updates = [
        ...p.updates,
        ProjectUpdate(text: "Progress updated to ${p.progress}%.", at: DateTime.now().toIso8601String()),
      ];
    }
    final updated = [...accessors.projects];
    updated[idx] = p;
    accessors.setProjects(updated);
    await StorageService.save(data);
    setState(() => _data = data);
  }

  @override
  Widget build(BuildContext context) {
    final accessors = DataAccessors(_data);
    if (accessors.projects.isEmpty) {
      return const Center(child: Text("No projects yet."));
    }
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        for (final p in accessors.projects)
          Card(
            child: ListTile(
              title: Text(p.title),
              subtitle: Text("${p.kind} · ${p.status.replaceAll('_', ' ')} · ${p.progress}%"),
              trailing: ElevatedButton(
                onPressed: p.status == ProjectStatus.completed ? null : () => _advance(p),
                child: Text(p.status == ProjectStatus.completed ? "Done" : "Advance"),
              ),
            ),
          ),
      ],
    );
  }
}
