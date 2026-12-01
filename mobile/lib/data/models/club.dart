import 'dart:convert';

import 'package:flutter/foundation.dart';

import '../teams.dart';
import '../../shared/formats.dart';

class Fixture {
  Fixture(Map<String, dynamic> json)
    : id = (json['id'] ?? json['_id']) as String,
      date = DateTime.parse(json['date'] as String),
      season = (json['season'] as num?)?.toInt(),
      home = json['homeTeam'] as String,
      away = json['awayTeam'] as String,
      homeScore = (json['homeScore'] as num?)?.toInt(),
      awayScore = (json['awayScore'] as num?)?.toInt(),
      status = json['status'] as String? ?? '',
      venue = json['venue'] as String? ?? '',
      kickoff = formatTime(json['kickoffTime'] as String? ?? ''),
      matchType = json['matchType'] as String? ?? '',
      note = json['note'] as String? ?? '',
      competition = (json['competition'] as String?)?.trim() ?? '',
      homeLogo = _logo(json['homeLogo']),
      awayLogo = _logo(json['awayLogo']);

  final String id, home, away, status, venue, kickoff, note, matchType;

  /// The league or event name, e.g. "Florida Rugby Union D3 — Pod B" or
  /// "Annual Highland games". Empty when the source has none.
  final String competition;
  final DateTime date;
  final int? season, homeScore, awayScore;
  final String? homeLogo, awayLogo;

  static String? _logo(Object? value) {
    final uri = value is String ? Uri.tryParse(value) : null;
    return uri?.scheme == 'https' && uri?.host == 'cdn.sanity.io'
        ? uri!
              .replace(queryParameters: {'w': '96', 'h': '96', 'fit': 'max'})
              .toString()
        : null;
  }

  /// True when the Claymores are listed as both teams. rugbyfl.com lists the
  /// club's own events (the Highland Games) this way; there is no opponent.
  bool get isClubEvent =>
      TeamResolver.isClaymores(home) && TeamResolver.isClaymores(away);

  /// What to call a club event: its competition name in title case
  /// ("Annual Highland Games"), or "Club event", as on the website.
  String get eventName => competition.isEmpty
      ? 'Club event'
      : competition.replaceAllMapped(
          RegExp(r'\b[a-z]'),
          (m) => m[0]!.toUpperCase(),
        );

  String get title => isClubEvent ? eventName : '$home vs $away';

  String get statusLabel => switch (status) {
    'played' when homeScore != null && awayScore != null =>
      '$homeScore–$awayScore',
    'played' => 'Played',
    'upcoming' => 'Scheduled',
    'cancelled' => 'Cancelled',
    'forfeit_us' => 'Claymores forfeited',
    'forfeit_them' => 'Opponent forfeited',
    _ => 'Status unavailable',
  };
}

class Practice {
  Practice(Map<String, dynamic>? json)
    : weekday = _field(json, 'weekday', 'Thursday'),
      time = formatTime(_field(json, 'time', '8–10pm')),
      venue = _field(json, 'venueName', 'Barnett Park'),
      address = _field(
        json,
        'venueAddress',
        '4801 W Colonial Dr, Orlando, FL 32808',
      ),
      note = _field(
        json,
        'seasonalNote',
        'Check with the club for seasonal changes.',
      );

  final String weekday, time, venue, address, note;

  static String _field(
    Map<String, dynamic>? json,
    String name,
    String fallback,
  ) {
    final value = json?[name] as String?;
    return value == null || value.trim().isEmpty ? fallback : value;
  }
}

class ClubData {
  factory ClubData(String payload, {required bool isSnapshot}) {
    final result =
        (jsonDecode(payload) as Map<String, dynamic>)['result']
            as Map<String, dynamic>;
    return ClubData.parts(
      fixtures: parseFixtures(result['matches']),
      practice: Practice(result['practice'] as Map<String, dynamic>?),
      events: result['events'] == null
          ? const []
          : parseCalendarEvents(result['events']),
      isSnapshot: isSnapshot,
    );
  }

  ClubData.parts({
    required this.fixtures,
    required this.practice,
    this.events = const [],
    required this.isSnapshot,
  });

  final List<Fixture> fixtures;
  final Practice practice;

  /// One-off club events and festivals from the CMS (socials, work days,
  /// the banquet, tournaments). Weekly practice is [practice], not here.
  final List<CalendarEvent> events;
  final bool isSnapshot;
}

enum CalendarEventKind { event, festival }

/// A Sanity "Club Event", festival, or one-off practice-calendar entry.
class CalendarEvent {
  CalendarEvent(Map<String, dynamic> json)
    : id = (json['id'] ?? json['_id']) as String,
      kind = json['eventType'] == 'festival'
          ? CalendarEventKind.festival
          : CalendarEventKind.event,
      title = (json['title'] as String).trim(),
      date = DateTime.parse(json['startDate'] as String),
      time = formatTime(_text(json['time'])),
      venue = _text(json['venue']),
      address = _text(json['address']),
      description = _text(json['description']),
      socialVenue = _text(json['socialVenue']),
      socialAddress = _text(json['socialAddress']),
      participants = [
        for (final name in (json['participants'] as List?) ?? const [])
          if (name is String && name.trim().isNotEmpty) name.trim(),
      ];

  final String id, title, time, venue, address, description;
  final String socialVenue, socialAddress;
  final CalendarEventKind kind;
  final DateTime date;
  final List<String> participants;

  bool get isFestival => kind == CalendarEventKind.festival;

  /// Where to send people: the venue name when there is one, else the address.
  String get place => venue.isNotEmpty ? venue : address;

  /// What maps should search for: the street address when known.
  String get directions => address.isNotEmpty ? address : venue;

  /// The season this falls in, by its closing year (Aug 2026 → 2027), like
  /// [Fixture.season].
  int get season => date.month >= 8 ? date.year + 1 : date.year;

  static String _text(Object? value) => value is String ? value.trim() : '';
}

/// Parses the CMS calendar list, keeping one-off entries. Recurring practice
/// definitions are skipped: weekly practice has its own card. One malformed
/// item is skipped instead of discarding the list.
List<CalendarEvent> parseCalendarEvents(Object? payload) {
  final events = <CalendarEvent>[];
  for (final item in payload as List) {
    try {
      final json = item as Map<String, dynamic>;
      if (json['active'] == false || json['recurring'] == true) continue;
      events.add(CalendarEvent(json));
    } catch (error) {
      debugPrint('Skipping an invalid calendar event: $error');
    }
  }
  return List.unmodifiable(events);
}

/// Parses each fixture on its own: one malformed item is skipped (and logged
/// in debug builds) instead of discarding the whole list. A payload that is
/// not a list at all still throws, so callers can fall back.
List<Fixture> parseFixtures(Object? payload) {
  final fixtures = <Fixture>[];
  for (final match in payload as List) {
    try {
      fixtures.add(Fixture(match as Map<String, dynamic>));
    } catch (error) {
      debugPrint('Skipping an invalid fixture: $error');
    }
  }
  return List.unmodifiable(fixtures);
}
