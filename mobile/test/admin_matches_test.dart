import 'package:claymores/data/club_repository.dart';
import 'package:claymores/features/admin/admin_matches.dart';
import 'package:flutter_test/flutter_test.dart';

Fixture fixture(String id, String date, {String status = 'upcoming'}) =>
    Fixture({
      '_id': id,
      'date': date,
      'season': 2027,
      'homeTeam': 'Claymores',
      'awayTeam': 'Opponent $id',
      'status': status,
    });

void main() {
  final today = DateTime(2026, 12, 9);
  // Eight upcoming matches (a full league season plus club events), given
  // out of order, with one played match before today.
  final fixtures = [
    fixture('m8', '2027-03-13'),
    fixture('m1', '2026-12-12'),
    fixture('m3', '2027-01-23'),
    fixture('m2', '2027-01-16'),
    fixture('m5', '2027-02-13'),
    fixture('m4', '2027-01-30'),
    fixture('m7', '2027-03-06'),
    fixture('m6', '2027-02-20'),
    fixture('old', '2026-11-21', status: 'played'),
  ];

  test('lists every upcoming match, soonest first, with no limit', () {
    final matches = upcomingClaymoresMatches(fixtures, today);
    expect(matches.map((m) => m.id), [
      'm1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', //
    ]);
  });

  test('still honours an explicit limit for previews', () {
    final matches = upcomingClaymoresMatches(fixtures, today, limit: 4);
    expect(matches.map((m) => m.id), ['m1', 'm2', 'm3', 'm4']);
  });
}
