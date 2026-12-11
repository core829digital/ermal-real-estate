/**
 * Schema Postgres — identico su Neon (produzione) e PGlite (demo).
 * Ogni statement è idempotente: può essere rieseguito senza effetti collaterali.
 */
export const SCHEMA_STATEMENTS: string[] = [
  `CREATE EXTENSION IF NOT EXISTS btree_gist`,

  `CREATE TABLE IF NOT EXISTS apartments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    slug text NOT NULL UNIQUE,
    name text NOT NULL,
    category text NOT NULL,
    tagline text NOT NULL,
    description text NOT NULL,
    guests int NOT NULL CHECK (guests BETWEEN 1 AND 20),
    bedrooms int NOT NULL CHECK (bedrooms >= 0),
    bathrooms int NOT NULL CHECK (bathrooms >= 0),
    size_sqm int NOT NULL CHECK (size_sqm > 0),
    base_price_cents int NOT NULL CHECK (base_price_cents > 0),
    high_season_price_cents int NOT NULL CHECK (high_season_price_cents > 0),
    cleaning_fee_cents int NOT NULL DEFAULT 0 CHECK (cleaning_fee_cents >= 0),
    min_nights int NOT NULL DEFAULT 2 CHECK (min_nights BETWEEN 1 AND 30),
    amenities jsonb NOT NULL DEFAULT '[]'::jsonb,
    highlights jsonb NOT NULL DEFAULT '[]'::jsonb,
    photos jsonb NOT NULL DEFAULT '[]'::jsonb,
    sort_order int NOT NULL DEFAULT 0,
    active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`,

  `CREATE TABLE IF NOT EXISTS bookings (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    reference text NOT NULL UNIQUE,
    apartment_id uuid NOT NULL REFERENCES apartments(id) ON DELETE RESTRICT,
    check_in date NOT NULL,
    check_out date NOT NULL,
    guests int NOT NULL CHECK (guests >= 1),
    guest_name text NOT NULL,
    guest_email text NOT NULL,
    guest_phone text,
    notes text,
    status text NOT NULL CHECK (status IN ('pending','confirmed','cancelled','expired','blocked')),
    source text NOT NULL CHECK (source IN ('website','manual','core829','block')),
    payment_status text NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid','paid','refunded','failed','offline')),
    nights int NOT NULL CHECK (nights >= 1),
    accommodation_cents int NOT NULL DEFAULT 0,
    cleaning_cents int NOT NULL DEFAULT 0,
    total_cents int NOT NULL DEFAULT 0,
    currency text NOT NULL DEFAULT 'EUR',
    manage_token_hash text UNIQUE,
    manage_token_enc text, -- token cifrato AES-256-GCM (serve solo per reinviare il link via email)
    checkout_session_id text,
    payment_intent_id text,
    expires_at timestamptz,
    seen_by_admin boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CHECK (check_out > check_in),
    -- Garanzia anti-overbooking a livello di database (atomica, anche sotto concorrenza).
    CONSTRAINT bookings_no_overlap EXCLUDE USING gist (
      apartment_id WITH =,
      daterange(check_in, check_out, '[)') WITH &&
    ) WHERE (status IN ('pending','confirmed','blocked'))
  )`,
  `CREATE INDEX IF NOT EXISTS bookings_apartment_dates ON bookings (apartment_id, check_in)`,
  `CREATE INDEX IF NOT EXISTS bookings_status_expires ON bookings (status, expires_at)`,
  `CREATE INDEX IF NOT EXISTS bookings_checkout_session ON bookings (checkout_session_id)`,

  `CREATE TABLE IF NOT EXISTS payments (
    id text PRIMARY KEY,
    provider text NOT NULL CHECK (provider IN ('stripe','demo')),
    booking_id uuid NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    amount_cents int NOT NULL,
    currency text NOT NULL DEFAULT 'EUR',
    status text NOT NULL CHECK (status IN ('open','complete','expired','failed','refunded')),
    payment_intent_id text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`,

  `CREATE TABLE IF NOT EXISTS webhook_events (
    id text PRIMARY KEY,
    provider text NOT NULL,
    type text NOT NULL,
    status text NOT NULL CHECK (status IN ('processed','ignored','failed')),
    booking_id uuid,
    detail text,
    received_at timestamptz NOT NULL DEFAULT now()
  )`,

  `CREATE TABLE IF NOT EXISTS security_events (
    id bigserial PRIMARY KEY,
    kind text NOT NULL,
    severity text NOT NULL CHECK (severity IN ('info','warning','critical')),
    ip text,
    path text,
    detail jsonb NOT NULL DEFAULT '{}'::jsonb,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS security_events_time ON security_events (created_at DESC)`,

  `CREATE TABLE IF NOT EXISTS notifications (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    type text NOT NULL,
    title text NOT NULL,
    body text NOT NULL,
    href text,
    booking_id uuid,
    read_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS notifications_time ON notifications (created_at DESC)`,

  `CREATE TABLE IF NOT EXISTS contact_messages (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL,
    email text NOT NULL,
    phone text,
    subject text NOT NULL,
    message text NOT NULL,
    apartment_slug text,
    handled boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,

  `CREATE TABLE IF NOT EXISTS newsletter_subscribers (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email text NOT NULL UNIQUE,
    status text NOT NULL CHECK (status IN ('pending','confirmed','unsubscribed')),
    confirm_token_hash text UNIQUE,
    source text,
    created_at timestamptz NOT NULL DEFAULT now(),
    confirmed_at timestamptz
  )`,

  `CREATE TABLE IF NOT EXISTS email_outbox (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    to_email text NOT NULL,
    subject text NOT NULL,
    template text NOT NULL,
    html text NOT NULL,
    status text NOT NULL CHECK (status IN ('sent','demo','failed')),
    provider_id text,
    error text,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,

  `CREATE TABLE IF NOT EXISTS integration_events (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    direction text NOT NULL CHECK (direction IN ('outbound','inbound')),
    event text NOT NULL,
    target text NOT NULL,
    payload text NOT NULL,
    signature text NOT NULL,
    status text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,

  `CREATE TABLE IF NOT EXISTS admin_users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email text NOT NULL UNIQUE,
    name text NOT NULL,
    password_hash text NOT NULL,
    role text NOT NULL DEFAULT 'owner' CHECK (role IN ('owner','staff')),
    last_login_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,

  `CREATE TABLE IF NOT EXISTS admin_sessions (
    token_hash text PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
    ip text,
    user_agent text,
    created_at timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz NOT NULL
  )`,

  // -------------------------------------------------------------------------
  // Area operativa (v2): check-in/out, note interne, cronologia, pulizie, tariffe.
  // ADD COLUMN IF NOT EXISTS: aggiorna anche i database già in produzione.
  // -------------------------------------------------------------------------
  `ALTER TABLE bookings ADD COLUMN IF NOT EXISTS checked_in_at timestamptz`,
  `ALTER TABLE bookings ADD COLUMN IF NOT EXISTS checked_out_at timestamptz`,
  `ALTER TABLE bookings ADD COLUMN IF NOT EXISTS internal_notes text`,
  `CREATE INDEX IF NOT EXISTS bookings_guest_email ON bookings (lower(guest_email))`,

  `CREATE TABLE IF NOT EXISTS booking_events (
    id bigserial PRIMARY KEY,
    booking_id uuid NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    kind text NOT NULL,
    detail text,
    actor text,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS booking_events_booking ON booking_events (booking_id, created_at)`,

  `CREATE TABLE IF NOT EXISTS housekeeping (
    apartment_id uuid PRIMARY KEY REFERENCES apartments(id) ON DELETE CASCADE,
    status text NOT NULL DEFAULT 'inspected' CHECK (status IN ('dirty','in_progress','clean','inspected')),
    note text,
    updated_by text,
    updated_at timestamptz NOT NULL DEFAULT now()
  )`,

  `CREATE TABLE IF NOT EXISTS rate_rules (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL,
    apartment_id uuid REFERENCES apartments(id) ON DELETE CASCADE, -- NULL = tutte le residenze
    start_date date NOT NULL,
    end_date date NOT NULL, -- inclusa: ultima notte a cui si applica
    kind text NOT NULL CHECK (kind IN ('percent','fixed')),
    value int NOT NULL, -- percent: variazione % (-90…+300); fixed: prezzo a notte in centesimi
    active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    CHECK (end_date >= start_date),
    CHECK ((kind = 'percent' AND value BETWEEN -90 AND 300) OR (kind = 'fixed' AND value > 0))
  )`,
  `CREATE INDEX IF NOT EXISTS rate_rules_dates ON rate_rules (start_date, end_date) WHERE active`,
];

/** Ultimo oggetto creato dallo schema: se manca, lo schema va (ri)applicato. */
export const SCHEMA_PROBE = "public.rate_rules";
