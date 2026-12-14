import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../../app/config.dart';
import '../../data/member_repository.dart';
import '../../firebase_options.dart';
import '../auth/auth_service.dart';
import 'push_messaging.dart';

enum ClubAlert {
  matches('Match updates', 'claymores_matches'),
  // The topic keeps its old name so existing subscribers stay subscribed.
  practice('Club events & practice', 'claymores_practice'),
  dues('Dues reminders', null);

  const ClubAlert(this.label, this.topic);
  final String label;
  final String? topic;

  /// Where the switch is remembered.
  String get prefKey => 'alerts.$name';
}

/// Push notifications use club-wide topics and register opted-in members'
/// devices for personal match, lineup and dues reminders.
///
/// Inert unless [supported]: without `ENABLE_PUSH` and the Firebase defines
/// nothing here touches Firebase.
class ClubNotifications {
  ClubNotifications({
    this.messaging = const FirebasePushMessaging(),
    this._enabled,
    this._platform,
  });

  final PushMessaging messaging;
  final bool? _enabled;
  final TargetPlatform? _platform;

  TargetPlatform get platform => _platform ?? defaultTargetPlatform;

  bool get supported =>
      _enabled ??
      (!kIsWeb &&
          (platform == TargetPlatform.iOS ||
              platform == TargetPlatform.android) &&
          AppConfig.pushEnabled &&
          DefaultFirebaseOptions.configured);

  String get _platformName =>
      platform == TargetPlatform.iOS ? 'ios' : 'android';

  AuthService? _auth;
  MemberRepository? _members;
  SharedPreferencesAsync? _prefs;
  String? _subject;

  /// The token last registered with the API for the signed-in member.
  String? _registered;
  final _subscriptions = <StreamSubscription<Object?>>[];
  bool _attached = false;
  Future<void> _deviceUpdates = Future<void>.value();

  Future<void> _updateDevice(Future<void> Function() operation) {
    final update = _deviceUpdates.then((_) => operation());
    _deviceUpdates = update.then<void>(
      (_) {},
      onError: (Object _, StackTrace _) {},
    );
    return update;
  }

  /// Starts device registration and notification taps. Called once at
  /// launch; does nothing unless [supported].
  Future<void> attach({
    required AuthService auth,
    required MemberRepository? members,
    required SharedPreferencesAsync prefs,
    required void Function(String location) open,
  }) async {
    if (!supported || _attached) return;
    _attached = true;
    _auth = auth;
    _members = members;
    _prefs = prefs;
    auth.addListener(_authChanged);
    auth.addSignOutHook(_beforeSignOut);
    try {
      await messaging.ensureInitialized();
      _subscriptions
        ..add(
          messaging.onTokenRefresh.listen(
            (token) => unawaited(
              _quietly(() => _updateDevice(() => _register(token: token))),
            ),
          ),
        )
        ..add(messaging.onMessageOpened.listen((data) => _opened(data, open)));
      final initial = await messaging.initialMessageData();
      if (initial != null) _opened(initial, open);
    } on Object catch (error) {
      debugPrint('Push setup failed: $error');
    }
    _authChanged();
  }

  /// `/match/{id}` for a notification about a match, `/event/{id}` for a
  /// club event.
  static String? locationFor(Map<String, dynamic> data) {
    if (data['type'] == 'dues') return '/club';
    final post = data['postId'];
    if (post is String && post.isNotEmpty) {
      return '/club-posts/${Uri.encodeComponent(post)}';
    }
    final event = data['eventId'];
    if (event is String && event.isNotEmpty) {
      return '/event/${Uri.encodeComponent(event)}';
    }
    final id = data['fixtureId'];
    return id is String && id.isNotEmpty
        ? '/match/${Uri.encodeComponent(id)}'
        : null;
  }

  void _opened(Map<String, dynamic> data, void Function(String) open) {
    final location = locationFor(data);
    if (location != null) open(location);
  }

  void _authChanged() {
    final auth = _auth;
    final subject = auth != null && auth.signedIn ? auth.user?.subject : null;
    if (subject == _subject) return;
    _subject = subject;
    if (subject == null) {
      _registered = null;
      return;
    }
    // Restore personal notifications for this member when they have opted in.
    unawaited(
      _quietly(() async {
        if (await messaging.hasPermission()) await _updateDevice(_register);
      }),
    );
  }

  String preferenceKey(ClubAlert alert) => alert == ClubAlert.dues
      ? '${alert.prefKey}.${_auth?.user?.subject ?? ''}'
      : alert.prefKey;

