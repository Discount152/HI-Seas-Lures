-- Add is_test to store_order so test purchases (Stripe test key) can be identified and removed.
-- Run this on your DB before using "Remove test orders" in the back office.
ALTER TABLE store_order
ADD COLUMN IF NOT EXISTS is_test boolean DEFAULT false;

COMMENT ON COLUMN store_order.is_test IS 'True when order was placed using Stripe test key (sk_test_*). Used to cleanly remove test data.';
