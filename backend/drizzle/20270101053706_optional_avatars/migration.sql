ALTER TABLE "organizers" ALTER COLUMN "avatar_url" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "reviews" ALTER COLUMN "avatar_url" DROP NOT NULL;--> statement-breakpoint
-- Accounts that only had the generic stock photo now show their initial instead
UPDATE "users" SET "avatar_url" = NULL WHERE "avatar_url" LIKE '%photo-1535713875002-d1d0cf377fde%';--> statement-breakpoint
UPDATE "organizers" SET "avatar_url" = NULL WHERE "avatar_url" LIKE '%photo-1535713875002-d1d0cf377fde%';--> statement-breakpoint
UPDATE "reviews" SET "avatar_url" = NULL WHERE "avatar_url" LIKE '%photo-1535713875002-d1d0cf377fde%';
