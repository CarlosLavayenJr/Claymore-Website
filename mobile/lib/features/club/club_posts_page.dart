import 'dart:math';

import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../app/services.dart';
import '../../data/member_repository.dart';
import '../../data/models/club_post.dart';
import '../../shared/widgets.dart';
import '../auth/auth_service.dart';
import 'notifications.dart';

class ClubPostsAccess extends StatelessWidget {
  const ClubPostsAccess({super.key, this.postId});

  final String? postId;

  @override
  Widget build(BuildContext context) {
    final auth = AppScope.of(context).auth;
    return ListenableBuilder(
      listenable: auth,
      builder: (context, _) {
        final user = auth.user;
        if (auth.status == AuthStatus.signedIn && user != null) {
          final key = ValueKey((user.subject, postId));
          return postId == null
              ? ClubPostsPage(key: key)
              : ClubPostPage(key: key, id: postId!);
        }
        return Scaffold(
          appBar: AppBar(title: const Text('Club posts')),
          body: SafeArea(
            child: ContentWidth(
              child: auth.status == AuthStatus.restoring
                  ? const Center(child: CircularProgressIndicator())
                  : PageList(
                      children: [
                        StatusPanel(
                          message: 'Sign in to read club posts.',
                          action: FilledButton(
                            onPressed: () => context.go('/club'),
                            child: const Text('Go to Club'),
                          ),
                        ),
                      ],
                    ),
            ),
          ),
        );
      },
    );
  }
}

class ClubPostsPage extends StatefulWidget {
  const ClubPostsPage({super.key});

  @override
  State<ClubPostsPage> createState() => _ClubPostsPageState();
}

class _ClubPostsPageState extends State<ClubPostsPage> {
  Future<List<ClubPost>>? _posts;

  @override
  Widget build(BuildContext context) {
    final services = AppScope.of(context);
    final members = services.members;
    _posts ??= members?.clubPosts();
    return Scaffold(
      appBar: AppBar(
        title: const Text('Club posts'),
        actions: [
          ListenableBuilder(
            listenable: services.auth,
            builder: (context, _) {
              if (members == null || services.auth.user?.isSuperAdmin != true) {
                return const SizedBox.shrink();
              }
              return IconButton(
                tooltip: 'New club post',
                icon: const Icon(Icons.edit_outlined),
                onPressed: () async {
                  final status = await showDialog<String>(
                    context: context,
                    builder: (_) => _PublishPostDialog(members: members),
                  );
                  if (status == null || !context.mounted) return;
                  setState(() => _posts = members.clubPosts());
                  showMessage(context, switch (status) {
                    'none' => 'Post published.',
                    'sent' => 'Post published and push accepted for delivery.',
                    'pending' =>
                      'Post published. Push delivery is unconfirmed.',
                    'partial' => 'Post published. Push accepted for some opted-in devices.',
                    'no_recipients' => 'Post published. No opted-in devices matched the audience.',
                    _ =>
                      'Post published. Push delivery could not be confirmed.',
                  });
                },
              );
            },
          ),
        ],
      ),
      body: SafeArea(
        child: ContentWidth(
          child: FutureBuilder<List<ClubPost>>(
            future: _posts,
            builder: (context, snapshot) {
              if (members == null) {
                return const StatusPanel(
                  message: 'Club posts are unavailable.',
                );
              }
              if (snapshot.hasError) {
                return StatusPanel(
                  message: 'Could not load club posts.',
                  action: TextButton(
                    onPressed: () =>
                        setState(() => _posts = members.clubPosts()),
                    child: const Text('Retry'),
                  ),
                );
              }
              final posts = snapshot.data;
              if (posts == null) {
                return const Center(child: CircularProgressIndicator());
              }
              return RefreshIndicator(
                onRefresh: () async {
                  final request = members.clubPosts();
                  setState(() => _posts = request);
                  await request.then<void>((_) {}, onError: (Object _) {});
                },
                child: PageList(
                  children: [
                    if (posts.isEmpty)
                      const StatusPanel(message: 'No club posts yet.'),
                    for (final post in posts)
                      ListTile(
                        title: Text(post.title),
                        subtitle: Text(
                          post.body,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                        ),
                        trailing: const Icon(Icons.chevron_right),
                        onTap: () => context.push('/club-posts/${post.id}'),
                      ),
                  ],
                ),
              );
            },
          ),
        ),
      ),
    );
  }
}

class ClubPostPage extends StatefulWidget {
  const ClubPostPage({super.key, required this.id});

  final String id;

  @override
  State<ClubPostPage> createState() => _ClubPostPageState();
}

class _ClubPostPageState extends State<ClubPostPage> {
  Future<ClubPost>? _post;

