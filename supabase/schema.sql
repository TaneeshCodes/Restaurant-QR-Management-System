-- Run this SQL in your Supabase SQL Editor (Dashboard -> SQL Editor -> New query)
-- It creates (or updates) the shared tables used by both the customer and kitchen deployments.

CREATE SEQUENCE IF NOT EXISTS qr_order_seq START 105;

CREATE TABLE IF NOT EXISTS qr_sessions (
  id TEXT PRIMARY KEY,
  restaurant_slug TEXT NOT NULL,
  table_code TEXT NOT NULL,
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE qr_sessions
  ADD COLUMN IF NOT EXISTS restaurant_slug TEXT,
  ADD COLUMN IF NOT EXISTS table_code TEXT,
  ADD COLUMN IF NOT EXISTS data JSONB,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_qr_sessions_slug ON qr_sessions (restaurant_slug);

CREATE TABLE IF NOT EXISTS qr_orders (
  id TEXT PRIMARY KEY,
  order_number TEXT NOT NULL,
  session_id TEXT NOT NULL,
  restaurant_slug TEXT NOT NULL,
  table_code TEXT NOT NULL,
  placed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE qr_orders
  ADD COLUMN IF NOT EXISTS order_number TEXT,
  ADD COLUMN IF NOT EXISTS session_id TEXT,
  ADD COLUMN IF NOT EXISTS restaurant_slug TEXT,
  ADD COLUMN IF NOT EXISTS table_code TEXT,
  ADD COLUMN IF NOT EXISTS placed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS data JSONB,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_qr_orders_session ON qr_orders (session_id, placed_at DESC);
CREATE INDEX IF NOT EXISTS idx_qr_orders_slug ON qr_orders (restaurant_slug, placed_at DESC);

CREATE TABLE IF NOT EXISTS qr_table_requests (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  restaurant_slug TEXT NOT NULL,
  table_code TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE qr_table_requests
  ADD COLUMN IF NOT EXISTS session_id TEXT,
  ADD COLUMN IF NOT EXISTS restaurant_slug TEXT,
  ADD COLUMN IF NOT EXISTS table_code TEXT,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS data JSONB,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_qr_table_requests_slug ON qr_table_requests (restaurant_slug, created_at DESC);

CREATE TABLE IF NOT EXISTS qr_menu_overrides (
  restaurant_slug TEXT NOT NULL,
  item_id TEXT NOT NULL,
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (restaurant_slug, item_id)
);

ALTER TABLE qr_menu_overrides
  ADD COLUMN IF NOT EXISTS data JSONB,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE TABLE IF NOT EXISTS qr_added_menu_items (
  id TEXT PRIMARY KEY,
  restaurant_slug TEXT NOT NULL,
  data JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE qr_added_menu_items
  ADD COLUMN IF NOT EXISTS restaurant_slug TEXT,
  ADD COLUMN IF NOT EXISTS data JSONB,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_qr_added_menu_items_slug ON qr_added_menu_items (restaurant_slug, created_at DESC);

CREATE TABLE IF NOT EXISTS qr_table_states (
  restaurant_slug TEXT NOT NULL,
  table_code TEXT NOT NULL,
  state TEXT NOT NULL CHECK (state IN ('OPEN', 'CLOSED')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (restaurant_slug, table_code)
);

-- Helper RPC to atomically allocate the next order sequence number
CREATE OR REPLACE FUNCTION qr_next_order_number()
RETURNS BIGINT
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT nextval('qr_order_seq');
$$;
