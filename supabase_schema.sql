
CREATE TABLE public.club_announcements (
    id character varying DEFAULT gen_random_uuid() NOT NULL,
    club_id character varying NOT NULL,
    author_user_id character varying NOT NULL,
    author_name text NOT NULL,
    title text NOT NULL,
    body text NOT NULL,
    is_pinned boolean DEFAULT false,
    created_at timestamp without time zone DEFAULT now()
);

CREATE TABLE public.club_faqs (
    id character varying DEFAULT gen_random_uuid() NOT NULL,
    club_id character varying NOT NULL,
    question text NOT NULL,
    answer text NOT NULL,
    sort_order integer DEFAULT 0,
    created_at timestamp without time zone DEFAULT now()
);

CREATE TABLE public.club_moments (
    id character varying DEFAULT gen_random_uuid() NOT NULL,
    club_id character varying NOT NULL,
    caption text NOT NULL,
    image_url text,
    emoji text,
    likes_count integer DEFAULT 0 NOT NULL,
    created_at timestamp without time zone DEFAULT now(),
    author_user_id character varying,
    author_name text
);

CREATE TABLE public.club_page_sections (
    id character varying DEFAULT gen_random_uuid() NOT NULL,
    club_id character varying NOT NULL,
    title text NOT NULL,
    description text,
    emoji text DEFAULT '📌'::text NOT NULL,
    layout text DEFAULT 'full'::text NOT NULL,
    "position" integer DEFAULT 0 NOT NULL,
    is_visible boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT now()
);

CREATE TABLE public.club_polls (
    id character varying DEFAULT gen_random_uuid() NOT NULL,
    club_id character varying NOT NULL,
    question text NOT NULL,
    options text[] NOT NULL,
    is_open boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT now()
);

CREATE TABLE public.club_proposals (
    id character varying DEFAULT gen_random_uuid() NOT NULL,
    user_id character varying NOT NULL,
    club_name text NOT NULL,
    category text NOT NULL,
    vibe text DEFAULT 'casual'::text NOT NULL,
    short_desc text NOT NULL,
    city text DEFAULT 'Tirupati'::text NOT NULL,
    schedule text NOT NULL,
    motivation text NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    review_note text,
    created_at timestamp without time zone DEFAULT now(),
    suggested_commission_type character varying,
    suggested_commission_value integer,
    commission_note character varying
);

CREATE TABLE public.club_ratings (
    id character varying DEFAULT gen_random_uuid() NOT NULL,
    club_id character varying NOT NULL,
    user_id character varying NOT NULL,
    rating integer NOT NULL,
    review text,
    created_at timestamp without time zone DEFAULT now()
);

CREATE TABLE public.club_schedule_entries (
    id character varying DEFAULT gen_random_uuid() NOT NULL,
    club_id character varying NOT NULL,
    day_of_week text NOT NULL,
    start_time text NOT NULL,
    end_time text,
    activity text NOT NULL,
    location text,
    created_at timestamp without time zone DEFAULT now()
);

CREATE TABLE public.clubs (
    id character varying DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    category text NOT NULL,
    emoji text NOT NULL,
    short_desc text NOT NULL,
    full_desc text NOT NULL,
    organizer_name text NOT NULL,
    organizer_years text,
    organizer_avatar text,
    organizer_response text,
    member_count integer DEFAULT 0 NOT NULL,
    schedule text NOT NULL,
    location text NOT NULL,
    city text DEFAULT 'Tirupati'::text NOT NULL,
    vibe text DEFAULT 'casual'::text NOT NULL,
    active_since text,
    whatsapp_number text,
    health_status text DEFAULT 'green'::text NOT NULL,
    health_label text DEFAULT 'Very Active'::text NOT NULL,
    last_active text,
    founding_taken integer DEFAULT 0,
    founding_total integer DEFAULT 20,
    bg_color text,
    time_of_day text DEFAULT 'morning'::text NOT NULL,
    is_active boolean DEFAULT true,
    highlights text[],
    creator_user_id character varying,
    co_organiser_user_ids text[],
    join_question_1 text,
    join_question_2 text,
    cover_image_url text,
    slug text,
    created_at timestamp without time zone DEFAULT now(),
    razorpay_contact_id character varying,
    razorpay_fund_account_id character varying,
    bank_account_name character varying,
    bank_account_number character varying,
    bank_ifsc character varying,
    upi_id character varying,
    payout_method character varying DEFAULT 'bank'::character varying,
    payouts_enabled boolean DEFAULT false,
    commission_type character varying DEFAULT 'percentage'::character varying,
    commission_value integer DEFAULT 700,
    commission_set_by_admin boolean DEFAULT false,
    commission_note character varying
);

