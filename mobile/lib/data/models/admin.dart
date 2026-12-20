// Admin shapes from the Claymores API (`/v1/admin/...`, camelCase JSON).

import 'dart:math';

String? _opt(Object? value) =>
    value is String && value.trim().isNotEmpty ? value.trim() : null;

/// A member who has signed in at least once (`GET /v1/admin/members`).
class ClubMember {
  const ClubMember({
    required this.subject,
    required this.email,
    this.name,
    this.role,
  });

  ClubMember.fromJson(Map<String, dynamic> json)
    : subject = json['subject'] as String,
      email = json['email'] as String? ?? '',
      name = _opt(json['name']),
      role = _opt(json['role']);

  final String subject, email;
  final String? name;

  /// `superadmin`, `coach`, `admin`, `player` or `alumni` (older APIs leave
  /// it out).
  final String? role;

  /// The role badge: SUPER ADMIN, COACH, ADMIN, PLAYER or ALUMNI (null when
  /// an older API leaves the role out).
  String? get roleBadge => switch (role) {
    'superadmin' => 'SUPER ADMIN',
    'coach' => 'COACH',
    'admin' => 'ADMIN',
    'player' => 'PLAYER',
    'alumni' => 'ALUMNI',
    _ => null,
  };

  bool get isStaff =>
      role == 'superadmin' || role == 'coach' || role == 'admin';

  /// "Name", or the email when the member has no name.
  String get label => name ?? (email.isEmpty ? 'Club member' : email);
}

/// A request to join (`GET /v1/admin/join-requests`). The API sends
/// `{id, provider, email, name, phone, message, status, createdAt,
/// updatedAt}`; optional fields are read defensively, as the website does.
class AdminJoinRequest {
  AdminJoinRequest.fromJson(Map<String, dynamic> json)
    : id = json['id'] as String,
      provider = _opt(json['provider']),
      email = json['email'] as String? ?? '',
      name = _opt(json['name']),
      phone = _opt(json['phone']),
      message = _opt(json['message']),
      status = _opt(json['status']) ?? 'pending',
      createdAt = DateTime.tryParse(
        (json['createdAt'] ?? json['requestedAt']) as String? ?? '',
      ),
      matches = [
        for (final match in (json['matches'] as List?) ?? const [])
          if (match is Map<String, dynamic> && match['email'] is String)
            JoinMatch.fromJson(match),
      ];

  final String id, email, status;

  /// Invited people this may be (same first and last name). An admin
  /// confirms one with [AdminRepository.linkJoinRequest].
  final List<JoinMatch> matches;

  /// `google` or `apple`.
  final String? provider;
  final String? name, phone, message;
  final DateTime? createdAt;

  String get label => name ?? email;
}

/// An invited person a join request may be: `{email, name, role}`.
class JoinMatch {
  JoinMatch.fromJson(Map<String, dynamic> json)
    : email = json['email'] as String,
      name = _opt(json['name']),
      role = _opt(json['role']) ?? 'player';

  final String email, role;
  final String? name;

  String get label => name ?? email;
}

/// How an admin can record a payment by hand (everything except Stripe).
/// [volunteer] and [waived] are credits, not money, and need a note.
enum ManualPaymentMethod {
  cash('Cash'),
  venmo('Venmo'),
  zelle('Zelle'),
  check('Check'),
  other('Other'),
  volunteer(
    'Volunteered',
    credit: true,
    noteHint: 'What did they do? e.g. Reffed U12 game',
  ),
  waived('Waived', credit: true, noteHint: 'Why? e.g. Scholarship, injury');

  const ManualPaymentMethod(this.label, {this.credit = false, this.noteHint});
  final String label;

  /// Time or work for the club, or forgiven: not money. The API requires a
  /// note for these.
  final bool credit;

  /// Placeholder for the note when it's required.
  final String? noteHint;

  bool get requiresNote => credit;

  static Iterable<ManualPaymentMethod> get money =>
      values.where((m) => !m.credit);
  static Iterable<ManualPaymentMethod> get credits =>
      values.where((m) => m.credit);
}

/// What the admin typed into the "Record payment" sheet.
class PaymentDraft {
  const PaymentDraft({
    required this.amountCents,
    required this.method,
    this.note,
  });

  final int amountCents;
  final ManualPaymentMethod method;
  final String? note;

  @override
  bool operator ==(Object other) =>
      other is PaymentDraft &&
      other.amountCents == amountCents &&
      other.method == method &&
      other.note == note;

  @override
  int get hashCode => Object.hash(amountCents, method, note);
}

/// Body of `POST /v1/admin/dues/{id}/payments`. [id] is the idempotency key:
/// the same id and body after a network error records the payment once.
class NewDuesPayment {
  const NewDuesPayment({required this.id, required this.draft});

  final String id;
  final PaymentDraft draft;

  Map<String, Object> toJson() => {
    'id': id,
    'amountCents': draft.amountCents,
    'method': draft.method.name,
    if (draft.note != null) 'note': draft.note!,
  };
}

/// Hands out payment ids: a fresh one per new payment, the same one when the
/// admin retries an identical payment after the request may have reached the
/// server (a network error or 5xx).
class PaymentIdempotency {
  PaymentIdempotency({String Function()? newId}) : _newId = newId ?? uuidV4;

