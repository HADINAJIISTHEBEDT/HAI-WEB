import 'package:flutter/material.dart';
import '../services/storage_service.dart';
import '../services/data_accessors.dart';
import '../models.dart';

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
  }

  Future<void> _load() async {
    final data = await StorageService.load();
    setState(() => _data = data);
  }

  @override
  Widget build(BuildContext context) {
    final accessors = DataAccessors(_data);
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        const Text(
          "Services",
          style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
        ),
        for (final s in accessors.services)
          ListTile(
            leading: Text(s.icon),
            title: Text(s.name),
            subtitle: Text(s.description),
          ),
        const Divider(),
        const Text(
          "Notifications",
          style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
        ),
        for (final n in accessors.notifications)
          ListTile(title: Text(n.title), subtitle: Text(n.body)),
      ],
    );
  }
}
