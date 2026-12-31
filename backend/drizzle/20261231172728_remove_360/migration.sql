-- 360° tours were removed from the product: drop their media rows before narrowing the enum
DELETE FROM "event_media" WHERE "type" = 'panorama';--> statement-breakpoint
ALTER TABLE "event_media" ALTER COLUMN "type" SET DATA TYPE text;--> statement-breakpoint
DROP TYPE "media_type";--> statement-breakpoint
CREATE TYPE "media_type" AS ENUM('image');--> statement-breakpoint
ALTER TABLE "event_media" ALTER COLUMN "type" SET DATA TYPE "media_type" USING "type"::"media_type";--> statement-breakpoint
ALTER TABLE "event_media" DROP COLUMN "hotspots";