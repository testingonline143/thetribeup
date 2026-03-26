-- ============================================================
-- TribeUp — Complete Supabase Setup
-- Safe to run on a fresh DB or an existing one.
-- All statements use IF NOT EXISTS guards.
-- ============================================================

-- TABLES

CREATE TABLE IF NOT EXISTS "users" (
  "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "email" varchar,
  "first_name" varchar,
  "last_name" varchar,
  "profile_image_url" varchar,
  "bio" text,
  "city" text,
  "role" text DEFAULT 'user' NOT NULL,
  "quiz_completed" boolean DEFAULT false,
  "created_at" timestamp DEFAULT now(),
  "updated_at" timestamp DEFAULT now(),
  CONSTRAINT "users_email_unique" UNIQUE("email")
);

CREATE TABLE IF NOT EXISTS "sessions" (
  "sid" varchar PRIMARY KEY NOT NULL,
  "sess" jsonb NOT NULL,
  "expire" timestamp NOT NULL
);

CREATE TABLE IF NOT EXISTS "clubs" (
  "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "name" text NOT NULL,
  "category" text NOT NULL,
  "emoji" text NOT NULL,
  "short_desc" text NOT NULL,
  "full_desc" text NOT NULL,
  "organizer_name" text NOT NULL,
  "organizer_years" text,
  "organizer_avatar" text,
  "organizer_response" text,
  "member_count" integer DEFAULT 0 NOT NULL,
  "schedule" text NOT NULL,
  "location" text NOT NULL,
  "city" text DEFAULT 'Tirupati' NOT NULL,
  "vibe" text DEFAULT 'casual' NOT NULL,
  "active_since" text,
  "whatsapp_number" text,
  "health_status" text DEFAULT 'green' NOT NULL,
  "health_label" text DEFAULT 'Very Active' NOT NULL,
  "last_active" text,
  "founding_taken" integer DEFAULT 0,
  "founding_total" integer DEFAULT 20,
  "bg_color" text,
  "time_of_day" text DEFAULT 'morning' NOT NULL,
  "is_active" boolean DEFAULT true,
  "highlights" text[],
  "creator_user_id" varchar,
  "co_organiser_user_ids" text[],
  "join_question_1" text,
  "join_question_2" text,
  "cover_image_url" text,
  "slug" text,
  "created_at" timestamp DEFAULT now(),
  "razorpay_contact_id" varchar,
  "razorpay_fund_account_id" varchar,
  "bank_account_name" varchar,
  "bank_account_number" varchar,
  "bank_ifsc" varchar,
  "upi_id" varchar,
  "payout_method" varchar DEFAULT 'bank',
  "payouts_enabled" boolean DEFAULT false,
  "commission_type" varchar DEFAULT 'percentage',
  "commission_value" integer DEFAULT 700,
  "commission_set_by_admin" boolean DEFAULT false,
  "commission_note" varchar,
  CONSTRAINT "clubs_slug_unique" UNIQUE("slug")
);

CREATE TABLE IF NOT EXISTS "club_announcements" (
  "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "club_id" varchar NOT NULL,
  "author_user_id" varchar NOT NULL,
  "author_name" text NOT NULL,
  "title" text NOT NULL,
  "body" text NOT NULL,
  "is_pinned" boolean DEFAULT false,
  "created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "club_faqs" (
  "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "club_id" varchar NOT NULL,
  "question" text NOT NULL,
  "answer" text NOT NULL,
  "sort_order" integer DEFAULT 0,
  "created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "club_moments" (
  "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "club_id" varchar NOT NULL,
  "caption" text NOT NULL,
  "image_url" text,
  "emoji" text,
  "likes_count" integer DEFAULT 0 NOT NULL,
  "created_at" timestamp DEFAULT now(),
  "author_user_id" varchar,
  "author_name" text
);

CREATE TABLE IF NOT EXISTS "club_page_sections" (
  "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "club_id" varchar NOT NULL,
  "title" text NOT NULL,
  "description" text,
  "emoji" text DEFAULT '📌' NOT NULL,
  "layout" text DEFAULT 'full' NOT NULL,
  "position" integer DEFAULT 0 NOT NULL,
  "is_visible" boolean DEFAULT true,
  "created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "club_polls" (
  "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "club_id" varchar NOT NULL,
  "question" text NOT NULL,
  "options" text[] NOT NULL,
  "is_open" boolean DEFAULT true,
  "created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "club_proposals" (
  "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" varchar NOT NULL,
  "club_name" text NOT NULL,
  "category" text NOT NULL,
  "vibe" text DEFAULT 'casual' NOT NULL,
  "short_desc" text NOT NULL,
  "city" text DEFAULT 'Tirupati' NOT NULL,
  "schedule" text NOT NULL,
  "motivation" text NOT NULL,
  "status" text DEFAULT 'pending' NOT NULL,
  "review_note" text,
  "created_at" timestamp DEFAULT now(),
  "suggested_commission_type" varchar,
  "suggested_commission_value" integer,
  "commission_note" varchar
);

