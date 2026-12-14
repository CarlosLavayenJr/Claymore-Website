ALTER TABLE push_devices ADD COLUMN practice_alerts boolean NOT NULL DEFAULT false;

-- Existing pushes used public topics. Keep their original audience for idempotent reads.
ALTER TABLE club_posts ADD COLUMN push_audience text NOT NULL DEFAULT 'all'
    CHECK (push_audience IN ('players', 'coaches', 'players_and_coaches', 'all'));
ALTER TABLE club_posts ALTER COLUMN push_audience SET DEFAULT 'players';

ALTER TABLE club_posts DROP CONSTRAINT club_posts_push_status_check;
ALTER TABLE club_posts ADD CONSTRAINT club_posts_push_status_check
    CHECK (push_status IN ('none', 'pending', 'sent', 'failed', 'partial', 'no_recipients'));
