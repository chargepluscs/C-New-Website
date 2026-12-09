import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_product_categories_spec_template_type" AS ENUM('text', 'number', 'boolean', 'choice');
  CREATE TABLE "product_categories_spec_template_options" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"value" varchar
  );
  
  CREATE TABLE "product_categories_spec_template_options_locales" (
  	"label" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "product_categories_spec_template" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"type" "enum_product_categories_spec_template_type" DEFAULT 'text' NOT NULL,
  	"required" boolean,
  	"filterable" boolean
  );
  
  CREATE TABLE "product_categories_spec_template_locales" (
  	"label" varchar NOT NULL,
  	"unit" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "brands" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"logo_id" integer,
  	"generate_slug" boolean DEFAULT true,
  	"slug" varchar NOT NULL,
  	"order" numeric DEFAULT 100,
  	"is_placeholder" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "products_specs_locales" ALTER COLUMN "label" DROP NOT NULL;
  ALTER TABLE "products_specs_locales" ALTER COLUMN "value" DROP NOT NULL;
  ALTER TABLE "products_specs" ADD COLUMN "key" varchar;
  ALTER TABLE "products" ADD COLUMN "brand_id" integer;
  ALTER TABLE "product_categories" ADD COLUMN "parent_id" integer;
  ALTER TABLE "product_categories" ADD COLUMN "cover_image_id" integer;
  ALTER TABLE "product_categories" ADD COLUMN "show_on_site" boolean DEFAULT true;
  ALTER TABLE "product_categories_locales" ADD COLUMN "full_title" varchar;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "brands_id" integer;
  ALTER TABLE "product_categories_spec_template_options" ADD CONSTRAINT "product_categories_spec_template_options_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."product_categories_spec_template"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "product_categories_spec_template_options_locales" ADD CONSTRAINT "product_categories_spec_template_options_locales_parent_i_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."product_categories_spec_template_options"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "product_categories_spec_template" ADD CONSTRAINT "product_categories_spec_template_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."product_categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "product_categories_spec_template_locales" ADD CONSTRAINT "product_categories_spec_template_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."product_categories_spec_template"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "brands" ADD CONSTRAINT "brands_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "product_categories_spec_template_options_order_idx" ON "product_categories_spec_template_options" USING btree ("_order");
  CREATE INDEX "product_categories_spec_template_options_parent_id_idx" ON "product_categories_spec_template_options" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "product_categories_spec_template_options_locales_locale_pare" ON "product_categories_spec_template_options_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "product_categories_spec_template_options_locales_parent__idx" ON "product_categories_spec_template_options_locales" USING btree ("_parent_id");
  CREATE INDEX "product_categories_spec_template_order_idx" ON "product_categories_spec_template" USING btree ("_order");
  CREATE INDEX "product_categories_spec_template_parent_id_idx" ON "product_categories_spec_template" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "product_categories_spec_template_locales_locale_parent_id_un" ON "product_categories_spec_template_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "product_categories_spec_template_locales_parent_id_idx" ON "product_categories_spec_template_locales" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "brands_name_idx" ON "brands" USING btree ("name");
  CREATE INDEX "brands_logo_idx" ON "brands" USING btree ("logo_id");
  CREATE UNIQUE INDEX "brands_slug_idx" ON "brands" USING btree ("slug");
  CREATE INDEX "brands_updated_at_idx" ON "brands" USING btree ("updated_at");
  CREATE INDEX "brands_created_at_idx" ON "brands" USING btree ("created_at");
  ALTER TABLE "products" ADD CONSTRAINT "products_brand_id_brands_id_fk" FOREIGN KEY ("brand_id") REFERENCES "public"."brands"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "product_categories" ADD CONSTRAINT "product_categories_parent_id_product_categories_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."product_categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "product_categories" ADD CONSTRAINT "product_categories_cover_image_id_media_id_fk" FOREIGN KEY ("cover_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_brands_fk" FOREIGN KEY ("brands_id") REFERENCES "public"."brands"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "products_brand_idx" ON "products" USING btree ("brand_id");
  CREATE INDEX "product_categories_parent_idx" ON "product_categories" USING btree ("parent_id");
  CREATE INDEX "product_categories_cover_image_idx" ON "product_categories" USING btree ("cover_image_id");
  CREATE INDEX "payload_locked_documents_rels_brands_id_idx" ON "payload_locked_documents_rels" USING btree ("brands_id");
  -- Existing brand text becomes Brands records (one per distinct name, case-insensitive).
  INSERT INTO "brands" ("name", "slug", "is_placeholder")
    SELECT DISTINCT ON (lower(trim("brand"))) trim("brand"),
      coalesce(nullif(trim(both '-' from regexp_replace(lower(trim("brand")), '[^a-z0-9]+', '-', 'g')), ''), 'brand-' || md5(trim("brand"))),
      false
    FROM "products" WHERE coalesce(trim("brand"), '') <> ''
    ORDER BY lower(trim("brand")), "id";
  UPDATE "products" p SET "brand_id" = b."id" FROM "brands" b WHERE lower(trim(p."brand")) = lower(b."name");
  -- Existing categories are main categories: their full title is their title.
  UPDATE "product_categories_locales" SET "full_title" = "title";
  ALTER TABLE "products" DROP COLUMN "brand";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "products" ADD COLUMN "brand" varchar;
  UPDATE "products" p SET "brand" = b."name" FROM "brands" b WHERE p."brand_id" = b."id";
   ALTER TABLE "product_categories_spec_template_options" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "product_categories_spec_template_options_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "product_categories_spec_template" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "product_categories_spec_template_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "brands" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "product_categories_spec_template_options" CASCADE;
  DROP TABLE "product_categories_spec_template_options_locales" CASCADE;
  DROP TABLE "product_categories_spec_template" CASCADE;
  DROP TABLE "product_categories_spec_template_locales" CASCADE;
  DROP TABLE "brands" CASCADE;
  ALTER TABLE "products" DROP CONSTRAINT IF EXISTS "products_brand_id_brands_id_fk";
  
  ALTER TABLE "product_categories" DROP CONSTRAINT IF EXISTS "product_categories_parent_id_product_categories_id_fk";
  
  ALTER TABLE "product_categories" DROP CONSTRAINT IF EXISTS "product_categories_cover_image_id_media_id_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_brands_fk";
  
  DROP INDEX IF EXISTS "products_brand_idx";
  DROP INDEX IF EXISTS "product_categories_parent_idx";
  DROP INDEX IF EXISTS "product_categories_cover_image_idx";
  DROP INDEX IF EXISTS "payload_locked_documents_rels_brands_id_idx";
  ALTER TABLE "products_specs_locales" ALTER COLUMN "label" SET NOT NULL;
  ALTER TABLE "products_specs_locales" ALTER COLUMN "value" SET NOT NULL;
  ALTER TABLE "products_specs" DROP COLUMN "key";
  ALTER TABLE "products" DROP COLUMN "brand_id";
  ALTER TABLE "product_categories" DROP COLUMN "parent_id";
  ALTER TABLE "product_categories" DROP COLUMN "cover_image_id";
  ALTER TABLE "product_categories" DROP COLUMN "show_on_site";
  ALTER TABLE "product_categories_locales" DROP COLUMN "full_title";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "brands_id";
  DROP TYPE "public"."enum_product_categories_spec_template_type";`)
}
