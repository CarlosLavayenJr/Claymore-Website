-- Alumni: former players who stay in the club. They can answer availability, but get no automatic
-- dues, aren't included when dues go to every member, and aren't counted as "no reply" until they answer.
ALTER TABLE club_invitations DROP CONSTRAINT IF EXISTS club_invitations_role_check;
ALTER TABLE club_invitations ADD CONSTRAINT club_invitations_role_check
    CHECK (role IN ('player', 'alumni', 'coach', 'admin'));
