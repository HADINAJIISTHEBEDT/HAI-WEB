import 'package:flutter/material.dart';
import '../services/storage_service.dart';
import '../services/data_accessors.dart';
import '../services/app_events.dart';
import '../models.dart';

/// Request screen: submit a new website / mobile app / AI solution request.
class RequestScreen extends StatefulWidget {
  const RequestScreen({super.key});

  @override
  State<RequestScreen> createState() => _RequestScreenState();
}

class _RequestScreenState extends State<RequestScreen> {
  final _formKey = GlobalKey<FormState>();
  final _typeController = TextEditingController();
  final _summaryController = TextEditingController();
  final _nameController = TextEditingController();
  final _emailController = TextEditingController();

  @override
  void initState() {
    super.initState();
    _typeController.text = "website";
  }

  String? _required(String? value) {
    if (value == null || value.trim().isEmpty) return "Required";
    return null;
  }

  String? _email(String? value) {
    if (value == null || !value.contains("@")) return "Invalid email";
    return null;
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    final data = await StorageService.load();
    final accessors = DataAccessors(data);
    final requests = accessors.requests;
    final request = HAIRequest(
      id: "r${DateTime.now().millisecondsSinceEpoch}",
      type: _typeController.text.trim(),
      summary: _summaryController.text.trim(),
      contactName: _nameController.text.trim(),
      contactEmail: _emailController.text.trim(),
      createdAt: DateTime.now().toIso8601String(),
    );
    accessors.setRequests([...requests, request]);
    await StorageService.save(data);
    AppEvents.notifyDataChanged();
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text("Request submitted.")),
    );
    _clear();
  }

  void _clear() {
    _formKey.currentState?.reset();
    _typeController.text = "website";
    _summaryController.clear();
    _nameController.clear();
    _emailController.clear();
  }

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Form(
          key: _formKey,
          child: Column(
            children: [
              DropdownButtonFormField<String>(
                decoration: const InputDecoration(labelText: "Type"),
                items: const [
                  DropdownMenuItem(value: "website", child: Text("Website")),
                  DropdownMenuItem(value: "mobile", child: Text("Mobile app")),
                  DropdownMenuItem(value: "ai", child: Text("AI solution")),
                ],
                onChanged: (v) => _typeController.text = v ?? "website",
                initialValue: "website",
              ),
              const SizedBox(height: 12),
              TextFormField(
                controller: _summaryController,
                decoration: const InputDecoration(labelText: "What do you need?"),
                validator: _required,
              ),
              TextFormField(
                controller: _nameController,
                decoration: const InputDecoration(labelText: "Your name"),
                validator: _required,
              ),
              TextFormField(
                controller: _emailController,
                decoration: const InputDecoration(labelText: "Your email"),
                validator: _email,
              ),
              const SizedBox(height: 16),
              ElevatedButton(onPressed: _submit, child: const Text("Submit request")),
            ],
          ),
        ),
      ],
    );
  }
}
