-- Owners see every project. An owner narrowed to selected projects could be
-- locked out of projects in their own organization with no one left to grant
-- them back. Idempotent: only owners still on 'selected' are touched.
DELETE FROM "member_projects"
WHERE "memberId" IN (
  SELECT "id" FROM "members"
  WHERE "role" = 'owner' AND "projectScope" = 'selected'
);

UPDATE "members" SET "projectScope" = 'all'
WHERE "role" = 'owner' AND "projectScope" = 'selected';
