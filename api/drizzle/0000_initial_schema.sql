CREATE TYPE "public"."user_role" AS ENUM('profesor', 'estudiante');--> statement-breakpoint
CREATE TABLE "course" (
	"id" smallint PRIMARY KEY DEFAULT 1 NOT NULL,
	"name" varchar(120) NOT NULL,
	"code" varchar(20) NOT NULL,
	"description" text NOT NULL,
	"professor_name" varchar(120) NOT NULL,
	"professor_email" varchar(160) NOT NULL,
	"schedule" varchar(160) NOT NULL,
	"banner_title" varchar(120) NOT NULL,
	"banner_subtitle" varchar(240) NOT NULL,
	"banner_image_path" text,
	"banner_overlay" smallint DEFAULT 35 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "course_single_row" CHECK (id = 1),
	CONSTRAINT "course_banner_overlay_range" CHECK (banner_overlay BETWEEN 0 AND 80)
);
--> statement-breakpoint
CREATE TABLE "fonts" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(60) NOT NULL,
	"family" varchar(40) GENERATED ALWAYS AS ('fuente-' || id::text) STORED NOT NULL,
	"file_path" text NOT NULL,
	"format" varchar(10) NOT NULL,
	"weight_range" varchar(16) DEFAULT '400' NOT NULL,
	"size_title" smallint NOT NULL,
	"size_subtitle" smallint NOT NULL,
	"size_paragraph" smallint NOT NULL,
	"is_active" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "fonts_family_key" UNIQUE("family"),
	CONSTRAINT "fonts_format_check" CHECK (format IN ('woff2', 'woff', 'truetype', 'opentype')),
	CONSTRAINT "fonts_size_title_range" CHECK (size_title BETWEEN 24 AND 96),
	CONSTRAINT "fonts_size_subtitle_range" CHECK (size_subtitle BETWEEN 14 AND 48),
	CONSTRAINT "fonts_size_paragraph_range" CHECK (size_paragraph BETWEEN 12 AND 28)
);
--> statement-breakpoint
CREATE TABLE "gallery_images" (
	"id" serial PRIMARY KEY NOT NULL,
	"image_path" text NOT NULL,
	"title" varchar(80) NOT NULL,
	"caption" varchar(240) DEFAULT '' NOT NULL,
	"position" smallint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "site_settings" (
	"id" smallint PRIMARY KEY DEFAULT 1 NOT NULL,
	"color_primary" char(7) DEFAULT '#4D5B23' NOT NULL,
	"color_secondary" char(7) DEFAULT '#A8482A' NOT NULL,
	"color_accent" char(7) DEFAULT '#D9A441' NOT NULL,
	"color_background" char(7) DEFAULT '#FAF6EE' NOT NULL,
	"color_text" char(7) DEFAULT '#2B2118' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "site_settings_single_row" CHECK (id = 1),
	CONSTRAINT "site_settings_color_primary_hex" CHECK (color_primary ~ '^#[0-9A-Fa-f]{6}$'),
	CONSTRAINT "site_settings_color_secondary_hex" CHECK (color_secondary ~ '^#[0-9A-Fa-f]{6}$'),
	CONSTRAINT "site_settings_color_accent_hex" CHECK (color_accent ~ '^#[0-9A-Fa-f]{6}$'),
	CONSTRAINT "site_settings_color_background_hex" CHECK (color_background ~ '^#[0-9A-Fa-f]{6}$'),
	CONSTRAINT "site_settings_color_text_hex" CHECK (color_text ~ '^#[0-9A-Fa-f]{6}$')
);
--> statement-breakpoint
CREATE TABLE "topics" (
	"id" serial PRIMARY KEY NOT NULL,
	"unit_id" integer NOT NULL,
	"title" varchar(160) NOT NULL,
	"description" text,
	"position" smallint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "units" (
	"id" serial PRIMARY KEY NOT NULL,
	"number" smallint NOT NULL,
	"title" varchar(120) NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"is_published" boolean DEFAULT true NOT NULL,
	"position" smallint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(80) NOT NULL,
	"email" varchar(160) NOT NULL,
	"password_hash" text NOT NULL,
	"role" "user_role" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_lowercase" CHECK (email = lower(email))
);
--> statement-breakpoint
ALTER TABLE "topics" ADD CONSTRAINT "topics_unit_id_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."units"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "fonts_single_active_idx" ON "fonts" USING btree ("is_active") WHERE is_active;--> statement-breakpoint
CREATE INDEX "fonts_created_at_idx" ON "fonts" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "gallery_images_position_idx" ON "gallery_images" USING btree ("position");--> statement-breakpoint
CREATE INDEX "topics_unit_id_position_idx" ON "topics" USING btree ("unit_id","position");--> statement-breakpoint
CREATE INDEX "units_position_idx" ON "units" USING btree ("position");--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_key" ON "users" USING btree ("email");