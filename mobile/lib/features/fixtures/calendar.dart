import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../app/theme.dart';
import '../../data/club_repository.dart';
import '../../shared/team_logo.dart';
import '../../shared/widgets.dart';
import 'fixture_card.dart';

/// What the calendar shows: everything, only matches, or only club events
/// (socials, festivals, work days, and match-listed events like the Highland
/// Games).
enum CalendarFilter { all, games, events }

/// One row on the calendar: a match or a CMS event.
class CalendarEntry {
  const CalendarEntry.fixture(Fixture this.fixture) : event = null;
  const CalendarEntry.event(CalendarEvent this.event) : fixture = null;

  final Fixture? fixture;
  final CalendarEvent? event;

  DateTime get date => fixture?.date ?? event!.date;
  int? get season => fixture != null ? fixture!.season : event!.season;
  bool get isGame => fixture != null && !fixture!.isClubEvent;
  String get id => fixture?.id ?? event!.id;
}

/// Club events to list on their own. A festival the league also lists as a
/// Claymores vs Claymores match on the same day is shown as that match, which
/// carries the players' availability; its details link to the festival.
List<CalendarEvent> listedEvents(ClubData data) {
  final clubEventDays = {
    for (final f in data.fixtures)
      if (f.isClubEvent) _day(f.date),
  };
  return [
    for (final e in data.events)
      if (!(e.isFestival && clubEventDays.contains(_day(e.date)))) e,
  ];
}

/// The festival a match-listed club event stands for, if any.
CalendarEvent? festivalFor(Fixture fixture, ClubData data) =>
    !fixture.isClubEvent
    ? null
    : data.events
          .where((e) => e.isFestival && _day(e.date) == _day(fixture.date))
          .firstOrNull;

/// The next few club events from [today], soonest first.
List<CalendarEvent> upcomingEvents(
  ClubData data, {
  required DateTime today,
  int limit = 3,
}) =>
    (listedEvents(data).where((e) => !e.date.isBefore(today)).toList()
          ..sort((a, b) => a.date.compareTo(b.date)))
        .take(limit)
        .toList();

/// The calendar's rows, soonest first (upcoming) or latest first (history).
List<CalendarEntry> calendarEntries(
  ClubData data, {
  required DateTime today,
  bool history = false,
  CalendarFilter filter = CalendarFilter.all,
  int? season,
}) {
  final entries = [
    for (final f in data.fixtures) CalendarEntry.fixture(f),
    for (final e in listedEvents(data)) CalendarEntry.event(e),
  ];
  final visible = entries.where((entry) {
    if (entry.date.isBefore(today) != history) return false;
    if (history && season != null && entry.season != season) return false;
    return switch (filter) {
      CalendarFilter.all => true,
      CalendarFilter.games => entry.isGame,
      CalendarFilter.events => !entry.isGame,
    };
  }).toList();
  visible.sort(
    (a, b) => history ? b.date.compareTo(a.date) : a.date.compareTo(b.date),
  );
  return visible;
}

DateTime _day(DateTime date) => DateTime(date.year, date.month, date.day);

String eventLocation(CalendarEvent event) =>
    '/event/${Uri.encodeComponent(event.id)}';

/// A club event on the calendar, in the same shape as a match card.
class EventCard extends StatelessWidget {
  const EventCard({
    super.key,
    required this.event,
    this.fill = false,
    this.featured = false,
  });
  final CalendarEvent event;

  /// The blue border of Home's featured card.
  final bool featured;

  /// Stretches the card to the height it's given (see [FixtureCard.fill]).
  final bool fill;

  @override
  Widget build(BuildContext context) {
    final localizations = MaterialLocalizations.of(context);
    final date =
        '${localizations.formatMediumDate(event.date)}, ${event.date.year}';
    final details = [
      event.time.isEmpty ? 'Time TBA' : event.time,
      if (event.place.isNotEmpty) event.place,
    ].join(' · ');
    final panel = Panel(
      featured: featured,
      padding: EdgeInsets.zero,
      child: Semantics(
        button: true,
        label: event.title,
        child: InkWell(
          onTap: () => context.push(eventLocation(event), extra: event),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                EventHeader(event: event),
                const SizedBox(height: 6),
                Text(
                  details,
                  textAlign: TextAlign.center,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(fontSize: 12, color: Brand.secondary),
                ),
              ],
            ),
          ),
        ),
      ),
    );
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Eyebrow(date),
        const SizedBox(height: 8),
        if (fill) Expanded(child: panel) else panel,
      ],
    );
  }
}

