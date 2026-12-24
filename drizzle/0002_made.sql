CREATE TABLE "made_pieces" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"project" jsonb NOT NULL,
	"user_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "made_pieces" ADD CONSTRAINT "made_pieces_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;