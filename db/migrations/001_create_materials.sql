CREATE TABLE IF NOT EXISTS materials (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  trade_name TEXT,
  aliases TEXT[] NOT NULL DEFAULT '{}',
  category TEXT NOT NULL CHECK (category IN ('paper', 'plastic', 'metal', 'e-waste', 'other')),
  condition TEXT NOT NULL,
  unit TEXT NOT NULL DEFAULT 'kg' CHECK (unit IN ('kg', 'tonne')),
  min_price NUMERIC(12, 2),
  max_price NUMERIC(12, 2),
  currency CHAR(3) NOT NULL DEFAULT 'INR',
  source_url TEXT NOT NULL,
  source_date DATE NOT NULL,
  pricing_status TEXT NOT NULL CHECK (pricing_status IN ('sourced_range', 'sourced_index', 'review_required')),
  pricing_notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT materials_name_trade_name_unique UNIQUE (name, trade_name),
  CONSTRAINT materials_price_pair CHECK (
    (min_price IS NULL AND max_price IS NULL)
    OR (min_price IS NOT NULL AND max_price IS NOT NULL AND min_price >= 0 AND max_price >= min_price)
  ),
  CONSTRAINT materials_review_has_no_price CHECK (
    pricing_status <> 'review_required' OR (min_price IS NULL AND max_price IS NULL)
  )
);

CREATE INDEX IF NOT EXISTS materials_category_name_idx ON materials (category, name);
CREATE INDEX IF NOT EXISTS materials_aliases_idx ON materials USING GIN (aliases);
