import 'package:claymores/data/club_repository.dart';
import 'package:claymores/data/club_time.dart';
import 'package:claymores/features/club/notifications.dart';
import 'package:claymores/features/fixtures/calendar.dart';
import 'package:claymores/main.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:material_ui/material_ui.dart';
import 'package:shared_preferences_platform_interface/in_memory_shared_preferences_async.dart';
import 'package:shared_preferences_platform_interface/shared_preferences_async_platform_interface.dart';

const _payload = '''
{"result":{"matches":[
  {"_id":"past-game","date":"2026-10-03","season":2027,"homeTeam":"Claymores",
   "awayTeam":"Lakeland","status":"played","homeScore":20,"awayScore":10},
  {"_id":"next-game","date":"2099-02-07","season":2099,"homeTeam":"Claymores",
   "awayTeam":"Daytona","status":"upcoming"},
  {"_id":"festival-dup","date":"2099-01-10","season":2099,"homeTeam":"Claymores",
   "awayTeam":"Claymores","status":"upcoming","competition":"Tampa festival"}
],"practice":null,
"events":[
  {"id":"weekly","eventType":"practice","active":true,"recurring":true,
   "title":"Weekly Practice","startDate":"2026-09-17"},
  {"id":"sweater","eventType":"event","active":true,"title":"Ugly Sweater Party",
   "startDate":"2099-01-20","time":"7pm","venue":"Harp and Celt",
   "address":"25 S Magnolia Ave, Orlando, FL 32801",
   "description":"Dinner and drinks."},
  {"id":"tampa","eventType":"festival","active":true,"title":"Tampa Rugby Festival",
   "startDate":"2099-01-10","time":"11:00 AM","venue":"Keith Waller Park",
   "participants":["Sarasota","Claymores"],"socialVenue":"MacDintons"},
  {"id":"banquet","eventType":"practice","active":true,"recurring":false,
   "title":"Banquet","startDate":"2026-11-01","address":"8005 International Dr"}
]}}
''';

class _Repo extends ClubRepository {
  @override
  Future<ClubData> load() async => ClubData(_payload, isSnapshot: false);
}