CREATE TABLE public.event_comments (
    id character varying DEFAULT gen_random_uuid() NOT NULL,
    event_id character varying NOT NULL,
    user_id character varying NOT NULL,
    user_name text NOT NULL,
    user_image_url text,
    text text NOT NULL,
    created_at timestamp without time zone DEFAULT now()
);

CREATE TABLE public.event_form_questions (
    id character varying DEFAULT gen_random_uuid() NOT NULL,
    event_id character varying NOT NULL,
    question text NOT NULL,
    sort_order integer DEFAULT 0,
    created_at timestamp without time zone DEFAULT now()
);

CREATE TABLE public.event_form_responses (
    id character varying DEFAULT gen_random_uuid() NOT NULL,
    event_id character varying NOT NULL,
    user_id character varying NOT NULL,
    question_id character varying NOT NULL,
    answer text NOT NULL,
    created_at timestamp without time zone DEFAULT now()
);

CREATE TABLE public.event_rsvps (
    id character varying DEFAULT gen_random_uuid() NOT NULL,
    event_id character varying NOT NULL,
    user_id character varying NOT NULL,
    status text DEFAULT 'going'::text NOT NULL,
    ticket_type_id integer,
    ticket_type_name text,
    created_at timestamp without time zone DEFAULT now(),
    razorpay_order_id character varying,
    razorpay_payment_id character varying,
    payment_status character varying DEFAULT 'free'::character varying,
    checkin_token character varying DEFAULT gen_random_uuid(),
    checked_in boolean DEFAULT false,
    checked_in_at timestamp without time zone
);

CREATE TABLE public.event_ticket_types (
    id integer NOT NULL,
    event_id character varying NOT NULL,
    name text NOT NULL,
    price integer DEFAULT 0 NOT NULL,
    description text,
    sort_order integer DEFAULT 0 NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now()
);

ALTER TABLE public.event_ticket_types ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.event_ticket_types_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);

CREATE TABLE public.events (
    id character varying DEFAULT gen_random_uuid() NOT NULL,
    club_id character varying NOT NULL,
    title text NOT NULL,
    description text,
    location_text text NOT NULL,
    location_url text,
    starts_at timestamp without time zone NOT NULL,
    ends_at timestamp without time zone,
    max_capacity integer NOT NULL,
    cover_image_url text,
    is_public boolean DEFAULT true,
    is_cancelled boolean DEFAULT false,
    recurrence_rule text,
    form_mandatory boolean DEFAULT false,
    created_at timestamp without time zone DEFAULT now(),
    commission_type character varying,
    commission_value integer,
    commission_override_note character varying
);

CREATE TABLE public.join_requests (
    id character varying DEFAULT gen_random_uuid() NOT NULL,
    club_id character varying NOT NULL,
    club_name text NOT NULL,
    name text NOT NULL,
    phone text NOT NULL,
    user_id character varying,
    status text DEFAULT 'pending'::text NOT NULL,
    marked_done boolean DEFAULT false,
    is_founding_member boolean DEFAULT false,
    answer_1 text,
    answer_2 text,
    created_at timestamp without time zone DEFAULT now()
);

CREATE TABLE public.moment_comments (
    id character varying DEFAULT gen_random_uuid() NOT NULL,
    moment_id character varying NOT NULL,
    user_id character varying NOT NULL,
    user_name text NOT NULL,
    user_image_url text,
    content text NOT NULL,
    created_at timestamp without time zone DEFAULT now()
);

CREATE TABLE public.moment_likes (
    id character varying DEFAULT gen_random_uuid() NOT NULL,
    moment_id character varying NOT NULL,
    user_id character varying NOT NULL,
    created_at timestamp without time zone DEFAULT now()
);

CREATE TABLE public.notifications (
    id character varying DEFAULT gen_random_uuid() NOT NULL,
    user_id character varying NOT NULL,
    type text NOT NULL,
    title text NOT NULL,
    message text NOT NULL,
    link_url text,
    is_read boolean DEFAULT false,
    created_at timestamp without time zone DEFAULT now()
);

