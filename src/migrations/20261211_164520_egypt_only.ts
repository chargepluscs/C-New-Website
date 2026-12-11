/** Stage 9, Egypt only: governorate/city on leads (old country kept as text), one WhatsApp number. */
import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_leads_governorate" AS ENUM('cairo', 'giza', 'alexandria', '10th-of-ramadan', '6th-of-october', 'sokhna-suez', 'other');
  ALTER TABLE "leads" ADD COLUMN "governorate" "enum_leads_governorate";
  ALTER TABLE "leads" ADD COLUMN "country_legacy" varchar;
  -- Keep the old country values (eg/sa/ae/other) as text on the lead.
  UPDATE "leads" SET "country_legacy" = "country"::text WHERE "country" IS NOT NULL;
  ALTER TABLE "leads" DROP COLUMN "country";
  ALTER TABLE "site_settings" DROP COLUMN "whatsapp_ksa";
  ALTER TABLE "site_settings" DROP COLUMN "whatsapp_uae";
  DROP TYPE "public"."enum_leads_country";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_leads_country" AS ENUM('eg', 'sa', 'ae', 'other');
  ALTER TABLE "leads" ADD COLUMN "country" "enum_leads_country";
  UPDATE "leads" SET "country" = "country_legacy"::"enum_leads_country"
    WHERE "country_legacy" IN ('eg', 'sa', 'ae', 'other');
  ALTER TABLE "site_settings" ADD COLUMN "whatsapp_ksa" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "whatsapp_uae" varchar;
  ALTER TABLE "leads" DROP COLUMN "governorate";
  ALTER TABLE "leads" DROP COLUMN "country_legacy";
  DROP TYPE "public"."enum_leads_governorate";`)
}