void main() {
  final data = ClubData(_payload, isSnapshot: false);
  final today = DateTime(2026, 11, 30);

  test('Calendar merges games and events, soonest first', () {
    final ids = calendarEntries(data, today: today).map((e) => e.id);
    // The festival is listed once: as the match, which carries availability.
    expect(ids, ['festival-dup', 'sweater', 'next-game']);
    final match = data.fixtures.firstWhere((f) => f.id == 'festival-dup');
    expect(festivalFor(match, data)?.id, 'tampa');
  });

  test('Home lists the next club events', () {
    expect(upcomingEvents(data, today: today).map((e) => e.id), ['sweater']);
  });

  test('Weekly practice stays off the calendar; one-off entries stay on', () {
    expect(data.events.map((e) => e.id), ['sweater', 'tampa', 'banquet']);
    expect(data.events.first.time, '7:00 PM');
  });

  test('Filters split games from events', () {
    expect(
      calendarEntries(
        data,
        today: today,
        filter: CalendarFilter.games,
      ).map((e) => e.id),
      ['next-game'],
    );
    expect(
      calendarEntries(
        data,
        today: today,
        filter: CalendarFilter.events,
      ).map((e) => e.id),
      ['festival-dup', 'sweater'],
    );
  });

  test('History is latest first and filters by season', () {
    final past = calendarEntries(data, today: today, history: true);
    expect(past.map((e) => e.id), ['banquet', 'past-game']);
    expect(past.map((e) => e.season), [2027, 2027]);
    expect(
      calendarEntries(data, today: today, history: true, season: 2026),
      isEmpty,
    );
  });

  test('A failing events endpoint still shows the games', () async {
    final client = MockClient(
      (request) async => switch (request.url.path) {
        '/v1/fixtures' => http.Response(
          '[{"id":"g","date":"2099-02-07","homeTeam":"Claymores",'
          '"awayTeam":"Daytona","status":"upcoming"}]',
          200,
        ),
        '/v1/practices/schedule' => http.Response('{}', 200),
        _ => http.Response('', 503),
      },
    );
    addTearDown(client.close);
    final loaded = await ClubRepository(
      apiBaseUrl: 'https://api.example.com',
      client: client,
    ).load();
    expect(loaded.fixtures.single.id, 'g');
    expect(loaded.events, isEmpty);
    expect(loaded.isSnapshot, isFalse);
  });

  testWidgets('The Calendar tab shows events and opens their details', (
    tester,
  ) async {
    SharedPreferencesAsyncPlatform.instance =
        InMemorySharedPreferencesAsync.empty();
    await tester.pumpWidget(ClaymoresApp(repository: _Repo()));
    await tester.pumpAndSettle();
    // A new event puts a dot on the Calendar tab until it's opened.
    expect(
      tester
          .widget<Badge>(find.byKey(const Key('calendar-new-dot')))
          .isLabelVisible,
      isTrue,
    );
    await tester.tap(find.text('Calendar'));
    await tester.pumpAndSettle();
    expect(find.text('CALENDAR'), findsOneWidget);
    expect(
      tester
          .widget<Badge>(find.byKey(const Key('calendar-new-dot')))
          .isLabelVisible,
      isFalse,
    );
    expect(find.text('UGLY SWEATER PARTY'), findsOneWidget);
    expect(find.text('7:00 PM · Harp and Celt'), findsOneWidget);

    await tester.tap(find.byKey(const Key('calendar-filter-games')));
    await tester.pumpAndSettle();
    expect(find.text('UGLY SWEATER PARTY'), findsNothing);

    await tester.tap(find.byKey(const Key('calendar-filter-events')));
    await tester.pumpAndSettle();
    await tester.tap(find.text('UGLY SWEATER PARTY'));
    await tester.pumpAndSettle();
    expect(find.text('EVENT DETAILS'), findsOneWidget);
    expect(find.text('Starts 7:00 PM'), findsOneWidget);
    expect(find.text('Dinner and drinks.'), findsOneWidget);
  });

  testWidgets('Next up swipes from the match to the next club events', (
    tester,
  ) async {
    SharedPreferencesAsyncPlatform.instance =
        InMemorySharedPreferencesAsync.empty();
    String day(int offset) => clubToday()
        .add(Duration(days: offset))
        .toIso8601String()
        .substring(0, 10);
    await tester.pumpWidget(
      ClaymoresApp(
        repository: _Payload('''
        {"result":{"matches":[
          {"_id":"m","date":"${day(5)}","homeTeam":"Claymores","awayTeam":"Daytona","status":"upcoming"}
        ],"practice":null,"events":[
          {"id":"pub","eventType":"event","title":"Pub Night","startDate":"${day(3)}"}
        ]}}
        '''),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('NEXT UP'), findsOneWidget);
    expect(find.text('VS DAYTONA').hitTestable(), findsOneWidget);
    expect(find.text('PUB NIGHT').hitTestable(), findsNothing);
    await tester.fling(
      find.byKey(const Key('next-up')),
      const Offset(-300, 0),
      1000,
    );
    await tester.pumpAndSettle();
    expect(find.text('PUB NIGHT').hitTestable(), findsOneWidget);
    expect(find.text('VS DAYTONA').hitTestable(), findsNothing);
    await tester.tap(find.byKey(const Key('next-up-dot-0')));
    await tester.pumpAndSettle();
    expect(find.text('VS DAYTONA').hitTestable(), findsOneWidget);
  });

  test('Event notifications open the event', () {
    expect(
      ClubNotifications.locationFor({'eventId': 'event-ugly', 'type': 'event'}),
      '/event/event-ugly',
    );
    expect(ClubNotifications.locationFor({'fixtureId': 'm1'}), '/match/m1');
  });
}

class _Payload extends ClubRepository {
  _Payload(this.payload);
  final String payload;
  @override
  Future<ClubData> load() async => ClubData(payload, isSnapshot: false);
}
