import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_products_condition" AS ENUM('new', 'used', 'refurbished');
  ALTER TABLE "industries" ALTER COLUMN "icon" SET DEFAULT 'building';
  ALTER TABLE "products" ADD COLUMN "condition" "enum_products_condition" DEFAULT 'new' NOT NULL;
  ALTER TABLE "products_locales" ADD COLUMN "best_for" varchar;
  ALTER TABLE "product_categories_spec_template" ADD COLUMN "on_card" boolean;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "industries" ALTER COLUMN "icon" DROP DEFAULT;
  ALTER TABLE "products" DROP COLUMN "condition";
  ALTER TABLE "products_locales" DROP COLUMN "best_for";
  ALTER TABLE "product_categories_spec_template" DROP COLUMN "on_card";
  DROP TYPE "public"."enum_products_condition";`)
}
