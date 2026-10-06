CREATE TABLE "store_usernotification" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"type" varchar(50) NOT NULL,
	"message" text DEFAULT '',
	"payload" text,
	"read_at" timestamp,
	"created_at" timestamp DEFAULT now()
);
