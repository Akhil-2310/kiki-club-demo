CREATE TYPE "public"."country" AS ENUM('AU', 'NZ', 'GB', 'IE', 'ZA', 'CA', 'US', 'OTHER');--> statement-breakpoint
CREATE TYPE "public"."intent" AS ENUM('host', 'guest', 'both');--> statement-breakpoint
CREATE TYPE "public"."listing_type" AS ENUM('room', 'home');--> statement-breakpoint
CREATE TYPE "public"."match_status" AS ENUM('requested', 'introduced', 'agreement', 'payment', 'confirmed', 'declined');--> statement-breakpoint
CREATE TYPE "public"."member_status" AS ENUM('pending', 'approved', 'declined');--> statement-breakpoint
CREATE TYPE "public"."review_role" AS ENUM('guest', 'host');--> statement-breakpoint
CREATE TABLE "listings" (
	"id" text PRIMARY KEY NOT NULL,
	"host_id" text NOT NULL,
	"type" "listing_type" NOT NULL,
	"title" text NOT NULL,
	"area" text NOT NULL,
	"bedrooms" integer DEFAULT 1 NOT NULL,
	"flatmates" integer DEFAULT 0 NOT NULL,
	"nightly_rate" integer NOT NULL,
	"available_from" date NOT NULL,
	"available_to" date NOT NULL,
	"description" text NOT NULL,
	"house_notes" text DEFAULT '' NOT NULL,
	"amenities" text[] DEFAULT '{}' NOT NULL,
	"photos" text[] DEFAULT '{}' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "matches" (
	"id" text PRIMARY KEY NOT NULL,
	"listing_id" text NOT NULL,
	"guest_id" text NOT NULL,
	"host_id" text NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date NOT NULL,
	"guest_note" text NOT NULL,
	"kiki_note" text,
	"status" "match_status" DEFAULT 'requested' NOT NULL,
	"guest_ok" boolean DEFAULT false NOT NULL,
	"host_ok" boolean DEFAULT false NOT NULL,
	"guest_signature" jsonb,
	"host_signature" jsonb,
	"paid_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "members" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"from" "country" NOT NULL,
	"area" text NOT NULL,
	"occupation" text NOT NULL,
	"instagram" text,
	"intent" "intent" NOT NULL,
	"about" text DEFAULT '' NOT NULL,
	"application_link" text,
	"status" "member_status" DEFAULT 'pending' NOT NULL,
	"vouched_by" text,
	"invite_code" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reviews" (
	"id" text PRIMARY KEY NOT NULL,
	"match_id" text,
	"author_id" text NOT NULL,
	"subject_id" text NOT NULL,
	"author_role" "review_role" NOT NULL,
	"area" text NOT NULL,
	"nights" integer NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "listings" ADD CONSTRAINT "listings_host_id_members_id_fk" FOREIGN KEY ("host_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matches" ADD CONSTRAINT "matches_listing_id_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "public"."listings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matches" ADD CONSTRAINT "matches_guest_id_members_id_fk" FOREIGN KEY ("guest_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matches" ADD CONSTRAINT "matches_host_id_members_id_fk" FOREIGN KEY ("host_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_match_id_matches_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_author_id_members_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_subject_id_members_id_fk" FOREIGN KEY ("subject_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "listings_host_idx" ON "listings" USING btree ("host_id");--> statement-breakpoint
CREATE INDEX "listings_area_idx" ON "listings" USING btree ("area");--> statement-breakpoint
CREATE INDEX "matches_guest_idx" ON "matches" USING btree ("guest_id");--> statement-breakpoint
CREATE INDEX "matches_host_idx" ON "matches" USING btree ("host_id");--> statement-breakpoint
CREATE INDEX "matches_status_idx" ON "matches" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "members_email_idx" ON "members" USING btree ("email");--> statement-breakpoint
CREATE UNIQUE INDEX "members_invite_code_idx" ON "members" USING btree ("invite_code");--> statement-breakpoint
CREATE INDEX "members_status_idx" ON "members" USING btree ("status");--> statement-breakpoint
CREATE INDEX "reviews_subject_idx" ON "reviews" USING btree ("subject_id");--> statement-breakpoint
CREATE UNIQUE INDEX "reviews_match_author_idx" ON "reviews" USING btree ("match_id","author_id");