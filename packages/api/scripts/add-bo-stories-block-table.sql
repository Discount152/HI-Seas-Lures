-- Stories page content blocks (text, image, video).
-- Run in Neon SQL Editor (or psql). Safe to run multiple times.

CREATE TABLE IF NOT EXISTS bo_stories_block (
  id BIGSERIAL PRIMARY KEY,
  type VARCHAR(20) NOT NULL,
  content TEXT DEFAULT '',
  r2_key VARCHAR(255),
  content_type VARCHAR(100),
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_bo_stories_block_sort ON bo_stories_block (sort_order, id);