  final String Function() _newId;
  String? _id;
  PaymentDraft? _draft;

  NewDuesPayment payment(PaymentDraft draft) {
    if (_id == null || _draft != draft) {
      _id = _newId();
      _draft = draft;
    }
    return NewDuesPayment(id: _id!, draft: draft);
  }

  /// The server answered for sure (success or a 4xx): the next payment is a
  /// new one.
  void settled() {
    _id = null;
    _draft = null;
  }
}

/// A random (version 4) UUID, e.g. `1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed`.
String uuidV4([Random? random]) {
  final r = random ?? Random.secure();
  final bytes = List<int>.generate(16, (_) => r.nextInt(256));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  final hex = bytes.map((b) => b.toRadixString(16).padLeft(2, '0')).join();
  return '${hex.substring(0, 8)}-${hex.substring(8, 12)}-'
      '${hex.substring(12, 16)}-${hex.substring(16, 20)}-${hex.substring(20)}';
}

DateTime? _date(Object? value) =>
    value is String ? DateTime.tryParse(value)?.toLocal() : null;

/// A shareable invite link (`GET /v1/admin/invite-links`). Anyone who signs
/// in with Google through it joins as a player.
class InviteLink {
  const InviteLink({
    required this.id,
    required this.token,
    required this.expiresAt,
    this.uses = 0,
    this.active = true,
  });

  InviteLink.fromJson(Map<String, dynamic> json)
    : id = json['id'] as String,
      token = json['token'] as String? ?? '',
      expiresAt = _date(json['expiresAt']) ?? DateTime.now(),
      uses = json['uses'] is num ? (json['uses'] as num).toInt() : 0,
      active = json['active'] == true;

  final String id, token;
  final DateTime expiresAt;
  final int uses;
  final bool active;

  /// The page people open: `https://www.claymoresrfc.com/invite/{token}`.
  Uri get url => Uri.parse('https://www.claymoresrfc.com/invite/$token');
}

/// An invited Google email and its role (`GET /v1/admin/invitations`).
class ClubInvitation {
  const ClubInvitation({
    required this.email,
    required this.role,
    this.invitedAt,
  });

  ClubInvitation.fromJson(Map<String, dynamic> json)
    : email = json['email'] as String? ?? '',
      role = json['role'] as String? ?? 'player',
      invitedAt = _date(json['invitedAt']);

  final String email, role;
  final DateTime? invitedAt;

  bool get isStaff =>
      role == 'admin' || role == 'coach' || role == 'superadmin';

  String get roleBadge => switch (role) {
    'superadmin' => 'SUPER ADMIN',
    'coach' => 'COACH',
    'admin' => 'ADMIN',
    'alumni' => 'ALUMNI',
    _ => 'PLAYER',
  };
}

String? _isoDate(DateTime? date) => date == null
    ? null
    : '${date.year.toString().padLeft(4, '0')}-'
          '${date.month.toString().padLeft(2, '0')}-'
          '${date.day.toString().padLeft(2, '0')}';

/// Dues every player gets when they sign in or open their dues
/// (`GET/PUT /v1/admin/dues/automatic`). Admins and coaches aren't included.
class AutomaticDues {
  const AutomaticDues({
    required this.enabled,
    required this.description,
    required this.amountCents,
    this.dueDate,
  });

  AutomaticDues.fromJson(Map<String, dynamic> json)
    : enabled = json['enabled'] == true,
      description = json['description'] as String? ?? 'Season dues',
      amountCents = json['amountCents'] is num
          ? (json['amountCents'] as num).toInt()
          : 0,
      dueDate = json['dueDate'] is String
          ? DateTime.tryParse(json['dueDate'] as String)
          : null;

  final bool enabled;
  final String description;
  final int amountCents;
  final DateTime? dueDate;

  Map<String, Object?> toJson() => {
    'enabled': enabled,
    'description': description,
    'amountCents': amountCents,
    'dueDate': _isoDate(dueDate),
  };
}

/// What `POST /v1/admin/dues/all-members` did.
class AssignAllResult {
  const AssignAllResult({this.created = 0, this.skipped = 0});

  AssignAllResult.fromJson(Map<String, dynamic>? json)
    : created = json?['created'] is num ? (json!['created'] as num).toInt() : 0,
      skipped = json?['skipped'] is num ? (json!['skipped'] as num).toInt() : 0;

  final int created, skipped;
}

/// Dues to assign: to one player ([playerSubject]) or, when it's null, to
/// every player who has signed in. [id] is the idempotency key: keep it for
/// retries of the same form.
class NewDues {
  const NewDues({
    required this.id,
    required this.description,
    required this.amountCents,
    this.playerSubject,
    this.dueDate,
    this.skipExisting = true,
  });

  final String id, description;
  final int amountCents;
  final String? playerSubject;
  final DateTime? dueDate;
  final bool skipExisting;

  Map<String, Object?> toJson() => playerSubject == null
      ? {
          'batchId': id,
          'description': description,
          'amountCents': amountCents,
          'dueDate': ?_isoDate(dueDate),
          'skipExisting': skipExisting,
        }
      : {
          'id': id,
          'playerSubject': playerSubject,
          'description': description,
          'amountCents': amountCents,
          'dueDate': ?_isoDate(dueDate),
        };
}
