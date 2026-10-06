-- Easter egg: copy overrides and splash config.
-- Run in Neon SQL Editor (or psql). Safe to run multiple times.

CREATE TABLE IF NOT EXISTS bo_easter_copy (
  key VARCHAR(200) PRIMARY KEY,
  value TEXT DEFAULT '',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Single-row splash config; image from site image slot "easter_splash".
CREATE TABLE IF NOT EXISTS bo_easter_splash (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  message TEXT DEFAULT '',
  duration_seconds INTEGER DEFAULT 6,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO bo_easter_splash (id, message, duration_seconds)
VALUES (1, '', 6)
ON CONFLICT (id) DO NOTHING;
