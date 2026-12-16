-- Run this SQL in your Supabase SQL Editor (Dashboard -> SQL Editor -> New query)
-- Note: Drops and recreates the qr_* tables cleanly to remove any incompatible legacy columns/constraints.

CREATE SEQUENCE IF NOT EXISTS qr_order_seq START 105;

DROP TABLE IF EXISTS qr_sessions CASCADE;
CREATE TABLE qr_sessions (
  id TEXT PRIMARY KEY,
  restaurant_slug TEXT NOT NULL,
  table_code TEXT NOT NULL,
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_qr_sessions_slug ON qr_sessions (restaurant_slug);

DROP TABLE IF EXISTS qr_orders CASCADE;
CREATE TABLE qr_orders (
  id TEXT PRIMARY KEY,
  order_number TEXT NOT NULL,
  session_id TEXT NOT NULL,
  restaurant_slug TEXT NOT NULL,
  table_code TEXT NOT NULL,
  placed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_qr_orders_session ON qr_orders (session_id, placed_at DESC);
CREATE INDEX idx_qr_orders_slug ON qr_orders (restaurant_slug, placed_at DESC);

DROP TABLE IF EXISTS qr_table_requests CASCADE;
CREATE TABLE qr_table_requests (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  restaurant_slug TEXT NOT NULL,
  table_code TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_qr_table_requests_slug ON qr_table_requests (restaurant_slug, created_at DESC);

DROP TABLE IF EXISTS qr_menu_overrides CASCADE;
CREATE TABLE qr_menu_overrides (
  restaurant_slug TEXT NOT NULL,
  item_id TEXT NOT NULL,
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (restaurant_slug, item_id)
);

DROP TABLE IF EXISTS qr_added_menu_items CASCADE;
CREATE TABLE qr_added_menu_items (
  id TEXT PRIMARY KEY,
  restaurant_slug TEXT NOT NULL,
  data JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_qr_added_menu_items_slug ON qr_added_menu_items (restaurant_slug, created_at DESC);

DROP TABLE IF EXISTS qr_table_states CASCADE;
CREATE TABLE qr_table_states (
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

-- Enable Row Level Security (server accesses tables with SUPABASE_SERVICE_ROLE_KEY)
ALTER TABLE qr_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE qr_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE qr_table_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE qr_menu_overrides ENABLE ROW LEVEL SECURITY;
ALTER TABLE qr_added_menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE qr_table_states ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS qr_kitchen_settings (
  id TEXT PRIMARY KEY,
  passcode_hash TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE qr_kitchen_settings ENABLE ROW LEVEL SECURITY;
