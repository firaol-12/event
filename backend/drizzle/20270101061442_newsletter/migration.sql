CREATE TYPE "subscriber_status" AS ENUM('pending', 'confirmed', 'unsubscribed');--> statement-breakpoint
CREATE TABLE "newsletter_subscribers" (
	"email" text PRIMARY KEY,
	"status" "subscriber_status" DEFAULT 'pending'::"subscriber_status" NOT NULL,
	"confirm_token_hash" text UNIQUE,
	"unsubscribe_token_hash" text NOT NULL UNIQUE,
	"lang" text DEFAULT 'en' NOT NULL,
	"confirm_sent_at" timestamp with time zone,
	"confirmed_at" timestamp with time zone,
	"unsubscribed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