  @override
  Widget build(BuildContext context) {
    final members = AppScope.of(context).members;
    _post ??= members?.clubPost(widget.id);
    return Scaffold(
      appBar: AppBar(title: const Text('Club post')),
      body: SafeArea(
        child: ContentWidth(
          child: FutureBuilder<ClubPost>(
            future: _post,
            builder: (context, snapshot) {
              if (members == null) {
                return const StatusPanel(
                  message: 'Club posts are unavailable.',
                );
              }
              if (snapshot.hasError) {
                return StatusPanel(
                  message: 'Could not load this club post.',
                  action: TextButton(
                    onPressed: () =>
                        setState(() => _post = members.clubPost(widget.id)),
                    child: const Text('Retry'),
                  ),
                );
              }
              final post = snapshot.data;
              if (post == null) {
                return const Center(child: CircularProgressIndicator());
              }
              return PageList(
                children: [
                  Text(
                    post.title,
                    style: Theme.of(context).textTheme.headlineSmall,
                  ),
                  Text(
                    MaterialLocalizations.of(context)
                        .formatMediumDate(post.publishedAt.toLocal()),
                  ),
                  SelectableText(post.body),
                ],
              );
            },
          ),
        ),
      ),
    );
  }
}

class _PublishPostDialog extends StatefulWidget {
  const _PublishPostDialog({required this.members});

  final MemberRepository members;

  @override
  State<_PublishPostDialog> createState() => _PublishPostDialogState();
}

enum _PostAudience {
  players('Players', 'players'),
  coaches('Coaches', 'coaches'),
  playersAndCoaches('Players and coaches', 'players_and_coaches'),
  all('All subscribers', 'all');

  const _PostAudience(this.label, this.code);
  final String label, code;
}

class _PublishPostDialogState extends State<_PublishPostDialog> {
  final _form = GlobalKey<FormState>();
  final _title = TextEditingController();
  final _body = TextEditingController();
  ClubAlert? _alert;
  _PostAudience _audience = _PostAudience.players;
  String? _id;
  bool _sending = false;
  bool _attempted = false;
  String? _error;

  String _newId() {
    final random = Random.secure();
    final digits = List.generate(
      32,
      (_) => random.nextInt(16).toRadixString(16),
    );
    digits[12] = '4';
    digits[16] = '8';
    for (final index in [20, 16, 12, 8]) {
      digits.insert(index, '-');
    }
    return digits.join();
  }

  Future<void> _publish() async {
    if (!_form.currentState!.validate()) return;
    setState(() {
      _sending = true;
      _attempted = true;
      _error = null;
    });
    try {
      final status = await widget.members.publishClubPost(
        id: _id ??= _newId(),
        title: _title.text.trim(),
        body: _body.text.trim(),
        alert: _alert?.name,
        audience: _audience.code,
      );
      if (mounted) Navigator.pop(context, status);
    } on Exception {
      if (!mounted) return;
      setState(() {
        _sending = false;
        _error =
            'Publication could not be confirmed. Retry this post to check.';
      });
    }
  }

  @override
  void dispose() {
    _title.dispose();
    _body.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => PopScope(
    canPop: !_sending,
    child: AlertDialog(
      title: const Text('New club post'),
      scrollable: true,
      content: Form(
        key: _form,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text('Club posts require sign-in.'),
            TextFormField(
              controller: _title,
              readOnly: _attempted,
              decoration: const InputDecoration(labelText: 'Title'),
              maxLength: 100,
              validator: (value) =>
                  value!.trim().isEmpty ? 'Enter a title.' : null,
            ),
            TextFormField(
              controller: _body,
              readOnly: _attempted,
              decoration: const InputDecoration(labelText: 'Message'),
              minLines: 2,
              maxLines: 5,
              maxLength: 500,
              validator: (value) =>
                  value!.trim().isEmpty ? 'Enter a message.' : null,
            ),
            DropdownButtonFormField<String>(
              initialValue: 'none',
              isExpanded: true,
              decoration: const InputDecoration(labelText: 'Notification type'),
              items: [
                const DropdownMenuItem(value: 'none', child: Text('Post only')),
                for (final alert in ClubAlert.values.where(
                  (alert) => alert.topic != null,
                ))
                  DropdownMenuItem(value: alert.name, child: Text(alert.label)),
              ],
              onChanged: _attempted
                  ? null
                  : (value) => setState(() {
                      _alert = ClubAlert.values
                          .where((alert) => alert.name == value)
                          .firstOrNull;
                    }),
            ),
            if (_alert != null)
              DropdownButtonFormField<_PostAudience>(
                initialValue: _audience,
                isExpanded: true,
                decoration: const InputDecoration(labelText: 'Send push to'),
                items: [
                  for (final audience in _PostAudience.values)
                    DropdownMenuItem(
                      value: audience,
                      child: Text(audience.label),
                    ),
                ],
                onChanged: _attempted
                    ? null
                    : (value) {
                        if (value != null) setState(() => _audience = value);
                      },
              ),
            if (_error case final error?)
              Padding(
                padding: const EdgeInsets.only(top: 12),
                child: Text(
                  error,
                  style: TextStyle(color: Theme.of(context).colorScheme.error),
                ),
              ),
          ],
        ),
      ),
      actions: [
        TextButton(
          onPressed: _sending ? null : () => Navigator.pop(context),
          child: Text(_attempted ? 'Close' : 'Cancel'),
        ),
        FilledButton(
          onPressed: _sending ? null : _publish,
          child: Text(
            _sending
                ? 'Publishing…'
                : _attempted
                ? 'Retry'
                : _alert == null
                ? 'Publish'
                : 'Publish and send push',
          ),
        ),
      ],
    ),
  );
}