CREATE TABLE IF NOT EXISTS "club_ratings" (
  "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "club_id" varchar NOT NULL,
  "user_id" varchar NOT NULL,
  "rating" integer NOT NULL,
  "review" text,
  "created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "club_schedule_entries" (
  "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "club_id" varchar NOT NULL,
  "day_of_week" text NOT NULL,
  "start_time" text NOT NULL,
  "end_time" text,
  "activity" text NOT NULL,
  "location" text,
  "created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "events" (
  "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "club_id" varchar NOT NULL,
  "title" text NOT NULL,
  "description" text,
  "location_text" text NOT NULL,
  "location_url" text,
  "starts_at" timestamp NOT NULL,
  "ends_at" timestamp,
  "max_capacity" integer NOT NULL,
  "cover_image_url" text,
  "is_public" boolean DEFAULT true,
  "is_cancelled" boolean DEFAULT false,
  "recurrence_rule" text,
  "form_mandatory" boolean DEFAULT false,
  "created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "event_comments" (
  "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "event_id" varchar NOT NULL,
  "user_id" varchar NOT NULL,
  "user_name" text NOT NULL,
  "user_image_url" text,
  "text" text NOT NULL,
  "created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "event_form_questions" (
  "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "event_id" varchar NOT NULL,
  "question" text NOT NULL,
  "sort_order" integer DEFAULT 0,
  "created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "event_form_responses" (
  "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "event_id" varchar NOT NULL,
  "user_id" varchar NOT NULL,
  "question_id" varchar NOT NULL,
  "answer" text NOT NULL,
  "created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "event_rsvps" (
  "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "event_id" varchar NOT NULL,
  "user_id" varchar NOT NULL,
  "status" text DEFAULT 'going' NOT NULL,
  "checkin_token" varchar DEFAULT gen_random_uuid(),
  "checked_in" boolean DEFAULT false,
  "checked_in_at" timestamp,
  "ticket_type_id" integer,
  "ticket_type_name" text,
  "created_at" timestamp DEFAULT now(),
  "razorpay_order_id" varchar,
  "razorpay_payment_id" varchar,
  "payment_status" varchar DEFAULT 'free'
);