CREATE TABLE public.platform_cities (
    id integer NOT NULL,
    name text NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    display_order integer DEFAULT 0 NOT NULL
);

CREATE SEQUENCE public.platform_cities_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.platform_cities_id_seq OWNED BY public.platform_cities.id;

CREATE TABLE public.platform_transactions (
    id character varying DEFAULT gen_random_uuid() NOT NULL,
    event_id character varying NOT NULL,
    rsvp_id character varying NOT NULL,
    club_id character varying NOT NULL,
    user_id character varying NOT NULL,
    razorpay_order_id character varying NOT NULL,
    razorpay_payment_id character varying NOT NULL,
    razorpay_transfer_id character varying,
    total_amount integer NOT NULL,
    base_amount integer NOT NULL,
    platform_fee integer NOT NULL,
    currency character varying DEFAULT 'INR'::character varying NOT NULL,
    status character varying DEFAULT 'pending'::character varying NOT NULL,
    created_at timestamp without time zone DEFAULT now()
);

CREATE TABLE public.poll_votes (
    id character varying DEFAULT gen_random_uuid() NOT NULL,
    poll_id character varying NOT NULL,
    user_id character varying NOT NULL,
    option_index integer NOT NULL,
    created_at timestamp without time zone DEFAULT now()
);

CREATE TABLE public.section_events (
    id character varying DEFAULT gen_random_uuid() NOT NULL,
    section_id character varying NOT NULL,
    event_id character varying NOT NULL,
    "position" integer DEFAULT 0 NOT NULL,
    created_at timestamp without time zone DEFAULT now()
);

CREATE TABLE public.sessions (
    sid character varying NOT NULL,
    sess jsonb NOT NULL,
    expire timestamp without time zone NOT NULL
);

CREATE TABLE public.user_quiz_answers (
    id character varying DEFAULT gen_random_uuid() NOT NULL,
    user_id character varying NOT NULL,
    interests text[] NOT NULL,
    experience_level text NOT NULL,
    vibe_preference text NOT NULL,
    availability text[] NOT NULL,
    college_or_work text,
    created_at timestamp without time zone DEFAULT now()
);

CREATE TABLE public.users (
    id character varying DEFAULT gen_random_uuid() NOT NULL,
    email character varying,
    first_name character varying,
    last_name character varying,
    profile_image_url character varying,
    bio text,
    city text,
    role text DEFAULT 'user'::text NOT NULL,
    quiz_completed boolean DEFAULT false,
    supabase_auth_id character varying,
    password_hash character varying,
    password_reset_token character varying,
    password_reset_expiry timestamp without time zone,
    social_links json,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);

CREATE TABLE public.webhook_logs (
    id character varying DEFAULT gen_random_uuid() NOT NULL,
    event_type character varying NOT NULL,
    razorpay_payment_id character varying,
    razorpay_order_id character varying,
    status character varying NOT NULL,
    error_message text,
    duration_ms integer,
    created_at timestamp without time zone DEFAULT now()
);

ALTER TABLE ONLY public.platform_cities ALTER COLUMN id SET DEFAULT nextval('public.platform_cities_id_seq'::regclass);

ALTER TABLE ONLY public.club_announcements
    ADD CONSTRAINT club_announcements_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.club_faqs
    ADD CONSTRAINT club_faqs_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.club_moments
    ADD CONSTRAINT club_moments_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.club_page_sections
    ADD CONSTRAINT club_page_sections_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.club_polls
    ADD CONSTRAINT club_polls_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.club_proposals
    ADD CONSTRAINT club_proposals_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.club_ratings
    ADD CONSTRAINT club_ratings_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.club_schedule_entries
    ADD CONSTRAINT club_schedule_entries_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.clubs
    ADD CONSTRAINT clubs_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.clubs
    ADD CONSTRAINT clubs_slug_unique UNIQUE (slug);

ALTER TABLE ONLY public.event_comments
    ADD CONSTRAINT event_comments_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.event_form_questions
    ADD CONSTRAINT event_form_questions_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.event_form_responses
    ADD CONSTRAINT event_form_responses_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.event_rsvps
    ADD CONSTRAINT event_rsvps_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.event_ticket_types
    ADD CONSTRAINT event_ticket_types_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.events
    ADD CONSTRAINT events_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.join_requests
    ADD CONSTRAINT join_requests_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.moment_comments
    ADD CONSTRAINT moment_comments_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.moment_likes
    ADD CONSTRAINT moment_likes_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.platform_cities
    ADD CONSTRAINT platform_cities_name_unique UNIQUE (name);

