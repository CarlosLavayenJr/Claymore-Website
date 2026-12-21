import 'package:material_ui/material_ui.dart';

import '../../app/theme.dart';
import '../../data/admin_repository.dart';
import '../../data/api_client.dart';
import '../../shared/widgets.dart';
import '../fixtures/fixture_card.dart' show FixtureBadge;

/// Members missing a last name first (they need fixing), then everyone else,
/// each by name.
List<ClubMember> membersForAdmin(Iterable<ClubMember> members) =>
    [...members]..sort((a, b) {
      final ma = needsFullMemberName(a.name), mb = needsFullMemberName(b.name);
      if (ma != mb) return ma ? -1 : 1;
      return a.label.toLowerCase().compareTo(b.label.toLowerCase());
    });

/// How many members have no last name (empty, one word, or an email).
int missingLastNames(Iterable<ClubMember> members) =>
    members.where((m) => needsFullMemberName(m.name)).length;

/// A pending request to join: Approve (as a player) and Deny, and under
/// "More options" approve as an admin or deny with a reason.
class JoinRequestCard extends StatefulWidget {
  const JoinRequestCard({
    super.key,
    required this.request,
    required this.busy,
    required this.onApprove,
    required this.onDeny,
    this.onLink,
    this.canSetRoles = false,
  });

  final AdminJoinRequest request;

  /// Called with the invited person an admin says this request is.
  final void Function(JoinMatch match)? onLink;
  final bool busy;

  /// Called with `player`, `coach` or `admin`.
  final void Function(String role) onApprove;

  /// Only the super admin can approve someone as a coach or admin.
  final bool canSetRoles;

  /// Called with the reason typed under More options ('' for none).
  final void Function(String reason) onDeny;

  @override
  State<JoinRequestCard> createState() => _JoinRequestCardState();
}

class _JoinRequestCardState extends State<JoinRequestCard> {
  bool more = false;
  String role = 'player';
  final reason = TextEditingController();

  @override
  void dispose() {
    reason.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;
    final request = widget.request;
    final busy = widget.busy;
    final when = request.createdAt;
    final provider = switch (request.provider) {
      'google' => 'GOOGLE',
      'apple' => 'APPLE',
      _ => null,
    };
    return Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Text(request.label, style: textTheme.titleMedium),
              ),
              if (provider != null) ...[
                const SizedBox(width: 8),
                FixtureBadge(label: provider, accent: true),
              ],
            ],
          ),
          const SizedBox(height: 2),
          Text(
            [request.email, ?request.phone].join(' · '),
            style: textTheme.bodySmall,
          ),
          if (when != null)
            Text(
              'Requested '
              '${MaterialLocalizations.of(context).formatMediumDate(when.toLocal())}',
              style: textTheme.bodySmall,
            ),
          if (request.message != null) ...[
            const SizedBox(height: 10),
            Container(
              padding: const EdgeInsets.only(left: 10),
              decoration: const BoxDecoration(
                border: Border(left: BorderSide(color: Brand.pink, width: 2)),
              ),
              child: Text(request.message!, style: textTheme.bodyMedium),
            ),
          ],
          if (request.matches.isNotEmpty && widget.onLink != null) ...[
            const SizedBox(height: 12),
            for (final (i, match) in request.matches.indexed)
              _MatchSuggestion(
                key: Key('match-${request.id}-$i'),
                match: match,
                busy: busy,
                onLink: () => widget.onLink!(match),
                linkKey: Key('link-${request.id}-$i'),
              ),
          ],
          const SizedBox(height: 12),
          Wrap(
            spacing: 12,
            runSpacing: 8,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              FilledButton(
                key: Key('approve-${request.id}'),
                onPressed: busy ? null : () => widget.onApprove('player'),
                child: Text(
                  busy ? 'SAVING…' : 'APPROVE',
                  semanticsLabel: 'Approve ${request.label} as a player',
                ),
              ),
              TextButton(
                key: Key('deny-${request.id}'),
                style: destructiveButtonStyle,
                onPressed: busy ? null : () => widget.onDeny(''),
                child: Text(
                  'DENY',
                  semanticsLabel: 'Deny the request from ${request.label}',
                ),
              ),
            ],
          ),
          const SizedBox(height: 4),
          TextButton.icon(
            key: Key('more-options-${request.id}'),
            style: TextButton.styleFrom(
              foregroundColor: Brand.ink,
              padding: EdgeInsets.zero,
            ),
            onPressed: () => setState(() => more = !more),
            icon: Icon(more ? Icons.expand_less : Icons.expand_more),
            label: const Text('More options'),
          ),
          if (more)
            Container(
              width: double.infinity,
              margin: const EdgeInsets.only(top: 4),
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: Brand.muted,
                borderRadius: BorderRadius.circular(8),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  if (widget.canSetRoles) ...[
                    Text('Approve as', style: textTheme.labelMedium),
                    const SizedBox(height: 6),
                    Wrap(
                      spacing: 8,
                      children: [
                        for (final (value, label) in [
                          ('player', 'Player'),
                          ('coach', 'Coach'),
                          ('admin', 'Admin'),
                        ])
                          ChoiceChip(
                            key: Key('role-$value-${request.id}'),
                            label: Text(label),
                            selected: role == value,
                            onSelected: busy
                                ? null
                                : (_) => setState(() => role = value),
                          ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    OutlinedButton(
                      key: Key('approve-as-${request.id}'),
                      onPressed: busy ? null : () => widget.onApprove(role),
                      child: Text('APPROVE AS ${role.toUpperCase()}'),
                    ),
                    const SizedBox(height: 16),
                  ],
                  TextField(
                    key: Key('deny-reason-${request.id}'),
                    controller: reason,
                    enabled: !busy,
                    maxLength: 500,
                    maxLines: 3,
                    minLines: 1,
                    decoration: const InputDecoration(
                      labelText: 'Deny with a reason (optional)',
                    ),
                  ),
                  TextButton(
                    key: Key('deny-with-reason-${request.id}'),
                    style: destructiveButtonStyle,
                    onPressed: busy
                        ? null
                        : () => widget.onDeny(reason.text.trim()),
                    child: const Text('DENY WITH REASON'),
                  ),
                ],
              ),
            ),
        ],
      ),
    );
  }
}

