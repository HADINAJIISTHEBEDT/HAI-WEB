import 'package:flutter/material.dart';
import '../services/storage_service.dart';
import '../services/data_accessors.dart';
import '../services/app_events.dart';

/// Home screen: services list, latest notifications, quick actions.
class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  Map<String, dynamic> _data = {};

  @override
  void initState() {
    super.initState();
    _load();
    AppEvents.dataRevision.addListener(_load);
  }

  @override
  void dispose() {
    AppEvents.dataRevision.removeListener(_load);
    super.dispose();
  }

  Future<void> _load() async {
    final data = await StorageService.load();
    if (!mounted) return;
    setState(() => _data = data);
  }

  @override
  Widget build(BuildContext context) {
    final accessors = DataAccessors(_data);
    return RefreshIndicator(
      onRefresh: _load,
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          const Text(
            "HAI Software Intelligence",
            style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold),
          ),
          const SizedBox(height: 4),
          Text(
            "Websites · Mobile apps · AI solutions",
            style: TextStyle(color: Colors.grey.shade700),
          ),
          const SizedBox(height: 16),
          const Text(
            "Services",
            style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
          ),
          for (final s in accessors.services)
            ListTile(
              leading: Text(s.icon, style: const TextStyle(fontSize: 24)),
              title: Text(s.name),
              subtitle: Text(s.description),
            ),
          const Divider(height: 32),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text(
                "Notifications",
                style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
              ),
              TextButton.icon(
                onPressed: _load,
                icon: const Icon(Icons.refresh, size: 18),
                label: const Text("Refresh"),
              ),
            ],
          ),
          if (accessors.notifications.isEmpty)
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 8),
              child: Text("No notifications yet."),
            ),
          for (final n in accessors.notifications)
            Card(
              child: ListTile(
                leading: const Icon(Icons.notifications_active_outlined),
                title: Text(n.title),
                subtitle: Text(n.body),
              ),
            ),
        ],
      ),
    );
  }
}