CREATE TABLE IF NOT EXISTS "event_ticket_types" (
  "id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  "event_id" varchar NOT NULL,
  "name" text NOT NULL,
  "price" integer DEFAULT 0 NOT NULL,
  "description" text,
  "sort_order" integer DEFAULT 0 NOT NULL,
  "is_active" boolean DEFAULT true NOT NULL,
  "created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "join_requests" (
  "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "club_id" varchar NOT NULL,
  "club_name" text NOT NULL,
  "name" text NOT NULL,
  "phone" text NOT NULL,
  "user_id" varchar,
  "status" text DEFAULT 'pending' NOT NULL,
  "marked_done" boolean DEFAULT false,
  "is_founding_member" boolean DEFAULT false,
  "answer_1" text,
  "answer_2" text,
  "created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "kudos" (
  "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "event_id" varchar NOT NULL,
  "giver_id" varchar NOT NULL,
  "receiver_id" varchar NOT NULL,
  "kudo_type" text NOT NULL,
  "created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "moment_comments" (
  "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "moment_id" varchar NOT NULL,
  "user_id" varchar NOT NULL,
  "user_name" text NOT NULL,
  "user_image_url" text,
  "content" text NOT NULL,
  "created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "moment_likes" (
  "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "moment_id" varchar NOT NULL,
  "user_id" varchar NOT NULL,
  "created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "notifications" (
  "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" varchar NOT NULL,
  "type" text NOT NULL,
  "title" text NOT NULL,
  "message" text NOT NULL,
  "link_url" text,
  "is_read" boolean DEFAULT false,
  "created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "platform_cities" (
  "id" serial PRIMARY KEY,
  "name" text NOT NULL UNIQUE,
  "is_active" boolean NOT NULL DEFAULT true,
  "display_order" integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS "platform_transactions" (
  "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "event_id" varchar NOT NULL,
  "rsvp_id" varchar NOT NULL,
  "club_id" varchar NOT NULL,
  "user_id" varchar NOT NULL,
  "razorpay_order_id" varchar NOT NULL,
  "razorpay_payment_id" varchar NOT NULL,
  "razorpay_transfer_id" varchar,
  "total_amount" integer NOT NULL,
  "base_amount" integer NOT NULL,
  "platform_fee" integer NOT NULL,
  "currency" varchar DEFAULT 'INR' NOT NULL,
  "status" varchar DEFAULT 'pending' NOT NULL,
  "created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "poll_votes" (
  "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "poll_id" varchar NOT NULL,
  "user_id" varchar NOT NULL,
  "option_index" integer NOT NULL,
  "created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "section_events" (
  "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "section_id" varchar NOT NULL,
  "event_id" varchar NOT NULL,
  "position" integer DEFAULT 0 NOT NULL,
  "created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "user_quiz_answers" (
  "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" varchar NOT NULL,
  "interests" text[] NOT NULL,
  "experience_level" text NOT NULL,
  "vibe_preference" text NOT NULL,
  "availability" text[] NOT NULL,
  "college_or_work" text,
  "created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "webhook_logs" (
  "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "event_type" varchar NOT NULL,
  "razorpay_payment_id" varchar,
  "razorpay_order_id" varchar,
  "status" varchar NOT NULL,
  "error_message" text,
  "duration_ms" integer,
  "created_at" timestamp DEFAULT now()
);

-- INDEXES (safe to re-run — will error silently on duplicates in Supabase)

CREATE INDEX IF NOT EXISTS "club_announcements_club_id_idx" ON "club_announcements" ("club_id");
CREATE INDEX IF NOT EXISTS "club_faqs_club_id_idx" ON "club_faqs" ("club_id");
CREATE INDEX IF NOT EXISTS "club_moments_club_id_idx" ON "club_moments" ("club_id");
CREATE INDEX IF NOT EXISTS "club_page_sections_club_id_idx" ON "club_page_sections" ("club_id");
CREATE INDEX IF NOT EXISTS "club_polls_club_id_idx" ON "club_polls" ("club_id");
CREATE INDEX IF NOT EXISTS "club_ratings_club_id_idx" ON "club_ratings" ("club_id");
CREATE INDEX IF NOT EXISTS "club_schedule_entries_club_id_idx" ON "club_schedule_entries" ("club_id");
CREATE INDEX IF NOT EXISTS "event_comments_event_id_idx" ON "event_comments" ("event_id");
CREATE INDEX IF NOT EXISTS "event_form_questions_event_id_idx" ON "event_form_questions" ("event_id");
CREATE INDEX IF NOT EXISTS "event_form_responses_event_id_idx" ON "event_form_responses" ("event_id");
CREATE INDEX IF NOT EXISTS "event_form_responses_user_id_idx" ON "event_form_responses" ("user_id");
CREATE INDEX IF NOT EXISTS "event_rsvps_event_id_idx" ON "event_rsvps" ("event_id");
CREATE INDEX IF NOT EXISTS "event_rsvps_user_id_idx" ON "event_rsvps" ("user_id");
CREATE INDEX IF NOT EXISTS "event_rsvps_status_idx" ON "event_rsvps" ("status");
CREATE INDEX IF NOT EXISTS "event_ticket_types_event_id_idx" ON "event_ticket_types" ("event_id");
CREATE INDEX IF NOT EXISTS "events_club_id_idx" ON "events" ("club_id");
CREATE INDEX IF NOT EXISTS "events_starts_at_idx" ON "events" ("starts_at");
CREATE INDEX IF NOT EXISTS "join_requests_club_id_idx" ON "join_requests" ("club_id");
CREATE INDEX IF NOT EXISTS "join_requests_user_id_idx" ON "join_requests" ("user_id");
CREATE INDEX IF NOT EXISTS "join_requests_status_idx" ON "join_requests" ("status");
CREATE UNIQUE INDEX IF NOT EXISTS "kudos_giver_event_unique" ON "kudos" ("event_id", "giver_id");
CREATE INDEX IF NOT EXISTS "kudos_receiver_id_idx" ON "kudos" ("receiver_id");
CREATE INDEX IF NOT EXISTS "moment_comments_moment_id_idx" ON "moment_comments" ("moment_id");
CREATE UNIQUE INDEX IF NOT EXISTS "moment_likes_unique" ON "moment_likes" ("moment_id", "user_id");
CREATE INDEX IF NOT EXISTS "notifications_user_id_idx" ON "notifications" ("user_id");
CREATE INDEX IF NOT EXISTS "notifications_is_read_idx" ON "notifications" ("is_read");
CREATE INDEX IF NOT EXISTS "platform_transactions_club_id_idx" ON "platform_transactions" ("club_id");
CREATE INDEX IF NOT EXISTS "platform_transactions_user_id_idx" ON "platform_transactions" ("user_id");
CREATE INDEX IF NOT EXISTS "platform_transactions_status_idx" ON "platform_transactions" ("status");
CREATE INDEX IF NOT EXISTS "poll_votes_poll_id_idx" ON "poll_votes" ("poll_id");
CREATE INDEX IF NOT EXISTS "section_events_section_id_idx" ON "section_events" ("section_id");
CREATE INDEX IF NOT EXISTS "IDX_session_expire" ON "sessions" ("expire");
CREATE INDEX IF NOT EXISTS "webhook_logs_created_at_idx" ON "webhook_logs" ("created_at");
CREATE INDEX IF NOT EXISTS "webhook_logs_payment_id_idx" ON "webhook_logs" ("razorpay_payment_id");

-- REALTIME (enables live notifications)

ALTER TABLE notifications REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication p
    JOIN pg_publication_rel pr ON pr.prpubid = p.oid
    JOIN pg_class c ON c.oid = pr.prrelid
    WHERE p.pubname = 'supabase_realtime'
      AND c.relname = 'notifications'
  ) THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE notifications;';
  END IF;
END $$;
