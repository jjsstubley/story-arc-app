-- RLS for user_streaming_settings: users can only read and write their own row.
-- Run with: npx supabase test db

BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SELECT plan(10);

-- Fixtures (as postgres, so RLS doesn't apply yet)
INSERT INTO auth.users (id, email) VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'a@test.com'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'b@test.com'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'c@test.com');

INSERT INTO user_streaming_settings (user_id, watch_region, provider_ids) VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'AU', '{8}'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'GB', '{337}');

-- Signed out
SET LOCAL ROLE anon;

SELECT is_empty(
  $$ SELECT * FROM user_streaming_settings $$,
  'Signed-out users see no streaming settings'
);

-- Signed in as user A
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub": "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"}', true);

SELECT results_eq(
  $$ SELECT watch_region FROM user_streaming_settings $$,
  $$ VALUES ('AU') $$,
  'User A only sees their own streaming settings'
);

SELECT lives_ok(
  $$ UPDATE user_streaming_settings SET provider_ids = '{8,337}'
     WHERE user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  'User A can update their own streaming settings'
);

SELECT throws_ok(
  $$ INSERT INTO user_streaming_settings (user_id, provider_ids)
     VALUES ('cccccccc-cccc-cccc-cccc-cccccccccccc', '{8}') $$,
  '42501', NULL,
  'User A cannot create streaming settings for user C'
);

SELECT throws_ok(
  $$ UPDATE user_streaming_settings
     SET user_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc'
     WHERE user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  '42501', NULL,
  'User A cannot reassign their row to user C'
);

-- Rows hidden by USING are skipped silently, not an error
UPDATE user_streaming_settings SET provider_ids = '{}' WHERE watch_region = 'GB';
DELETE FROM user_streaming_settings WHERE watch_region = 'GB';

-- Check B's row as postgres
RESET ROLE;

SELECT results_eq(
  $$ SELECT provider_ids FROM user_streaming_settings
     WHERE user_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' $$,
  $$ VALUES ('{337}'::integer[]) $$,
  'User A cannot update or delete user B''s row'
);

-- Signed in as user C, who has no settings yet
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub": "cccccccc-cccc-cccc-cccc-cccccccccccc"}', true);

SELECT lives_ok(
  $$ INSERT INTO user_streaming_settings (user_id, provider_ids)
     VALUES ('cccccccc-cccc-cccc-cccc-cccccccccccc', '{8}') $$,
  'User C can create their own streaming settings'
);

SELECT results_eq(
  $$ SELECT watch_region, start_with_my_services FROM user_streaming_settings $$,
  $$ VALUES ('AU', true) $$,
  'New settings default to AU and start searches with my services on'
);

SELECT throws_ok(
  $$ UPDATE user_streaming_settings SET watch_region = 'australia' $$,
  '23514', NULL,
  'The region must be a two-letter country code'
);

SELECT lives_ok(
  $$ DELETE FROM user_streaming_settings $$,
  'User C can delete their own row'
);

SELECT * FROM finish();
ROLLBACK;
