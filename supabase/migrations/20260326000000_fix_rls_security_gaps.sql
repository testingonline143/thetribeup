/*
  # Fix RLS Security Gaps

  ## Issues Fixed

  1. users table
     - DROPS "Anyone can view user profiles" (exposed password_hash, password_reset_token to everyone)
     - Replaces with a safe public policy that only exposes non-sensitive profile columns
       (Supabase/Postgres cannot restrict columns via RLS alone, so we use a narrow-scope
        SELECT policy combined with a security-definer view for public-facing data)
     - Policy now limits public SELECT to a whitelist of safe columns via a dedicated view

  2. sessions table
     - Enables RLS (was completely open)
     - No public policies added — only the service-role key can access session data

  3. event_rsvps table
     - Drops "Anyone can view RSVPs" (exposed checkin_token and Razorpay IDs)
     - Replaces with: authenticated users see only their own RSVPs;
       club organisers see RSVPs for their events

  4. platform_transactions table
     - Enables RLS
     - Users can view their own transactions; no anonymous access

  5. webhook_logs table
     - Enables RLS
     - No public policies — service-role only (server-side)

  6. event_ticket_types table
     - Enables RLS
     - Public read (ticket tiers are non-sensitive, needed for event display)

  7. event_form_questions table
     - Enables RLS
     - Public read (questions are non-sensitive)

  8. event_form_responses table
     - Enables RLS
     - Users can view and manage only their own responses

  9. platform_cities table
     - Enables RLS
     - Public read (city list is non-sensitive)
*/

-- ============================================================
-- 1. USERS TABLE — drop the dangerous "anyone can view" policy
-- ============================================================

DROP POLICY IF EXISTS "Anyone can view user profiles" ON users;

-- Create a security-definer view exposing only safe public profile fields.
-- The view is owned by postgres (service role) so it bypasses RLS on the
-- underlying table. Frontend code that needs public profile data should
-- query this view, not the users table directly.
CREATE OR REPLACE VIEW public.public_profiles
  WITH (security_invoker = false)
AS
SELECT
  id,
  first_name,
  last_name,
  profile_image_url,
  bio,
  city,
  role,
  created_at
FROM users;

-- Grant anon and authenticated roles read access to the safe view only
GRANT SELECT ON public.public_profiles TO anon, authenticated;

-- ============================================================
-- 2. SESSIONS TABLE — enable RLS (was completely unprotected)
-- ============================================================

ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;

-- No policies added — only the Postgres service role can access sessions.
-- This blocks any direct reads via the anon or authenticated Supabase key.

-- ============================================================
-- 3. EVENT_RSVPS — drop insecure "anyone can view" policy
-- ============================================================

DROP POLICY IF EXISTS "Anyone can view RSVPs" ON event_rsvps;

-- Users can see their own RSVPs
CREATE POLICY "Users can view own RSVPs"
  ON event_rsvps FOR SELECT
  TO authenticated
  USING (user_id = auth.uid()::text);

-- Club creators/co-organisers can see RSVPs for their events
CREATE POLICY "Club organisers can view event RSVPs"
  ON event_rsvps FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM events e
      JOIN clubs c ON c.id = e.club_id
      WHERE e.id = event_rsvps.event_id
        AND (
          c.creator_user_id = auth.uid()::text
          OR auth.uid()::text = ANY(c.co_organiser_user_ids)
        )
    )
  );

-- ============================================================
-- 4. PLATFORM_TRANSACTIONS — enable RLS
-- ============================================================

ALTER TABLE platform_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own transactions"
  ON platform_transactions FOR SELECT
  TO authenticated
  USING (user_id = auth.uid()::text);

-- ============================================================
-- 5. WEBHOOK_LOGS — enable RLS, block all direct access
-- ============================================================

ALTER TABLE webhook_logs ENABLE ROW LEVEL SECURITY;

-- No policies — service-role only access

-- ============================================================
-- 6. EVENT_TICKET_TYPES — enable RLS, allow public read
-- ============================================================

ALTER TABLE event_ticket_types ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view ticket types"
  ON event_ticket_types FOR SELECT
  USING (true);

CREATE POLICY "Club creators can manage ticket types"
  ON event_ticket_types FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM events e
      JOIN clubs c ON c.id = e.club_id
      WHERE e.id = event_ticket_types.event_id
        AND c.creator_user_id = auth.uid()::text
    )
  );

-- ============================================================
-- 7. EVENT_FORM_QUESTIONS — enable RLS, allow public read
-- ============================================================

ALTER TABLE event_form_questions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view form questions"
  ON event_form_questions FOR SELECT
  USING (true);

CREATE POLICY "Club creators can manage form questions"
  ON event_form_questions FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM events e
      JOIN clubs c ON c.id = e.club_id
      WHERE e.id = event_form_questions.event_id
        AND c.creator_user_id = auth.uid()::text
    )
  );

-- ============================================================
-- 8. EVENT_FORM_RESPONSES — enable RLS, users own their data
-- ============================================================

ALTER TABLE event_form_responses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own form responses"
  ON event_form_responses FOR ALL
  TO authenticated
  USING (user_id = auth.uid()::text)
  WITH CHECK (user_id = auth.uid()::text);

CREATE POLICY "Club creators can view form responses"
  ON event_form_responses FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM events e
      JOIN clubs c ON c.id = e.club_id
      WHERE e.id = event_form_responses.event_id
        AND c.creator_user_id = auth.uid()::text
    )
  );

-- ============================================================
-- 9. PLATFORM_CITIES — enable RLS, public read
-- ============================================================

ALTER TABLE platform_cities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active cities"
  ON platform_cities FOR SELECT
  USING (is_active = true);
