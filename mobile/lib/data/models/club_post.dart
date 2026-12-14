class ClubPost {
  const ClubPost(this.id, this.title, this.body, this.publishedAt);

  factory ClubPost.fromJson(Map<String, dynamic> json) => ClubPost(
    json['id'] as String,
    json['title'] as String,
    json['body'] as String,
    DateTime.parse(json['publishedAt'] as String),
  );

  final String id, title, body;
  final DateTime publishedAt;
}
