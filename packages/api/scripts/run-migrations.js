/**
 * Run pending migrations (marked_for_deletion, store_usernotification).
 * Usage: pnpm run db:migrate (from packages/api, with .dev.vars loaded)
 */
import { neon } from "@neondatabase/serverless";

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error("DATABASE_URL is required. Run with: env-cmd -f .dev.vars node scripts/run-migrations.js");
  process.exit(1);
}

// Log which DB we're connecting to (masked)
try {
  const u = new URL(DATABASE_URL);
  console.log("Connecting to", u.hostname.replace(/^(.{4}).*(.{4})$/, "$1...$2"));
} catch (_) {}

const sql = neon(DATABASE_URL);

async function run() {
  console.log("Running migrations...");

  // 0001: marked_for_deletion (idempotent)
  try {
    const check = await sql`
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'store_product' AND column_name = 'marked_for_deletion'
    `;
    if (check.length === 0) {
      await sql`ALTER TABLE store_product ADD COLUMN marked_for_deletion boolean DEFAULT false`;
      console.log("Added marked_for_deletion to store_product");
    } else {
      console.log("marked_for_deletion already exists");
    }
  } catch (e) {
    console.error("Migration 0001 failed:", e.message);
    process.exit(1);
  }

  // 0002: store_usernotification (idempotent)
  try {
    await sql`
      CREATE TABLE IF NOT EXISTS store_usernotification (
        id bigserial PRIMARY KEY,
        user_id integer NOT NULL,
        type varchar(50) NOT NULL,
        message text DEFAULT '',
        payload text,
        read_at timestamp,
        created_at timestamp DEFAULT now()
      );
    `;
    console.log("store_usernotification table ready");
  } catch (e) {
    console.error("Migration 0002 failed:", e.message);
    process.exit(1);
  }

  // 0003: store_promotion (idempotent)
  try {
    await sql`
      CREATE TABLE IF NOT EXISTS store_promotion (
        id bigserial PRIMARY KEY,
        name varchar(200) NOT NULL,
        code varchar(32),
        type varchar(32) NOT NULL,
        percentage integer DEFAULT 0,
        amount_cents integer DEFAULT 0,
        start_date date NOT NULL,
        end_date date NOT NULL,
        is_active boolean DEFAULT true,
        scope_type varchar(32) NOT NULL,
        category_slugs text,
        custom_group_name varchar(200),
        product_ids text,
        created_at timestamp DEFAULT now(),
        updated_at timestamp DEFAULT now()
      );
    `;
    console.log("store_promotion table ready");
  } catch (e) {
    console.error("Migration 0003 (store_promotion) failed:", e.message);
    process.exit(1);
  }

  // 0004: bo_easter_copy and bo_easter_splash (idempotent)
  try {
    await sql`
      CREATE TABLE IF NOT EXISTS bo_easter_copy (
        key VARCHAR(200) PRIMARY KEY,
        value TEXT DEFAULT '',
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS bo_easter_splash (
        id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
        message TEXT DEFAULT '',
        duration_seconds INTEGER DEFAULT 6,
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `;
    await sql`
      INSERT INTO bo_easter_splash (id, message, duration_seconds)
      VALUES (1, '', 6)
      ON CONFLICT (id) DO NOTHING;
    `;
    console.log("bo_easter_copy and bo_easter_splash tables ready");
  } catch (e) {
    console.error("Migration 0004 (easter tables) failed:", e.message);
    process.exit(1);
  }

  // Verify marked_for_deletion exists
  const verify = await sql`
    SELECT column_name FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'store_product' AND column_name = 'marked_for_deletion'
  `;
  if (verify.length === 0) {
    console.error("Verification failed: marked_for_deletion column still missing after migration.");
    process.exit(1);
  }
  console.log("Migrations complete. Verified marked_for_deletion exists.");
}

run();
