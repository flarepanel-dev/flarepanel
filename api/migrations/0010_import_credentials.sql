-- A completed import never runs again: drop the credentials it was stored with.
UPDATE "imports"
SET "config" = json_remove(
  "config",
  '$.clientSecret',
  '$.token',
  '$.serviceAccount',
  '$.serviceSecret',
  '$.apiKey',
  '$.secretKey'
)
WHERE "status" = 'completed' AND json_valid("config");
