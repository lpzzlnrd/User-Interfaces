DROP INDEX "fonts_single_active_idx";--> statement-breakpoint
DROP INDEX "fonts_created_at_idx";--> statement-breakpoint
DROP INDEX "gallery_images_position_idx";--> statement-breakpoint
DROP INDEX "units_position_idx";--> statement-breakpoint
ALTER TABLE "fonts" ADD COLUMN "course_id" smallint DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "fonts" ADD COLUMN "created_by" integer;--> statement-breakpoint
ALTER TABLE "gallery_images" ADD COLUMN "course_id" smallint DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "gallery_images" ADD COLUMN "created_by" integer;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN "course_id" smallint DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "units" ADD COLUMN "course_id" smallint DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "fonts" ADD CONSTRAINT "fonts_course_id_course_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."course"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fonts" ADD CONSTRAINT "fonts_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gallery_images" ADD CONSTRAINT "gallery_images_course_id_course_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."course"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gallery_images" ADD CONSTRAINT "gallery_images_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "site_settings" ADD CONSTRAINT "site_settings_course_id_course_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."course"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "units" ADD CONSTRAINT "units_course_id_course_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."course"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "fonts_active_per_course_idx" ON "fonts" USING btree ("course_id") WHERE is_active;--> statement-breakpoint
CREATE INDEX "fonts_course_id_created_at_idx" ON "fonts" USING btree ("course_id","created_at");--> statement-breakpoint
CREATE INDEX "fonts_created_by_idx" ON "fonts" USING btree ("created_by");--> statement-breakpoint
CREATE INDEX "gallery_images_course_id_position_idx" ON "gallery_images" USING btree ("course_id","position");--> statement-breakpoint
CREATE INDEX "gallery_images_created_by_idx" ON "gallery_images" USING btree ("created_by");--> statement-breakpoint
CREATE INDEX "units_course_id_position_idx" ON "units" USING btree ("course_id","position");--> statement-breakpoint
ALTER TABLE "site_settings" ADD CONSTRAINT "site_settings_course_id_key" UNIQUE("course_id");