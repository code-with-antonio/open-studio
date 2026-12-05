CREATE TABLE "credit_balances" (
	"org_id" text PRIMARY KEY NOT NULL,
	"balance" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "credit_ledger" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" text NOT NULL,
	"user_id" text,
	"delta" integer NOT NULL,
	"reason" text NOT NULL,
	"key" text NOT NULL,
	"description" text NOT NULL,
	"generation_id" uuid,
	"cost_micros" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "credit_ledger_key_unique" UNIQUE("key")
);
--> statement-breakpoint
ALTER TABLE "generations" ALTER COLUMN "duration" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "generations" ALTER COLUMN "aspect_ratio" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "generations" ALTER COLUMN "resolution" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "generations" ALTER COLUMN "audio" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "generations" ADD COLUMN "org_id" text;--> statement-breakpoint
ALTER TABLE "generations" ADD COLUMN "kind" text DEFAULT 'video' NOT NULL;--> statement-breakpoint
ALTER TABLE "generations" ADD COLUMN "model" text;--> statement-breakpoint
ALTER TABLE "generations" ADD COLUMN "final_prompt" text;--> statement-breakpoint
ALTER TABLE "generations" ADD COLUMN "settings" jsonb;--> statement-breakpoint
ALTER TABLE "generations" ADD COLUMN "credits" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "generations" ADD COLUMN "cost_micros" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "generations" ADD COLUMN "content_type" text;--> statement-breakpoint
CREATE INDEX "credit_ledger_org_created_idx" ON "credit_ledger" USING btree ("org_id","created_at");--> statement-breakpoint
CREATE INDEX "generations_org_kind_created_idx" ON "generations" USING btree ("org_id","kind","created_at");--> statement-breakpoint
-- Existing videos predate `settings`; rebuild it from the columns it replaces.
UPDATE "generations" SET
	"model" = 'bytedance/seedance-2.5',
	"content_type" = CASE WHEN "storage_key" IS NOT NULL THEN 'video/mp4' END,
	"settings" = jsonb_build_object(
		'kind', 'video',
		'prompt', "prompt",
		'model', 'bytedance/seedance-2.5',
		'preset', 'general',
		'duration', "duration",
		'aspectRatio', "aspect_ratio",
		'resolution', "resolution",
		'audio', "audio",
		'enhance', false
	)
WHERE "settings" IS NULL;