/// "Looks like Zach Crosby (zach@gmail.com) — already invited": the name
/// matches an invite under another email. The button links them.
class _MatchSuggestion extends StatelessWidget {
  const _MatchSuggestion({
    super.key,
    required this.match,
    required this.busy,
    required this.onLink,
    required this.linkKey,
  });

  final JoinMatch match;
  final bool busy;
  final VoidCallback onLink;
  final Key linkKey;

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;
    return Container(
      width: double.infinity,
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Brand.blueTint,
        border: Border.all(color: Brand.blueBorder),
        borderRadius: BorderRadius.circular(8),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('LOOKS LIKE', style: textTheme.labelSmall),
          const SizedBox(height: 2),
          Text(match.label, style: textTheme.titleSmall),
          Text(
            '${match.email} · already invited',
            style: textTheme.bodySmall,
          ),
          const SizedBox(height: 8),
          OutlinedButton(
            key: linkKey,
            onPressed: busy ? null : onLink,
            child: Text(
              'YES, THAT’S THEM',
              semanticsLabel: 'Yes, this request is ${match.label}',
            ),
          ),
        ],
      ),
    );
  }
}

/// Confirms a denial, prefilled with [reason]. Returns the optional reason
/// ('' for none), or null when the admin backs out.
Future<String?> showDenyDialog(
  BuildContext context,
  AdminJoinRequest request, {
  String reason = '',
}) => showDialog<String>(
  context: context,
  builder: (_) => _DenyDialog(request: request, reason: reason),
);

class _DenyDialog extends StatefulWidget {
  const _DenyDialog({required this.request, required this.reason});
  final AdminJoinRequest request;
  final String reason;

  @override
  State<_DenyDialog> createState() => _DenyDialogState();
}

class _DenyDialogState extends State<_DenyDialog> {
  late final reason = TextEditingController(text: widget.reason);

  @override
  void dispose() {
    reason.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => AlertDialog(
    title: Text('Deny ${widget.request.label}?'),
    content: Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'They won’t be able to sign in. They can ask again later.',
          style: Theme.of(context).textTheme.bodyMedium,
        ),
        const SizedBox(height: 12),
        TextField(
          key: const Key('deny-reason'),
          controller: reason,
          maxLength: 500,
          maxLines: 3,
          minLines: 1,
          decoration: const InputDecoration(labelText: 'Reason (optional)'),
        ),
      ],
    ),
    actions: [
      TextButton(
        onPressed: () => Navigator.of(context).pop(),
        child: const Text('CANCEL'),
      ),
      TextButton(
        key: const Key('confirm-deny'),
        style: destructiveButtonStyle,
        onPressed: () => Navigator.of(context).pop(reason.text.trim()),
        child: const Text('DENY REQUEST'),
      ),
    ],
  );
}

