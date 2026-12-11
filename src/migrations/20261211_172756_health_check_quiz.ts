import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_leads_quiz_band" AS ENUM('strong', 'steady', 'at-risk', 'attention');
  ALTER TABLE "leads" ADD COLUMN "quiz_band" "enum_leads_quiz_band";
  ALTER TABLE "leads" ADD COLUMN "quiz_version" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "leads" DROP COLUMN "quiz_band";
  ALTER TABLE "leads" DROP COLUMN "quiz_version";
  DROP TYPE "public"."enum_leads_quiz_band";`)
}
