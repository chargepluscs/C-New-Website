import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_header_nav_items_submenu" ADD VALUE 'products' BEFORE 'industries';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "header_nav_items" ALTER COLUMN "submenu" SET DATA TYPE text;
  ALTER TABLE "header_nav_items" ALTER COLUMN "submenu" SET DEFAULT 'none'::text;
  DROP TYPE "public"."enum_header_nav_items_submenu";
  CREATE TYPE "public"."enum_header_nav_items_submenu" AS ENUM('none', 'services', 'industries');
  ALTER TABLE "header_nav_items" ALTER COLUMN "submenu" SET DEFAULT 'none'::"public"."enum_header_nav_items_submenu";
  ALTER TABLE "header_nav_items" ALTER COLUMN "submenu" SET DATA TYPE "public"."enum_header_nav_items_submenu" USING "submenu"::"public"."enum_header_nav_items_submenu";`)
}
