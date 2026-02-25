-- Add bo_site_image table for Site images (hero, logo, trustbar) in the backoffice.
-- Run this in your Neon SQL Editor (or psql) if db:push prompts about adding constraints/truncating.
-- Safe to run multiple times: IF NOT EXISTS prevents errors if the table is already there.

CREATE TABLE IF NOT EXISTS bo_site_image (
  slot VARCHAR(80) NOT NULL PRIMARY KEY,
  r2_key VARCHAR(255) NOT NULL,
  content_type VARCHAR(100) DEFAULT 'image/png',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
