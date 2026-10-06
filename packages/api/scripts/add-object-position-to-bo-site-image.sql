-- Add object_position to bo_site_image for crop/position control on the storefront.
-- Run in Neon SQL Editor (or psql) if the column does not exist yet.
-- Safe to run multiple times.

ALTER TABLE bo_site_image
  ADD COLUMN IF NOT EXISTS object_position VARCHAR(80) DEFAULT 'center 50%';
