import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'package:hai_app/main.dart';

void main() {
  testWidgets('Home screen shows HAI services', (WidgetTester tester) async {
    SharedPreferences.setMockInitialValues(<String, Object>{});

    await tester.pumpWidget(const HaiApp());
    await tester.pumpAndSettle();

    expect(find.text('Services'), findsOneWidget);
    expect(find.text('Web Development'), findsOneWidget);
    expect(find.text('Mobile Apps'), findsOneWidget);
    expect(find.text('AI Solutions'), findsOneWidget);
  });
}