ALTER TABLE ONLY public.platform_cities
    ADD CONSTRAINT platform_cities_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.platform_transactions
    ADD CONSTRAINT platform_transactions_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.poll_votes
    ADD CONSTRAINT poll_votes_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.section_events
    ADD CONSTRAINT section_events_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT sessions_pkey PRIMARY KEY (sid);

ALTER TABLE ONLY public.user_quiz_answers
    ADD CONSTRAINT user_quiz_answers_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_unique UNIQUE (email);

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_supabase_auth_id_unique UNIQUE (supabase_auth_id);

ALTER TABLE ONLY public.webhook_logs
    ADD CONSTRAINT webhook_logs_pkey PRIMARY KEY (id);

CREATE INDEX "IDX_session_expire" ON public.sessions USING btree (expire);

CREATE INDEX club_announcements_club_id_idx ON public.club_announcements USING btree (club_id);

CREATE INDEX club_faqs_club_id_idx ON public.club_faqs USING btree (club_id);

CREATE INDEX club_moments_club_id_idx ON public.club_moments USING btree (club_id);

CREATE INDEX club_page_sections_club_id_idx ON public.club_page_sections USING btree (club_id);

CREATE INDEX club_polls_club_id_idx ON public.club_polls USING btree (club_id);

CREATE INDEX club_ratings_club_id_idx ON public.club_ratings USING btree (club_id);

CREATE INDEX club_schedule_entries_club_id_idx ON public.club_schedule_entries USING btree (club_id);

CREATE INDEX event_comments_event_id_idx ON public.event_comments USING btree (event_id);

CREATE INDEX event_form_questions_event_id_idx ON public.event_form_questions USING btree (event_id);

CREATE INDEX event_form_responses_event_id_idx ON public.event_form_responses USING btree (event_id);

CREATE INDEX event_form_responses_user_id_idx ON public.event_form_responses USING btree (user_id);

CREATE INDEX event_rsvps_event_id_idx ON public.event_rsvps USING btree (event_id);

CREATE INDEX event_rsvps_status_idx ON public.event_rsvps USING btree (status);

CREATE INDEX event_rsvps_user_id_idx ON public.event_rsvps USING btree (user_id);

CREATE INDEX event_ticket_types_event_id_idx ON public.event_ticket_types USING btree (event_id);

CREATE INDEX events_club_id_idx ON public.events USING btree (club_id);

CREATE INDEX events_starts_at_idx ON public.events USING btree (starts_at);

CREATE INDEX join_requests_club_id_idx ON public.join_requests USING btree (club_id);

CREATE INDEX join_requests_status_idx ON public.join_requests USING btree (status);

CREATE INDEX join_requests_user_id_idx ON public.join_requests USING btree (user_id);

CREATE INDEX moment_comments_moment_id_idx ON public.moment_comments USING btree (moment_id);

CREATE UNIQUE INDEX moment_likes_unique ON public.moment_likes USING btree (moment_id, user_id);

CREATE INDEX notifications_is_read_idx ON public.notifications USING btree (is_read);

CREATE INDEX notifications_user_id_idx ON public.notifications USING btree (user_id);

CREATE INDEX platform_transactions_club_id_idx ON public.platform_transactions USING btree (club_id);

CREATE INDEX platform_transactions_status_idx ON public.platform_transactions USING btree (status);

CREATE INDEX platform_transactions_user_id_idx ON public.platform_transactions USING btree (user_id);

CREATE INDEX poll_votes_poll_id_idx ON public.poll_votes USING btree (poll_id);

CREATE INDEX section_events_section_id_idx ON public.section_events USING btree (section_id);

CREATE INDEX webhook_logs_created_at_idx ON public.webhook_logs USING btree (created_at);

CREATE INDEX webhook_logs_payment_id_idx ON public.webhook_logs USING btree (razorpay_payment_id);

\unrestrict 9YNdA1Hv16AlJCKwjWxlBtMkrz0UtYr9XtRyCQj2KfNKHw3hsyvirQa9sb848Of

