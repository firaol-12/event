ALTER TABLE "reviews" ADD COLUMN "user_id" uuid;--> statement-breakpoint
CREATE UNIQUE INDEX "reviews_event_user_key" ON "reviews" ("event_id","user_id");--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL;