import 'package:flutter/material.dart';

/// Instant price estimate: pick a solution type, duration and complexity.
class EstimateScreen extends StatefulWidget {
  const EstimateScreen({super.key});

  @override
  State<EstimateScreen> createState() => _EstimateScreenState();
}

class _EstimateScreenState extends State<EstimateScreen> {
  int _typeIndex = 0;
  int _durationMonths = 1;
  int _complexity = 1;

  static const List<String> _types = ["Website", "Mobile app", "AI solution"];

  int get estimatedTotal {
    var base = 1500;
    switch (_types[_typeIndex]) {
      case "Website":
        base = 1500;
        break;
      case "Mobile app":
        base = 3000;
        break;
      case "AI solution":
        base = 4000;
        break;
    }
    final duration = _durationMonths;
    final complexity = _complexity;
    return base * duration * (complexity + 1) ~/ 2;
  }

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        const Text("Estimate your project"),
        DropdownButtonFormField<int>(
          decoration: const InputDecoration(labelText: "Solution type"),
          items: [
            for (int i = 0; i < _types.length; i++)
              DropdownMenuItem(value: i, child: Text(_types[i])),
          ],
          initialValue: 0,
          onChanged: (v) => setState(() => _typeIndex = v ?? 0),
        ),
        const Text("Duration (months)"),
        Slider(
          value: _durationMonths.toDouble(),
          min: 1,
          max: 12,
          divisions: 11,
          onChanged: (v) => setState(() => _durationMonths = v.round()),
        ),
        const Text("Complexity"),
        Slider(
          value: _complexity.toDouble(),
          min: 1,
          max: 5,
          divisions: 4,
          onChanged: (v) => setState(() => _complexity = v.round()),
        ),
        const Divider(),
        Text("Estimated total: \$$estimatedTotal"),
      ],
    );
  }
}
