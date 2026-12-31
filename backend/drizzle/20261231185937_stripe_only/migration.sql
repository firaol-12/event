-- Chapa was removed: old Chapa rows become Stripe so the narrower enum accepts them
UPDATE "bookings" SET "provider" = 'stripe' WHERE "provider" = 'chapa';--> statement-breakpoint
DELETE FROM "payment_events" WHERE "provider" = 'chapa';--> statement-breakpoint
ALTER TABLE "bookings" ALTER COLUMN "provider" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "payment_events" ALTER COLUMN "provider" SET DATA TYPE text;--> statement-breakpoint
DROP TYPE "payment_provider";--> statement-breakpoint
CREATE TYPE "payment_provider" AS ENUM('stripe', 'free');--> statement-breakpoint
ALTER TABLE "bookings" ALTER COLUMN "provider" SET DATA TYPE "payment_provider" USING "provider"::"payment_provider";--> statement-breakpoint
ALTER TABLE "payment_events" ALTER COLUMN "provider" SET DATA TYPE "payment_provider" USING "provider"::"payment_provider";