/// Confirms approving [request] as an admin. True to go ahead.
Future<bool> confirmApproveAdmin(
  BuildContext context,
  AdminJoinRequest request, {
  String role = 'admin',
}) async =>
    await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(
          'Make ${request.label} ${role == 'coach' ? 'a coach' : 'an admin'}?',
        ),
        content: Text(
          role == 'coach'
              ? 'Coaches can approve members, record dues and pick lineups. '
                    'They aren’t asked whether they can play.'
              : 'Admins can approve members, record dues and see lineups.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(false),
            child: const Text('CANCEL'),
          ),
          TextButton(
            key: const Key('confirm-admin'),
            onPressed: () => Navigator.of(context).pop(true),
            child: Text('APPROVE AS ${role.toUpperCase()}'),
          ),
        ],
      ),
    ) ??
    false;

/// Everyone who has signed in, missing last names first. Tapping a member
/// edits their name (and, for the super admin, their role).
class AdminMembersList extends StatelessWidget {
  const AdminMembersList({
    super.key,
    required this.members,
    required this.onEdit,
  });

  final List<ClubMember> members;
  final void Function(ClubMember member) onEdit;

  @override
  Widget build(BuildContext context) {
    if (members.isEmpty) {
      return const StatusPanel(
        message: 'No members yet.',
        detail: 'People show up here after they first sign in.',
      );
    }
    final sorted = membersForAdmin(members);
    return Panel(
      padding: EdgeInsets.zero,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          for (final (i, member) in sorted.indexed) ...[
            if (i > 0) const Divider(height: 1),
            _MemberRow(
              key: ValueKey('member-${member.subject}'),
              member: member,
              onTap: () => onEdit(member),
            ),
          ],
        ],
      ),
    );
  }
}

