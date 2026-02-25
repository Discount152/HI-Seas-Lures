CREATE TABLE "auth_user" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"username" varchar(150) NOT NULL,
	"first_name" varchar(150) DEFAULT '',
	"last_name" varchar(150) DEFAULT '',
	"email" varchar(254) NOT NULL,
	"password" varchar(128) NOT NULL,
	"is_staff" boolean DEFAULT false,
	"is_active" boolean DEFAULT true,
	"is_superuser" boolean DEFAULT false,
	"date_joined" timestamp DEFAULT now(),
	"last_login" timestamp
);
--> statement-breakpoint
CREATE TABLE "store_customergroup" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"name" varchar(80) NOT NULL,
	"slug" varchar(80) NOT NULL,
	CONSTRAINT "store_customergroup_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "store_profile" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"phone" varchar(32) DEFAULT '',
	"shipping_name" varchar(120) DEFAULT '',
	"shipping_street" varchar(200) DEFAULT '',
	"shipping_city" varchar(100) DEFAULT '',
	"shipping_state" varchar(100) DEFAULT '',
	"shipping_postcode" varchar(16) DEFAULT '',
	"shipping_country" varchar(2) DEFAULT '',
	"stripe_customer_id" varchar(255) DEFAULT '',
	"is_member" boolean DEFAULT false,
	"customer_group_id" integer,
	"preferred_currency" varchar(3) DEFAULT 'EUR',
	CONSTRAINT "store_profile_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "store_order" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"user_id" integer,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	"status" varchar(20) DEFAULT 'pending',
	"email" varchar(254) NOT NULL,
	"phone" varchar(32) DEFAULT '',
	"shipping_name" varchar(120) NOT NULL,
	"shipping_street" varchar(200) NOT NULL,
	"shipping_city" varchar(100) NOT NULL,
	"shipping_state" varchar(100) DEFAULT '',
	"shipping_postcode" varchar(16) NOT NULL,
	"shipping_country" varchar(2) DEFAULT 'NL',
	"currency" varchar(3) DEFAULT 'EUR',
	"subtotal_cents" integer DEFAULT 0,
	"discount_cents" integer DEFAULT 0,
	"shipping_cents" integer DEFAULT 0,
	"total_cents" integer DEFAULT 0,
	"total_vat_cents" integer DEFAULT 0,
	"stripe_payment_intent_id" varchar(255)
);
--> statement-breakpoint
CREATE TABLE "store_orderitem" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"order_id" integer NOT NULL,
	"product_id" integer NOT NULL,
	"product_name" varchar(200) NOT NULL,
	"unit_price_cents" integer NOT NULL,
	"weight_grams" integer DEFAULT 0,
	"vat_rate_percent" integer DEFAULT 21,
	"vat_cents" integer DEFAULT 0,
	"quantity" integer NOT NULL,
	"line_total_cents" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "store_product" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"name" varchar(200) NOT NULL,
	"slug" varchar(220) NOT NULL,
	"description" text DEFAULT '',
	"price_cents" integer NOT NULL,
	"weight_grams" integer DEFAULT 500,
	"image" varchar(100),
	"is_active" boolean DEFAULT true,
	"is_archived" boolean DEFAULT false,
	"is_published" boolean DEFAULT false,
	"is_limited_drop" boolean DEFAULT false,
	"limited_drop_released_at" timestamp,
	"is_subscription" boolean DEFAULT false,
	"vat_rate" integer DEFAULT 21,
	"sku" varchar(50),
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "store_product_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "store_productimage" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"product_id" integer NOT NULL,
	"image" varchar(100) NOT NULL,
	"alt_text" varchar(200) DEFAULT '',
	"sort_order" integer DEFAULT 0,
	"is_primary" boolean DEFAULT false
);
--> statement-breakpoint
CREATE TABLE "store_producttag" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"name" varchar(50) NOT NULL,
	"slug" varchar(50) NOT NULL,
	"category" varchar(20) NOT NULL,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "store_producttag_name_unique" UNIQUE("name"),
	CONSTRAINT "store_producttag_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "store_product_tags" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"store_product_id" integer NOT NULL,
	"store_producttag_id" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "store_productvariant" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"product_id" integer NOT NULL,
	"color_name" varchar(50) NOT NULL,
	"color_hex" varchar(7),
	"image" varchar(100),
	"is_default" boolean DEFAULT false,
	"sort_order" integer DEFAULT 0,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "store_stocklevel" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"product_id" integer NOT NULL,
	"location_id" varchar(50) DEFAULT 'main',
	"quantity" integer DEFAULT 0,
	"reserved_quantity" integer DEFAULT 0
);