  Future<bool> alertEnabled(ClubAlert alert) async =>
      await _prefs?.getBool(preferenceKey(alert)) ?? false;

  Future<void> _register({String? token}) async {
    final members = _members;
    final auth = _auth;
    if (members == null || auth == null || !auth.signedIn) return;
    final subject = auth.user?.subject;
    final matches = await alertEnabled(ClubAlert.matches);
    final dues = await alertEnabled(ClubAlert.dues);
    final practice = await alertEnabled(ClubAlert.practice);
    if (!matches && !dues && !practice) return;
    if (!await messaging.apnsReady()) return;
    final value = token ?? await messaging.token();
    if (value == null || value.isEmpty) {
      if (dues) {
        throw StateError(
          'The device is still setting up push. Try again shortly.',
        );
      }
      return;
    }
    if (auth.user?.subject != subject || !auth.signedIn) return;
    await members.registerDevice(
      value,
      _platformName,
      matchAlerts: matches,
      duesAlerts: dues,
      practiceAlerts: practice,
    );
    _registered = value;
  }

  /// Stops personal pushes to this device for the signed-in member.
  Future<void> _unregister() async {
    final members = _members;
    final auth = _auth;
    if (members == null || auth == null || !auth.signedIn) return;
    final token = _registered ?? await messaging.token();
    if (token == null || token.isEmpty) return;
    await members.removeDevice(token);
    _registered = null;
  }

  /// Runs before the session's tokens are dropped, while the API still
  /// accepts them.
  Future<void> _beforeSignOut() async {
    if (_registered == null &&
        !await alertEnabled(ClubAlert.matches) &&
        !await alertEnabled(ClubAlert.dues) &&
        !await alertEnabled(ClubAlert.practice)) {
      return;
    }
    await _updateDevice(_unregister);
  }

  static Future<void> _quietly(Future<void> Function() action) async {
    try {
      await action();
    } on Object catch (error) {
      debugPrint('Push device update failed: $error');
    }
  }

  Future<void> subscribe(ClubAlert alert, bool enabled) async {
    if (alert == ClubAlert.dues &&
        (_members == null || _auth?.signedIn != true)) {
      throw StateError('Sign in to turn on dues reminders.');
    }
    final key = preferenceKey(alert);
    final previous = await _prefs?.getBool(key) ?? false;
    await messaging.ensureInitialized();
    if (enabled) {
      if (!await messaging.requestPermission()) {
        throw StateError('Allow notifications in your device settings first.');
      }
      // Auto-init has to be on before we wait for the iOS device token.
      await messaging.prepareForeground();
      if (!await _waitForApns()) {
        throw StateError(
          'The device is still setting up push. Try again shortly.',
        );
      }
    }

    final topic = alert.topic;
    if (topic != null) {
      if (enabled) {
        await messaging.subscribeToTopic(topic);
      } else {
        await messaging.unsubscribeFromTopic(topic);
      }
    }
    if (alert == ClubAlert.dues && key != preferenceKey(alert)) {
      throw StateError(
        'Your session changed. Sign in to update dues reminders.',
      );
    }
    await _prefs?.setBool(key, enabled);

    Future<void> sync() async {
      if (await alertEnabled(ClubAlert.matches) ||
          await alertEnabled(ClubAlert.dues) ||
          await alertEnabled(ClubAlert.practice)) {
        await _register();
      } else {
        await _unregister();
      }
    }

    if (topic != null) {
      await _quietly(() => _updateDevice(sync));
    } else {
      try {
        await _updateDevice(sync);
      } on Exception {
        await _prefs?.setBool(key, previous);
        rethrow;
      } on StateError {
        await _prefs?.setBool(key, previous);
        rethrow;
      }
    }
  }

  /// Polls for the APNs token for up to [attempts] half-second waits.
  Future<bool> _waitForApns({int attempts = 20}) async {
    for (var i = 0; i < attempts; i++) {
      if (await messaging.apnsReady()) return true;
      await Future<void>.delayed(apnsPollInterval);
    }
    return messaging.apnsReady();
  }

  /// How long to wait between APNs token checks; tests shorten it.
  @visibleForTesting
  Duration apnsPollInterval = const Duration(milliseconds: 500);

  void dispose() {
    for (final subscription in _subscriptions) {
      unawaited(subscription.cancel());
    }
    _subscriptions.clear();
    _auth?.removeListener(_authChanged);
    _auth?.removeSignOutHook(_beforeSignOut);
  }
}