/// Crest, the event's name, and its type, like a match-listed club event.
class EventHeader extends StatelessWidget {
  const EventHeader({super.key, required this.event, this.logoSize = 40});
  final CalendarEvent event;
  final double logoSize;

  @override
  Widget build(BuildContext context) => Row(
    children: [
      Padding(
        padding: const EdgeInsets.fromLTRB(4, 2, 12, 2),
        child: TeamLogo(name: 'Claymores', url: null, size: logoSize),
      ),
      Expanded(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              event.title.toUpperCase(),
              style: const TextStyle(
                fontSize: 13,
                color: Brand.ink,
                fontWeight: FontWeight.w700,
                letterSpacing: 1.1,
              ),
            ),
            const SizedBox(height: 4),
            FixtureBadge(
              label: event.isFestival ? 'FESTIVAL' : 'CLUB EVENT',
              accent: true,
            ),
          ],
        ),
      ),
    ],
  );
}

/// Home's "NEXT UP": one card at a time (the next match, then the next club
/// events), swiped sideways, with dots under it. The card keeps its own height.
class NextUp extends StatefulWidget {
  const NextUp({super.key, required this.pages});
  final List<Widget> pages;

  @override
  State<NextUp> createState() => _NextUpState();
}

class _NextUpState extends State<NextUp> {
  int index = 0;

  /// How far the finger has moved the cards, as a fraction of the width.
  double drag = 0;
  bool dragging = false;

  void go(int to) {
    if (to < 0 || to >= widget.pages.length) return;
    setState(() {
      index = to;
      drag = 0;
      dragging = false;
    });
  }

  double _width() =>
      (context.findRenderObject() as RenderBox?)?.size.width ?? 1;

  void _update(DragUpdateDetails details) {
    final count = widget.pages.length;
    var next = drag + details.delta.dx / _width();
    // Resist past the first and last card.
    if ((index == 0 && next > 0) || (index == count - 1 && next < 0)) {
      next = drag + details.delta.dx / _width() * 0.3;
    }
    setState(() {
      dragging = true;
      drag = next.clamp(-1.0, 1.0);
    });
  }

  void _end(DragEndDetails details) {
    final velocity = details.primaryVelocity ?? 0;
    if (drag < -0.2 || velocity < -300) {
      go(index + 1 < widget.pages.length ? index + 1 : index);
    } else if (drag > 0.2 || velocity > 300) {
      go(index > 0 ? index - 1 : index);
    } else {
      go(index);
    }
  }

  @override
  Widget build(BuildContext context) {
    final count = widget.pages.length;
    final current = index.clamp(0, count - 1);
    return Column(
      children: [
        GestureDetector(
          key: const Key('next-up'),
          behavior: HitTestBehavior.translucent,
          onHorizontalDragUpdate: count > 1 ? _update : null,
          onHorizontalDragEnd: count > 1 ? _end : null,
          onHorizontalDragCancel: () => go(current),
          // Every card is laid out, so the stack is as tall as the tallest
          // and the others stretch to match. The cards sit side by side and
          // follow the finger.
          child: ClipRect(
            child: IntrinsicHeight(
              child: Stack(
                fit: StackFit.expand,
                children: [
                  for (var i = 0; i < count; i++)
                    IgnorePointer(
                      ignoring: i != current,
                      child: ExcludeSemantics(
                        excluding: i != current,
                        child: AnimatedSlide(
                          duration: dragging
                              ? Duration.zero
                              : const Duration(milliseconds: 250),
                          curve: Curves.easeOutCubic,
                          // A small gap between neighbouring cards.
                          offset: Offset((i - current) * 1.04 + drag, 0),
                          child: widget.pages[i],
                        ),
                      ),
                    ),
                ],
              ),
            ),
          ),
        ),
        if (count > 1) ...[
          const SizedBox(height: 10),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              for (var i = 0; i < count; i++)
                Semantics(
                  button: true,
                  selected: i == current,
                  label: 'Card ${i + 1} of $count',
                  child: GestureDetector(
                    key: Key('next-up-dot-$i'),
                    onTap: () => go(i),
                    child: Padding(
                      padding: const EdgeInsets.all(4),
                      child: AnimatedContainer(
                        duration: const Duration(milliseconds: 200),
                        width: i == current ? 18 : 7,
                        height: 7,
                        decoration: BoxDecoration(
                          color: i == current ? Brand.pink : Brand.divider,
                          borderRadius: BorderRadius.circular(4),
                        ),
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ],
      ],
    );
  }
}
