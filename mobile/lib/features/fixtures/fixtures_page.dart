import 'package:material_ui/material_ui.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../app/services.dart';
import '../../app/theme.dart';
import '../../data/club_time.dart';
import '../../shared/widgets.dart';
import 'availability.dart';
import 'calendar.dart';
import 'club_data_view.dart';
import 'fixture_card.dart';
import '../../shared/formats.dart';

class FixturesPage extends StatefulWidget {
  const FixturesPage({super.key});

  @override
  State<FixturesPage> createState() => _FixturesPageState();
}

class _FixturesPageState extends State<FixturesPage> {
  bool history = false;
  int? season;
  CalendarFilter filter = CalendarFilter.all;

  @override
  Widget build(BuildContext context) {
    final preview = AppScope.of(context).showAvailability;
    return ValueListenableBuilder(
      valueListenable: preview,
      builder: (context, showAvailability, _) => ClubDataView(
        storageKey: 'fixtures',
        builder: (context, clubData) {
          final today = clubToday();
          final seasons =
              calendarEntries(
                  clubData,
                  today: today,
                  history: true,
                ).map((e) => e.season).nonNulls.toSet().toList()
                ..sort((a, b) => b.compareTo(a));
          final selectedSeason = seasons.contains(season) ? season : null;
          final visible = calendarEntries(
            clubData,
            today: today,
            history: history,
            filter: filter,
            season: selectedSeason,
          );
          final empty = switch (filter) {
            CalendarFilter.games => 'games',
            CalendarFilter.events => 'club events',
            CalendarFilter.all => 'games or events',
          };
          return [
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Expanded(child: SectionHeading('CALENDAR')),
                _WhenMenu(
                  history: history,
                  onChanged: (value) => setState(() => history = value),
                ),
                if (!history && filter != CalendarFilter.events)
                  const AddToCalendarButton(),
              ],
            ),
            CalendarTabs(
              selected: filter,
              onSelected: (value) => setState(() => filter = value),
            ),
            const SizedBox(height: 14),
            if (history)
              DropdownButton<int>(
                isExpanded: true,
                value: selectedSeason ?? 0,
                items: [
                  const DropdownMenuItem(value: 0, child: Text('All seasons')),
                  for (final year in seasons)
                    DropdownMenuItem(
                      value: year,
                      child: Text('Season ${seasonLabel(year)}'),
                    ),
                ],
                onChanged: (value) =>
                    setState(() => season = value == 0 ? null : value),
              ),
            if (visible.isEmpty)
              Panel(
                child: Text(
                  history
                      ? 'No past $empty listed.'
                      : 'No upcoming $empty listed.',
                ),
              ),
            for (final entry in visible)
              Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: entry.fixture != null
                    ? FixtureCard(
                        key: ValueKey(entry.id),
                        fixture: entry.fixture!,
                        availability:
                            showAvailability &&
                            (AppScope.of(context).auth.user?.plays ?? true) &&
                            !history &&
                            takesAvailability(entry.fixture!),
                      )
                    : EventCard(key: ValueKey(entry.id), event: entry.event!),
              ),
          ];
        },
      ),
    );
  }
}

/// "Upcoming ▾" / "History ▾": a small switch beside the heading.
class _WhenMenu extends StatelessWidget {
  const _WhenMenu({required this.history, required this.onChanged});
  final bool history;
  final ValueChanged<bool> onChanged;

  @override
  Widget build(BuildContext context) => PopupMenuButton<bool>(
    key: const Key('calendar-when'),
    tooltip: 'Upcoming or history',
    initialValue: history,
    onSelected: onChanged,
    itemBuilder: (_) => const [
      PopupMenuItem(value: false, child: Text('Upcoming')),
      PopupMenuItem(value: true, child: Text('History')),
    ],
    child: Padding(
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 12),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(
            history ? 'History' : 'Upcoming',
            style: const TextStyle(
              fontSize: 14,
              fontWeight: FontWeight.w600,
              color: Brand.ink,
            ),
          ),
          const Icon(Icons.arrow_drop_down, color: Brand.ink),
        ],
      ),
    ),
  );
}

/// All / Games / Events as tabs: the label row with a pink underline under
/// the selected one, over a divider.
class CalendarTabs extends StatelessWidget {
  const CalendarTabs({
    super.key,
    required this.selected,
    required this.onSelected,
  });

  final CalendarFilter selected;
  final ValueChanged<CalendarFilter> onSelected;

  static const tabs = [
    (CalendarFilter.all, 'All'),
    (CalendarFilter.games, 'Games'),
    (CalendarFilter.events, 'Events'),
  ];

  @override
  Widget build(BuildContext context) => DecoratedBox(
    decoration: const BoxDecoration(
      border: Border(bottom: BorderSide(color: Brand.divider)),
    ),
    child: Row(
      children: [
        for (final (value, label) in tabs)
          Expanded(
            child: Semantics(
              selected: value == selected,
              button: true,
              child: InkWell(
                key: Key('calendar-filter-${value.name}'),
                onTap: () => onSelected(value),
                child: Container(
                  padding: const EdgeInsets.symmetric(vertical: 12),
                  decoration: BoxDecoration(
                    border: Border(
                      bottom: BorderSide(
                        color: value == selected
                            ? Brand.pink
                            : Colors.transparent,
                        width: 3,
                      ),
                    ),
                  ),
                  child: Text(
                    label.toUpperCase(),
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: 13,
                      letterSpacing: 1.1,
                      fontWeight: FontWeight.w700,
                      color: value == selected ? Brand.ink : Brand.secondary,
                    ),
                  ),
                ),
              ),
            ),
          ),
      ],
    ),
  );
}

/// Subscribes the phone's calendar to every Claymores fixture
/// (webcal://www.claymoresrfc.com/calendar.ics). Kickoffs and venues update
/// on their own.
class AddToCalendarButton extends StatelessWidget {
  const AddToCalendarButton({super.key});

  static final calendar = Uri.parse(
    'webcal://www.claymoresrfc.com/calendar.ics',
  );

  @override
  Widget build(BuildContext context) => IconButton(
    key: const Key('add-to-calendar'),
    tooltip: 'Add all matches to your calendar',
    onPressed: () async {
      var opened = false;
      try {
        opened = await launchUrl(
          calendar,
          mode: LaunchMode.externalApplication,
        );
      } on Exception {
        opened = false;
      }
      if (!opened && context.mounted) {
        showMessage(context, 'Couldn’t open your calendar.');
      }
    },
    icon: const Icon(Icons.edit_calendar_outlined, color: Brand.ink),
  );
}
