import 'dart:async';

import 'package:material_ui/material_ui.dart';

import '../../app/services.dart';
import '../../app/theme.dart';
import '../../data/club_time.dart';
import 'calendar.dart';

/// The Calendar tab's icon, with a pink dot while an upcoming club event is
/// listed that this device hasn't seen on the Calendar tab yet. Opening the
/// tab marks them seen.
class CalendarTabIcon extends StatefulWidget {
  const CalendarTabIcon({super.key, required this.active});

  /// The Calendar tab is showing.
  final bool active;

  static const seenKey = 'calendar.seenEvents';

  @override
  State<CalendarTabIcon> createState() => _CalendarTabIconState();
}

class _CalendarTabIconState extends State<CalendarTabIcon> {
  AppServices? _services;
  Set<String> _upcoming = const {};
  Set<String> _unseen = const {};

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final services = AppScope.of(context);
    if (identical(services, _services)) return;
    _services?.club.removeListener(_refresh);
    _services = services..club.addListener(_refresh);
    _refresh();
  }

  @override
  void didUpdateWidget(CalendarTabIcon old) {
    super.didUpdateWidget(old);
    if (widget.active && !old.active) unawaited(_markSeen());
  }

  @override
  void dispose() {
    _services?.club.removeListener(_refresh);
    super.dispose();
  }

  Future<void> _refresh() async {
    final services = _services;
    if (services == null) return;
    try {
      final data = await services.club.data;
      final upcoming = {
        for (final e in upcomingEvents(data, today: clubToday(), limit: 1000))
          e.id,
      };
      final seen = await _seen(services);
      if (!mounted) return;
      setState(() {
        _upcoming = upcoming;
        _unseen = upcoming.difference(seen);
      });
      if (widget.active) await _markSeen();
    } on Object {
      // No dot when the schedule or storage can't be read.
    }
  }

  Future<Set<String>> _seen(AppServices services) async =>
      (await services.prefs.getStringList(CalendarTabIcon.seenKey) ?? const [])
          .toSet();

  Future<void> _markSeen() async {
    final services = _services;
    if (services == null || _unseen.isEmpty) return;
    setState(() => _unseen = const {});
    try {
      // Only upcoming ids are kept, so the list doesn't grow forever.
      await services.prefs.setStringList(
        CalendarTabIcon.seenKey,
        _upcoming.toList(),
      );
    } on Object {
      // The dot comes back next launch; nothing else depends on it.
    }
  }

  @override
  Widget build(BuildContext context) => Badge(
    key: const Key('calendar-new-dot'),
    isLabelVisible: _unseen.isNotEmpty,
    smallSize: 9,
    backgroundColor: Brand.pink,
    child: const Icon(Icons.calendar_month_outlined),
  );
}
