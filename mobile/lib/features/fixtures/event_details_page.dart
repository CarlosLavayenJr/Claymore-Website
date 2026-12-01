import 'package:material_ui/material_ui.dart';

import '../../app/services.dart';
import '../../data/club_repository.dart';
import '../../shared/widgets.dart';
import 'calendar.dart';

/// `/event/:id`. Uses the event passed by the card, or finds it in the loaded
/// calendar when opened directly (web reload, deep link).
class EventDetailsPage extends StatelessWidget {
  const EventDetailsPage({super.key, required this.id, this.event});

  final String id;
  final CalendarEvent? event;

  @override
  Widget build(BuildContext context) {
    final services = AppScope.of(context);
    return Scaffold(
      appBar: AppBar(title: const Text('EVENT DETAILS')),
      body: SafeArea(
        top: false,
        child: ContentWidth(
          child: event != null
              ? _Details(event: event!)
              : FutureBuilder<ClubData>(
                  future: services.club.data,
                  builder: (context, snapshot) {
                    if (!snapshot.hasData && !snapshot.hasError) {
                      return const Center(child: CircularProgressIndicator());
                    }
                    final match = snapshot.data?.events
                        .where((e) => e.id == id)
                        .firstOrNull;
                    return match == null
                        ? const PageList(
                            children: [
                              StatusPanel(message: 'This event isn’t listed.'),
                            ],
                          )
                        : _Details(event: match);
                  },
                ),
        ),
      ),
    );
  }
}

class _Details extends StatelessWidget {
  const _Details({required this.event});
  final CalendarEvent event;

  @override
  Widget build(BuildContext context) {
    final localizations = MaterialLocalizations.of(context);
    final small = Theme.of(context).textTheme.bodySmall;
    return PageList(
      children: [
        Eyebrow(localizations.formatFullDate(event.date)),
        const SizedBox(height: 12),
        Panel(featured: true, child: EventHeader(event: event, logoSize: 64)),
        const SizedBox(height: 24),
        const SectionHeading('DETAILS'),
        Panel(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                event.time.isEmpty
                    ? 'Time to be announced'
                    : event.isFestival
                    ? event.time
                    : 'Starts ${event.time}',
              ),
              if (event.venue.isNotEmpty) Text(event.venue),
              if (event.address.isNotEmpty) Text(event.address, style: small),
              if (event.place.isEmpty) const Text('Venue to be announced'),
              if (event.description.isNotEmpty) ...[
                const SizedBox(height: 8),
                Text(event.description),
              ],
              if (event.directions.isNotEmpty)
                DirectionsButton(venue: event.directions),
            ],
          ),
        ),
        if (event.participants.isNotEmpty) ...[
          const SizedBox(height: 24),
          const SectionHeading('TEAMS'),
          Panel(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [for (final team in event.participants) Text(team)],
            ),
          ),
        ],
        if (event.socialVenue.isNotEmpty) ...[
          const SizedBox(height: 24),
          const SectionHeading('SOCIAL AFTER'),
          Panel(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(event.socialVenue),
                if (event.socialAddress.isNotEmpty)
                  Text(event.socialAddress, style: small),
                DirectionsButton(
                  venue: event.socialAddress.isNotEmpty
                      ? event.socialAddress
                      : event.socialVenue,
                ),
              ],
            ),
          ),
        ],
      ],
    );
  }
}
