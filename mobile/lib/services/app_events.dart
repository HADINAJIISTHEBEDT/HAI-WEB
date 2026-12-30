import 'package:flutter/foundation.dart';

/// Tiny app-wide event bus. Screens increment [dataRevision] after
/// persisting changes; screens that show shared data (e.g. Home's
/// notification list) listen and reload.
class AppEvents {
  AppEvents._();

  static final ValueNotifier<int> dataRevision = ValueNotifier<int>(0);

  static void notifyDataChanged() {
    dataRevision.value = dataRevision.value + 1;
  }
}
