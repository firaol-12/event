CREATE TYPE "token_purpose" AS ENUM('verify', 'reset', 'email_change');--> statement-breakpoint
ALTER TABLE "email_tokens" ADD COLUMN "purpose" "token_purpose" DEFAULT 'verify'::"token_purpose" NOT NULL;--> statement-breakpoint
ALTER TABLE "email_tokens" ADD COLUMN "new_email" text;