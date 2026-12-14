import 'package:flutter/foundation.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../app/config.dart';
import '../../app/deep_links.dart';
import '../../app/services.dart';
import '../../app/theme.dart';
import '../../data/member_repository.dart';
import '../../shared/widgets.dart';
import '../admin/admin_page.dart';
import '../auth/auth_service.dart';
import '../auth/sign_in_card.dart';
import '../profile/full_name_form.dart';
import 'alert_settings.dart';
import 'notifications.dart';
import 'club_admin_card.dart';
import 'my_dues.dart';
import 'upcoming_matches.dart';

/// The Club tab. Signed in: who you are (gear → account settings), the next
/// matches (answer "can you play?" right there), your dues, and for admins
/// a club admin card. Otherwise the sign-in card.
/// Stripe returns here via `claymores://dues?checkout=returned|cancelled`.
class ClubPage extends StatelessWidget {
  const ClubPage({super.key, this.checkout});

  final CheckoutReturn? checkout;

  @override
  Widget build(BuildContext context) {
    final services = AppScope.of(context);
    final auth = services.auth;
    return ListenableBuilder(
      listenable: auth,
      builder: (context, _) {
        final banner = checkout == null
            ? null
            : CheckoutBanner(
                checkout: checkout!,
                onDismiss: () => context.go(clubPath),
              );
        final notifications = [
          if (AppConfig.notificationsEnabled) ...[
            const SizedBox(height: 20),
            const SectionHeading('NOTIFICATIONS'),
            Panel(child: AlertSettings(notifications: services.notifications)),
          ],
        ];
        final user = auth.user;
        if (auth.status == AuthStatus.signedIn && user != null) {
          return _SignedInClub(
            user: user,
            members: services.members,
            checkout: checkout,
            banner: banner,
          );
        }
        return PageList(
          storageKey: 'club',
          children: [
            ?banner,
            if (auth.enabled) ...[
              const SectionHeading('ACCOUNT'),
              const Panel(child: SignInCard()),
            ] else if (AppConfig.signInEnabled && kDebugMode) ...[
              const SizedBox(height: 20),
              const StatusPanel(
                message: 'Sign-in isn’t configured for this build.',
                detail:
                    'Set CLAYMORES_API_BASE_URL and GOOGLE_SERVER_CLIENT_ID '
                    '(see README). Release builds hide this section.',
              ),
            ],
            if (services.members != null)
              Panel(
                child: ListTile(
                  title: const Text('Club posts'),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => context.push('/club-posts'),
                ),
              ),
            ...notifications,
          ],
        );
      },
    );
  }
}

class _SignedInClub extends StatefulWidget {
  const _SignedInClub({
    required this.user,
    required this.members,
    required this.checkout,
    required this.banner,
  });

  final AuthUser user;
  final MemberRepository? members;
  final CheckoutReturn? checkout;
  final Widget? banner;

  @override
  State<_SignedInClub> createState() => _SignedInClubState();
}

class _SignedInClubState extends State<_SignedInClub> {
  Future<List<DuesAssessment>>? dues;
  final adminCard = GlobalKey<ClubAdminCardState>();
  late final AppLifecycleListener lifecycle;
  bool duesEnabled = false;
  int alertSettingsVersion = 0;

  @override
  void initState() {
    super.initState();
    // Returning from Stripe in the browser without the deep link still
    // refreshes the balance.
    lifecycle = AppLifecycleListener(onResume: () => setState(load));
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final enabled = AppScope.of(context).duesEnabled;
    if (dues == null || enabled != duesEnabled) {
      duesEnabled = enabled;
      load();
    }
  }

  @override
  void didUpdateWidget(_SignedInClub oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.checkout != widget.checkout ||
        oldWidget.members != widget.members ||
        oldWidget.user.subject != widget.user.subject) {
      load();
    }
  }

  @override
  void dispose() {
    lifecycle.dispose();
    super.dispose();
  }

  void load() {
    final members = widget.members;
    dues = duesEnabled && members != null ? members.myDues() : null;
  }

  Future<void> refresh() async {
    setState(load);
    await Future.wait<void>([
      if (dues != null) dues!.then<void>((_) {}, onError: (Object _) {}),
      ?adminCard.currentState?.refresh(),
    ]);
  }

  @override
  Widget build(BuildContext context) {
    final services = AppScope.of(context);
    final user = widget.user;
    return RefreshIndicator(
      onRefresh: refresh,
      child: PageList(
        storageKey: 'club',
        children: [
          if (user.needsFullName && widget.members != null) ...[
            FullNameCard(user: user, members: widget.members!),
            const SizedBox(height: 16),
          ],
          ?widget.banner,
          Panel(
            padding: const EdgeInsets.fromLTRB(20, 16, 8, 16),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  child: Padding(
                    padding: const EdgeInsets.only(top: 4),
                    child: BrandHeader(
                      eyebrow: user.role == null
                          ? 'Claymores RFC'
                          : 'Claymores RFC · ${user.roleLabel}',
                      title: user.displayName,
                      titleSize: 22,
                    ),
                  ),
                ),
                if (widget.members != null)
                  IconButton(
                    tooltip: 'Club posts',
                    icon: const Icon(Icons.campaign_outlined),
                    onPressed: () => context.push('/club-posts'),
                  ),
                IconButton(
                  key: const Key('account-settings'),
                  tooltip: 'Account settings',
                  icon: const Icon(Icons.settings_outlined),
                  onPressed: () => context.push(accountPath),
                ),
              ],
            ),
          ),
          if (AppConfig.notificationsEnabled &&
              services.notifications.supported)
            _NotificationNudge(
              key: ValueKey(user.subject),
              services: services,
              subject: user.subject,
              onChanged: () {
                if (mounted) setState(() => alertSettingsVersion++);
              },
            ),
          if (services.showAvailability.value && widget.members != null) ...[
            const SizedBox(height: 24),
            UpcomingMatchesSection(members: widget.members!, plays: user.plays),
          ],
          if (duesEnabled && widget.members != null) ...[
            const SizedBox(height: 24),
            const SectionHeading('YOUR DUES'),
            _YourDues(
              dues: dues,
              onRetry: () => setState(load),
              onOpen: (item) async {
                await context.push(duesLocation(item.id));
                if (mounted) setState(load);
              },
            ),
          ],
          if (isClubAdmin(user)) ...[
            const SizedBox(height: 24),
            ClubAdminCard(key: adminCard, admin: services.admin),
          ],
          if (AppConfig.notificationsEnabled) ...[
            const SizedBox(height: 20),
            const SectionHeading('NOTIFICATIONS'),
            Panel(
              child: AlertSettings(
                key: ValueKey((user.subject, alertSettingsVersion)),
                notifications: services.notifications,
                showDues: services.duesEnabled && widget.members != null,
              ),
            ),
          ],
        ],
      ),
    );
  }
}

class _NotificationNudge extends StatefulWidget {
  const _NotificationNudge({
    super.key,
    required this.services,
    required this.subject,
    required this.onChanged,
  });

  final AppServices services;
  final String subject;
  final VoidCallback onChanged;

  @override
  State<_NotificationNudge> createState() => _NotificationNudgeState();
}

class _NotificationNudgeState extends State<_NotificationNudge> {
  String get dismissedKey => 'alerts.prompt.dismissed.${widget.subject}';
  late final Future<bool> shouldShow = _shouldShow();
  bool dismissed = false;

  Future<bool> _shouldShow() async {
    if (await widget.services.prefs.getBool(dismissedKey) ?? false) {
      return false;
    }
    for (final alert in ClubAlert.values) {
      if (await widget.services.notifications.alertEnabled(alert)) return false;
    }
    return true;
  }

  Future<void> _dismiss() async {
    setState(() => dismissed = true);
    await widget.services.prefs.setBool(dismissedKey, true);
  }

  Future<void> _openSettings() async {
    await _dismiss();
    if (!mounted) return;
    final services = widget.services;
    await showDialog<void>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Club notifications'),
        scrollable: true,
        content: AlertSettings(
          notifications: services.notifications,
          showDues: services.duesEnabled && services.members != null,
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Done'),
          ),
        ],
      ),
    );
    widget.onChanged();
  }

  @override
  Widget build(BuildContext context) => FutureBuilder<bool>(
    future: shouldShow,
    builder: (context, snapshot) {
      if (dismissed || snapshot.data != true) return const SizedBox.shrink();
      return Padding(
        padding: const EdgeInsets.only(top: 16),
        child: Panel(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Turn on club notifications',
                style: Theme.of(context).textTheme.titleMedium,
              ),
              const Text('Get game reminders and club updates on this device.'),
              Wrap(
                spacing: 8,
                children: [
                  FilledButton(
                    onPressed: _openSettings,
                    child: const Text('Choose alerts'),
                  ),
                  TextButton(onPressed: _dismiss, child: const Text('Not now')),
                ],
              ),
            ],
          ),
        ),
      );
    },
  );
}

class _YourDues extends StatelessWidget {
  const _YourDues({
    required this.dues,
    required this.onRetry,
    required this.onOpen,
  });

  final Future<List<DuesAssessment>>? dues;
  final VoidCallback onRetry;
  final void Function(DuesAssessment item) onOpen;

  @override
  Widget build(BuildContext context) => FutureBuilder<List<DuesAssessment>>(
    future: dues,
    builder: (context, snapshot) {
      if (snapshot.connectionState != ConnectionState.done) {
        return const Padding(
          padding: EdgeInsets.all(24),
          child: Center(child: CircularProgressIndicator()),
        );
      }
      if (snapshot.hasError) {
        return DuesLoadError(error: snapshot.error, onRetry: onRetry);
      }
      final items = snapshot.data ?? const <DuesAssessment>[];
      if (items.isEmpty) {
        return const StatusPanel(
          message: 'No dues assigned to you.',
          detail: 'Questions? Ask a club admin.',
        );
      }
      return Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Semantics(
            header: true,
            child: Text(
              duesBalanceLine(items).toUpperCase(),
              key: const Key('dues-balance'),
              style: displayStyle(28),
            ),
          ),
          const SizedBox(height: 12),
          for (final item in items)
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: DuesTile(dues: item, onTap: () => onOpen(item)),
            ),
        ],
      );
    },
  );
}
