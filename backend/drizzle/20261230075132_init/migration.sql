CREATE TYPE "booking_status" AS ENUM('held', 'confirmed', 'cancelled', 'expired');--> statement-breakpoint
CREATE TYPE "event_category" AS ENUM('music', 'tech', 'food', 'art', 'sports', 'business', 'culture', 'nightlife');--> statement-breakpoint
CREATE TYPE "currency" AS ENUM('ETB', 'USD');--> statement-breakpoint
CREATE TYPE "event_status" AS ENUM('draft', 'published', 'cancelled', 'completed');--> statement-breakpoint
CREATE TYPE "media_type" AS ENUM('image', 'panorama');--> statement-breakpoint
CREATE TYPE "organizer_status" AS ENUM('pending', 'approved', 'rejected');--> statement-breakpoint
CREATE TYPE "payment_provider" AS ENUM('stripe', 'chapa', 'free');--> statement-breakpoint
CREATE TYPE "refund_status" AS ENUM('none', 'pending', 'refunded', 'manual');--> statement-breakpoint
CREATE TYPE "role" AS ENUM('customer', 'organizer', 'admin');--> statement-breakpoint
CREATE TABLE "bookings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"event_id" text NOT NULL,
	"user_id" uuid NOT NULL,
	"quantity" integer NOT NULL,
	"status" "booking_status" DEFAULT 'held'::"booking_status" NOT NULL,
	"hold_expires_at" timestamp with time zone NOT NULL,
	"provider" "payment_provider" NOT NULL,
	"amount" integer NOT NULL,
	"currency" "currency" NOT NULL,
	"payment_ref" text,
	"payment_intent" text,
	"refund_status" "refund_status" DEFAULT 'none'::"refund_status" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"confirmed_at" timestamp with time zone,
	"cancelled_at" timestamp with time zone,
	CONSTRAINT "bookings_quantity_check" CHECK ("quantity" BETWEEN 1 AND 10)
);
--> statement-breakpoint
CREATE TABLE "email_tokens" (
	"token_hash" text PRIMARY KEY,
	"user_id" uuid NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "event_media" (
	"id" text PRIMARY KEY,
	"event_id" text NOT NULL,
	"type" "media_type" NOT NULL,
	"url" text NOT NULL,
	"hotspots" jsonb,
	"position" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "events" (
	"id" text PRIMARY KEY,
	"organizer_id" text NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"category" "event_category" NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"venue" text NOT NULL,
	"city" text NOT NULL,
	"address" text DEFAULT '' NOT NULL,
	"lat" double precision NOT NULL,
	"lng" double precision NOT NULL,
	"min_age" integer DEFAULT 0 NOT NULL,
	"requirements" text[] DEFAULT '{}'::text[] NOT NULL,
	"price" integer NOT NULL,
	"currency" "currency" DEFAULT 'ETB'::"currency" NOT NULL,
	"capacity" integer NOT NULL,
	"seats_left" integer NOT NULL,
	"status" "event_status" DEFAULT 'draft'::"event_status" NOT NULL,
	"cover_url" text NOT NULL,
	"aspect" real DEFAULT 1.3 NOT NULL,
	"tags" text[] DEFAULT '{}'::text[] NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "events_seats_check" CHECK ("seats_left" >= 0 AND "seats_left" <= "capacity"),
	CONSTRAINT "events_price_check" CHECK ("price" >= 0)
);
--> statement-breakpoint
CREATE TABLE "organizers" (
	"id" text PRIMARY KEY,
	"owner_id" uuid,
	"name" text NOT NULL,
	"handle" text NOT NULL,
	"status" "organizer_status" DEFAULT 'pending'::"organizer_status" NOT NULL,
	"avatar_url" text NOT NULL,
	"cover_url" text NOT NULL,
	"bio" text DEFAULT '' NOT NULL,
	"city" text NOT NULL,
	"followers" integer DEFAULT 0 NOT NULL,
	"verified" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payment_events" (
	"id" text PRIMARY KEY,
	"provider" "payment_provider" NOT NULL,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reviews" (
	"id" text PRIMARY KEY,
	"event_id" text NOT NULL,
	"user_name" text NOT NULL,
	"avatar_url" text NOT NULL,
	"rating" integer NOT NULL,
	"comment" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reviews_rating_check" CHECK ("rating" BETWEEN 1 AND 5)
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"token_hash" text PRIMARY KEY,
	"user_id" uuid NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "support_requests" (
	"id" text PRIMARY KEY,
	"user_id" uuid,
	"message" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tickets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"booking_id" uuid NOT NULL UNIQUE,
	"qr_token" text NOT NULL UNIQUE,
	"checked_in_at" timestamp with time zone,
	"checked_in_by" uuid
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"name" text NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"role" "role" DEFAULT 'customer'::"role" NOT NULL,
	"avatar_url" text,
	"email_verified_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "bookings_user_idx" ON "bookings" ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "bookings_event_idx" ON "bookings" ("event_id","status");--> statement-breakpoint
CREATE INDEX "bookings_hold_idx" ON "bookings" ("hold_expires_at") WHERE "status" = 'held';--> statement-breakpoint
CREATE UNIQUE INDEX "bookings_payment_ref_key" ON "bookings" ("payment_ref");--> statement-breakpoint
CREATE INDEX "event_media_event_idx" ON "event_media" ("event_id");--> statement-breakpoint
CREATE INDEX "events_organizer_idx" ON "events" ("organizer_id");--> statement-breakpoint
CREATE INDEX "events_status_starts_idx" ON "events" ("status","starts_at");--> statement-breakpoint
CREATE UNIQUE INDEX "organizers_handle_key" ON "organizers" ("handle");--> statement-breakpoint
CREATE UNIQUE INDEX "organizers_owner_key" ON "organizers" ("owner_id");--> statement-breakpoint
CREATE INDEX "reviews_event_idx" ON "reviews" ("event_id");--> statement-breakpoint
CREATE INDEX "sessions_user_idx" ON "sessions" ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_key" ON "users" ("email");--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_event_id_events_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id");--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "email_tokens" ADD CONSTRAINT "email_tokens_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "event_media" ADD CONSTRAINT "event_media_event_id_events_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_organizer_id_organizers_id_fkey" FOREIGN KEY ("organizer_id") REFERENCES "organizers"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "organizers" ADD CONSTRAINT "organizers_owner_id_users_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_event_id_events_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "support_requests" ADD CONSTRAINT "support_requests_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_booking_id_bookings_id_fkey" FOREIGN KEY ("booking_id") REFERENCES "bookings"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_checked_in_by_users_id_fkey" FOREIGN KEY ("checked_in_by") REFERENCES "users"("id");