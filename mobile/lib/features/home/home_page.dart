import 'package:material_ui/material_ui.dart';

import '../../app/services.dart';
import '../../data/club_time.dart';
import '../../shared/widgets.dart';
import '../fixtures/availability.dart';
import '../fixtures/calendar.dart';
import '../fixtures/club_data_view.dart';
import '../fixtures/fixture_card.dart';
import '../standings/standings_preview.dart';

class HomePage extends StatelessWidget {
  const HomePage({super.key});

  @override
  Widget build(BuildContext context) {
    final preview = AppScope.of(context).showAvailability;
    return ValueListenableBuilder(
      valueListenable: preview,
      builder: (context, showAvailability, _) => ClubDataView(
        storageKey: 'home',
        builder: (context, clubData) {
          final today = clubToday();
          final next = clubData.fixtures
              .where(
                (fixture) =>
                    fixture.status == 'upcoming' &&
                    !fixture.date.isBefore(today),
              )
              .firstOrNull;
          final practice = clubData.practice;
          final events = upcomingEvents(clubData, today: today);
          return [
            const SectionHeading('NEXT UP'),
            if (next == null && events.isEmpty)
              const Panel(child: Text('No upcoming match is listed.'))
            else
              NextUp(
                pages: [
                  if (next != null)
                    FixtureCard(
                      key: ValueKey(next.id),
                      fixture: next,
                      availability:
                          showAvailability &&
                          (AppScope.of(context).auth.user?.plays ?? true) &&
                          takesAvailability(next),
                      featured: true,
                      fill: true,
                    ),
                  for (final event in events)
                    EventCard(
                      key: ValueKey(event.id),
                      event: event,
                      fill: true,
                    ),
                ],
              ),
            const SizedBox(height: 24),
            const StandingsPreview(),
            const SectionHeading('PRACTICE'),
            Panel(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    '${practice.weekday} · ${practice.time}',
                    style: Theme.of(context).textTheme.titleLarge,
                  ),
                  const SizedBox(height: 6),
                  Text(practice.venue),
                  Text(
                    practice.address,
                    style: Theme.of(context).textTheme.bodySmall,
                  ),
                  const SizedBox(height: 8),
                  Text(practice.note),
                  DirectionsButton(venue: practice.address),
                ],
              ),
            ),
          ];
        },
      ),
    );
  }
}
