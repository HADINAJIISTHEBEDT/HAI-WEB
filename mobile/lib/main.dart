import 'package:flutter/material.dart';
import 'screens/home_screen.dart';
import 'screens/request_screen.dart';
import 'screens/estimate_screen.dart';
import 'screens/projects_screen.dart';
import 'screens/chat_screen.dart';
import 'screens/meetings_screen.dart';
import 'screens/completed_screen.dart';

void main() {
  runApp(const HaiApp());
}

class HaiApp extends StatelessWidget {
  const HaiApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: "HAI",
      theme: ThemeData(useMaterial3: true, colorSchemeSeed: Colors.blue),
      home: const HaiShell(),
    );
  }
}

class HaiShell extends StatefulWidget {
  const HaiShell({super.key});

  @override
  State<HaiShell> createState() => _HaiShellState();
}

class _HaiShellState extends State<HaiShell> {
  int _index = 0;

  static const List<Widget> _screens = [
    HomeScreen(),
    RequestScreen(),
    EstimateScreen(),
    ProjectsScreen(),
    ChatScreen(),
    MeetingsScreen(),
    CompletedScreen(),
  ];

  static const List<String> _labels = [
    "Home",
    "Request",
    "Estimate",
    "Projects",
    "Chat",
    "Meetings",
    "Done",
  ];
  static const List<IconData> _icons = [
    Icons.home,
    Icons.add_circle,
    Icons.calculate,
    Icons.work,
    Icons.chat_bubble,
    Icons.calendar_month,
    Icons.check_circle,
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: IndexedStack(index: _index, children: _screens),
      bottomNavigationBar: BottomNavigationBar(
        currentIndex: _index,
        onTap: (i) => setState(() => _index = i),
        type: BottomNavigationBarType.fixed,
        items: [
          for (int i = 0; i < _labels.length; i++)
            BottomNavigationBarItem(icon: Icon(_icons[i]), label: _labels[i]),
        ],
      ),
    );
  }
}
