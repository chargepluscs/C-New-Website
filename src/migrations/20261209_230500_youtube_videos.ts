import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "pages_blocks_videos" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"block_name" varchar
  );
  
  CREATE TABLE "pages_blocks_videos_locales" (
  	"eyebrow" varchar,
  	"lead" varchar,
  	"accent" varchar,
  	"lede" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "_pages_v_blocks_videos" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_videos_locales" (
  	"eyebrow" varchar,
  	"lead" varchar,
  	"accent" varchar,
  	"lede" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "videos" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"url" varchar NOT NULL,
  	"video_id" varchar,
  	"pinned" boolean DEFAULT true,
  	"published_at" timestamp(3) with time zone,
  	"generate_slug" boolean DEFAULT true,
  	"slug" varchar NOT NULL,
  	"order" numeric DEFAULT 100,
  	"is_placeholder" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "videos_locales" (
  	"title" varchar NOT NULL,
  	"description" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "videos_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"services_id" integer,
  	"industries_id" integer,
  	"case_studies_id" integer
  );
  
  CREATE TABLE "youtube_cache" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"channel_id" varchar,
  	"fetched_at" timestamp(3) with time zone,
  	"last_error" varchar,
  	"videos" jsonb,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "videos_id" integer;
  ALTER TABLE "site_settings" ADD COLUMN "youtube_channel_url" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "youtube_channel_id" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "youtube_enabled" boolean DEFAULT false;
  ALTER TABLE "site_settings" ADD COLUMN "youtube_home_count" numeric DEFAULT 3;
  ALTER TABLE "pages_blocks_videos" ADD CONSTRAINT "pages_blocks_videos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_videos_locales" ADD CONSTRAINT "pages_blocks_videos_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_videos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_videos" ADD CONSTRAINT "_pages_v_blocks_videos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_videos_locales" ADD CONSTRAINT "_pages_v_blocks_videos_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_videos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "videos_locales" ADD CONSTRAINT "videos_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."videos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "videos_rels" ADD CONSTRAINT "videos_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."videos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "videos_rels" ADD CONSTRAINT "videos_rels_services_fk" FOREIGN KEY ("services_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "videos_rels" ADD CONSTRAINT "videos_rels_industries_fk" FOREIGN KEY ("industries_id") REFERENCES "public"."industries"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "videos_rels" ADD CONSTRAINT "videos_rels_case_studies_fk" FOREIGN KEY ("case_studies_id") REFERENCES "public"."case_studies"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "pages_blocks_videos_order_idx" ON "pages_blocks_videos" USING btree ("_order");
  CREATE INDEX "pages_blocks_videos_parent_id_idx" ON "pages_blocks_videos" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_videos_path_idx" ON "pages_blocks_videos" USING btree ("_path");
  CREATE UNIQUE INDEX "pages_blocks_videos_locales_locale_parent_id_unique" ON "pages_blocks_videos_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "pages_blocks_videos_locales_parent_id_idx" ON "pages_blocks_videos_locales" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_videos_order_idx" ON "_pages_v_blocks_videos" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_videos_parent_id_idx" ON "_pages_v_blocks_videos" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_videos_path_idx" ON "_pages_v_blocks_videos" USING btree ("_path");
  CREATE UNIQUE INDEX "_pages_v_blocks_videos_locales_locale_parent_id_unique" ON "_pages_v_blocks_videos_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_pages_v_blocks_videos_locales_parent_id_idx" ON "_pages_v_blocks_videos_locales" USING btree ("_parent_id");
  CREATE INDEX "videos_video_id_idx" ON "videos" USING btree ("video_id");
  CREATE UNIQUE INDEX "videos_slug_idx" ON "videos" USING btree ("slug");
  CREATE INDEX "videos_updated_at_idx" ON "videos" USING btree ("updated_at");
  CREATE INDEX "videos_created_at_idx" ON "videos" USING btree ("created_at");
  CREATE UNIQUE INDEX "videos_locales_locale_parent_id_unique" ON "videos_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "videos_locales_parent_id_idx" ON "videos_locales" USING btree ("_parent_id");
  CREATE INDEX "videos_rels_order_idx" ON "videos_rels" USING btree ("order");
  CREATE INDEX "videos_rels_parent_idx" ON "videos_rels" USING btree ("parent_id");
  CREATE INDEX "videos_rels_path_idx" ON "videos_rels" USING btree ("path");
  CREATE INDEX "videos_rels_services_id_idx" ON "videos_rels" USING btree ("services_id");
  CREATE INDEX "videos_rels_industries_id_idx" ON "videos_rels" USING btree ("industries_id");
  CREATE INDEX "videos_rels_case_studies_id_idx" ON "videos_rels" USING btree ("case_studies_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_videos_fk" FOREIGN KEY ("videos_id") REFERENCES "public"."videos"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_videos_id_idx" ON "payload_locked_documents_rels" USING btree ("videos_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages_blocks_videos" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "pages_blocks_videos_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_pages_v_blocks_videos" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_pages_v_blocks_videos_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "videos" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "videos_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "videos_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "youtube_cache" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "pages_blocks_videos" CASCADE;
  DROP TABLE "pages_blocks_videos_locales" CASCADE;
  DROP TABLE "_pages_v_blocks_videos" CASCADE;
  DROP TABLE "_pages_v_blocks_videos_locales" CASCADE;
  DROP TABLE "videos" CASCADE;
  DROP TABLE "videos_locales" CASCADE;
  DROP TABLE "videos_rels" CASCADE;
  DROP TABLE "youtube_cache" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_videos_fk";
  
  DROP INDEX IF EXISTS "payload_locked_documents_rels_videos_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "videos_id";
  ALTER TABLE "site_settings" DROP COLUMN "youtube_channel_url";
  ALTER TABLE "site_settings" DROP COLUMN "youtube_channel_id";
  ALTER TABLE "site_settings" DROP COLUMN "youtube_enabled";
  ALTER TABLE "site_settings" DROP COLUMN "youtube_home_count";`)
}
