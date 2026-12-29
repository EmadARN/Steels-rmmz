ALTER TABLE "rfqs" ADD COLUMN "submission_key" text;--> statement-breakpoint
ALTER TABLE "rfqs" ADD CONSTRAINT "rfqs_submission_key_unique" UNIQUE("submission_key");