class _MemberRow extends StatelessWidget {
  const _MemberRow({super.key, required this.member, required this.onTap});
  final ClubMember member;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;
    final missing = needsFullMemberName(member.name);
    return Semantics(
      button: true,
      onTapHint: 'edit name',
      child: InkWell(
        onTap: onTap,
        child: ConstrainedBox(
          constraints: const BoxConstraints(minHeight: 48),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(member.label, style: textTheme.bodyLarge),
                    ],
                  ),
                ),
                if (member.roleBadge case final label?) ...[
                  const SizedBox(width: 8),
                  FixtureBadge(label: label, accent: member.isStaff),
                ],
                if (missing) ...[
                  const SizedBox(width: 8),
                  const FixtureBadge(label: 'NO LAST NAME', accent: true),
                ],
                const ExcludeSemantics(
                  child: Icon(Icons.chevron_right, color: Brand.secondary),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// What the edit-name sheet ended with.
enum MemberNameResult { saved, roleSaved, removed, gone }

/// The roles someone may give [member]: every role for the super admin,
/// player or alumni for an admin or coach on a non-staff member, and none on
/// yourself or the super admin.
List<String> assignableRoles(
  ClubMember member, {
  required bool superAdmin,
  required bool self,
}) {
  if (self || member.role == 'superadmin' || member.email.isEmpty) return [];
  if (superAdmin) return const ['player', 'alumni', 'coach', 'admin'];
  return member.isStaff ? [] : const ['player', 'alumni'];
}

/// Whether an admin may remove [member] from the club: never yourself or the
/// super admin; admins and coaches only by the super admin.
bool canRemoveMember(
  ClubMember member, {
  required bool superAdmin,
  required bool self,
}) =>
    !self &&
    member.role != 'superadmin' &&
    (superAdmin || !member.isStaff);

/// Edits [member]'s name with `PUT /v1/admin/members/{subject}/name`.
/// Returns [MemberNameResult.saved], [MemberNameResult.gone] (404), or null
/// when the admin closes it.
///
/// With [roles] (see [assignableRoles]), it also changes their role with
/// `PUT /v1/admin/invitations/{email}`. With [canRemove], it offers to remove
/// them from the club with `DELETE /v1/admin/members/{subject}`
/// ([MemberNameResult.removed]).
Future<MemberNameResult?> showEditMemberName(
  BuildContext context, {
  required AdminRepository admin,
  required ClubMember member,
  List<String> roles = const [],
  bool canRemove = false,
}) => showModalBottomSheet<MemberNameResult>(
  context: context,
  isScrollControlled: true,
  showDragHandle: true,
  backgroundColor: Brand.background,
  builder: (_) => _EditMemberNameSheet(
    admin: admin,
    member: member,
    roles: member.role == 'superadmin' || member.email.isEmpty
        ? const []
        : roles,
    canRemove: canRemove && member.role != 'superadmin',
  ),
);

const _roleLabels = {
  'player': 'Player',
  'alumni': 'Alumni',
  'coach': 'Coach',
  'admin': 'Admin',
};

class _EditMemberNameSheet extends StatefulWidget {
  const _EditMemberNameSheet({
    required this.admin,
    required this.member,
    required this.roles,
    required this.canRemove,
  });
  final AdminRepository admin;
  final ClubMember member;
  final List<String> roles;
  final bool canRemove;

  bool get canSetRole => roles.isNotEmpty;

  @override
  State<_EditMemberNameSheet> createState() => _EditMemberNameSheetState();
}

class _EditMemberNameSheetState extends State<_EditMemberNameSheet> {
  late final TextEditingController first, last;
  String? firstError, lastError, error;
  bool busy = false;
  late String role = widget.member.role ?? 'player';

  @override
  void initState() {
    super.initState();
    final parts = splitMemberName(widget.member.name);
    first = TextEditingController(text: parts.first);
    last = TextEditingController(text: parts.last);
  }

  @override
  void dispose() {
    first.dispose();
    last.dispose();
    super.dispose();
  }

  Future<void> remove() async {
    if (busy) return;
    final member = widget.member;
    final navigator = Navigator.of(context);
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: Text('Remove ${member.label}?'),
        content: const Text(
          'They lose access within 30 seconds, and their availability and '
          'lineup spots for upcoming matches are cleared. Their dues history '
          'stays. Invite them again to bring them back.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(false),
            child: const Text('CANCEL'),
          ),
          TextButton(
            key: const Key('confirm-remove-member'),
            onPressed: () => Navigator.of(dialogContext).pop(true),
            style: TextButton.styleFrom(foregroundColor: Brand.danger),
            child: const Text('REMOVE'),
          ),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;
    setState(() => busy = true);
    String? problem;
    try {
      await widget.admin.removeMember(member.subject);
      navigator.pop(MemberNameResult.removed);
      return;
    } on ApiException catch (e) {
      if (e.statusCode == 404) {
        navigator.pop(MemberNameResult.gone);
        return;
      }
      problem = switch (e.statusCode) {
        403 => 'Only the super admin can remove admins and coaches.',
        409 => e.error ?? 'This member can’t be removed.',
        401 => 'Your session ended. Sign in again.',
        _ => 'The club server had a problem. Try again in a minute.',
      };
    } on Exception {
      problem = 'Couldn’t reach the club server. Try again.';
    }
    if (!mounted) return;
    setState(() {
      busy = false;
      error = problem;
    });
  }

  Future<void> save() async {
    if (busy) return;
    final missingFirst = first.text.trim().isEmpty;
    final missingLast = last.text.trim().isEmpty;
    final joined = joinMemberName(first.text, last.text);
    setState(() {
      firstError = missingFirst ? 'Enter a first name.' : null;
      lastError = missingLast ? 'Enter a last name.' : null;
      error = missingFirst || missingLast ? null : joined.error;
    });
    final name = joined.name;
    if (name == null) return;
    final navigator = Navigator.of(context);
    final nameChanged = name != widget.member.name;
    final roleChanged =
        widget.canSetRole && role != (widget.member.role ?? 'player');
    if (!nameChanged && !roleChanged) {
      navigator.pop();
      return;
    }
    setState(() => busy = true);
    String? problem;
    try {
      // One Save for both, as on the website: only what changed is sent.
      if (nameChanged) {
        await widget.admin.setMemberName(widget.member.subject, name);
      }
      if (roleChanged) {
        await widget.admin.setMemberRole(widget.member.email, role);
      }
      navigator.pop(
        roleChanged ? MemberNameResult.roleSaved : MemberNameResult.saved,
      );
      return;
    } on ApiException catch (e) {
      if (e.statusCode == 404) {
        navigator.pop(MemberNameResult.gone);
        return;
      }
      problem = switch (e.statusCode) {
        400 => e.error ?? 'Enter both a first and a last name.',
        403 => 'Only the super admin can make or change admins and coaches.',
        409 => e.error ?? 'That role can’t be changed.',
        401 => 'Your session ended. Sign in again.',
        _ => 'The club server had a problem. Try again in a minute.',
      };
    } on Exception {
      problem = 'Couldn’t reach the club server. Try again.';
    }
    if (!mounted) return;
    setState(() {
      busy = false;
      error = problem;
    });
  }

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;
    final member = widget.member;
    return Padding(
      padding: EdgeInsets.fromLTRB(
        20,
        0,
        20,
        20 + MediaQuery.viewInsetsOf(context).bottom,
      ),
      child: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            BrandHeader(
              eyebrow: 'Club admin',
              title: widget.canSetRole || widget.canRemove
                  ? 'Edit member'
                  : 'Edit name',
              titleSize: 22,
              body: member.email.isEmpty
                  ? 'As the club shows it on lineups and dues.'
                  : '${member.email}. As the club shows it on lineups and '
                        'dues.',
            ),
            const SizedBox(height: 16),
            TextField(
              key: const Key('member-first-name'),
              controller: first,
              enabled: !busy,
              textCapitalization: TextCapitalization.words,
              textInputAction: TextInputAction.next,
              maxLength: maxMemberNameLength,
              buildCounter: _noCounter,
              decoration: InputDecoration(
                labelText: 'First name',
                errorText: firstError,
              ),
            ),
            const SizedBox(height: 12),
            TextField(
              key: const Key('member-last-name'),
              controller: last,
              enabled: !busy,
              textCapitalization: TextCapitalization.words,
              textInputAction: TextInputAction.done,
              maxLength: maxMemberNameLength,
              buildCounter: _noCounter,
              decoration: InputDecoration(
                labelText: 'Last name',
                errorText: lastError,
              ),
              onSubmitted: (_) => save(),
            ),
            if (error != null) ...[
              const SizedBox(height: 10),
              Text(
                error!,
                key: const Key('member-name-error'),
                style: textTheme.bodySmall?.copyWith(color: Brand.danger),
              ),
            ],
            if (widget.canSetRole) ...[
              const SizedBox(height: 16),
              Text('Role', style: textTheme.labelMedium),
              const SizedBox(height: 6),
              Wrap(
                spacing: 8,
                children: [
                  for (final value in widget.roles)
                    ChoiceChip(
                      key: Key('member-role-$value'),
                      label: Text(_roleLabels[value] ?? value),
                      selected: role == value,
                      onSelected: busy
                          ? null
                          : (_) => setState(() => role = value),
                    ),
                ],
              ),
              const SizedBox(height: 6),
              Text(switch (role) {
                'coach' =>
                  'Coaches run the club and pick lineups. They aren’t asked '
                      'whether they can play.',
                'admin' =>
                  'Admins run the club (dues, members, matches) but don’t '
                      'pick lineups.',
                'alumni' =>
                  'Alumni can answer availability, but get no automatic dues '
                      'and aren’t chased for a reply.',
                _ => 'Players answer availability and get club dues.',
              }, style: textTheme.bodySmall),
            ],
            const SizedBox(height: 16),
            Row(
              children: [
                FilledButton(
                  key: const Key('save-member-name'),
                  onPressed: busy ? null : save,
                  child: Text(busy ? 'SAVING…' : 'SAVE'),
                ),
                const SizedBox(width: 12),
                TextButton(
                  onPressed: busy ? null : () => Navigator.of(context).pop(),
                  child: const Text('CANCEL'),
                ),
              ],
            ),
            if (widget.canRemove) ...[
              const SizedBox(height: 20),
              const Divider(height: 1),
              const SizedBox(height: 12),
              Align(
                alignment: Alignment.centerLeft,
                child: TextButton.icon(
                  key: const Key('remove-member'),
                  onPressed: busy ? null : remove,
                  style: TextButton.styleFrom(foregroundColor: Brand.danger),
                  icon: const Icon(Icons.person_remove_outlined),
                  label: const Text('REMOVE FROM CLUB'),
                ),
              ),
              Text(
                'Ends their access. Their dues history stays.',
                style: textTheme.bodySmall,
              ),
            ],
          ],
        ),
      ),
    );
  }

  static Widget? _noCounter(
    BuildContext context, {
    required int currentLength,
    required bool isFocused,
    required int? maxLength,
  }) => null;
}
