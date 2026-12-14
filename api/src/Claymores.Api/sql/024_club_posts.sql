CREATE TABLE club_posts (
    id uuid PRIMARY KEY,
    title text NOT NULL,
    body text NOT NULL,
    author_subject text NOT NULL,
    alert_topic text,
    push_status text NOT NULL CHECK (push_status IN ('none', 'pending', 'sent', 'failed')),
    published_at timestamptz NOT NULL DEFAULT now()
);
