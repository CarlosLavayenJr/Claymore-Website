ALTER TABLE push_devices
    ADD COLUMN match_alerts boolean NOT NULL DEFAULT true,
    ADD COLUMN dues_alerts boolean NOT NULL DEFAULT false;
