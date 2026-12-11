import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_leads_pain_points" AS ENUM('slow-network', 'breakdowns', 'backups', 'security', 'email', 'no-docs', 'slow-support', 'new-office', 'cost', 'other');
  CREATE TYPE "public"."enum_leads_industry" AS ENUM('manufacturing', 'medical', 'call-center', 'contracting', 'trading', 'other');
  CREATE TYPE "public"."enum_leads_sites" AS ENUM('1', '2-3', '4-10', '10+');
  CREATE TYPE "public"."enum_leads_it_support" AS ENUM('none', 'in-house', 'outside', 'mix');
  CREATE TYPE "public"."enum_leads_devices" AS ENUM('1-10', '11-25', '26-50', '51-100', '100+');
  CREATE TYPE "public"."enum_leads_servers" AS ENUM('yes', 'no', 'not-sure');
  CREATE TYPE "public"."enum_leads_preferred_contact" AS ENUM('whatsapp', 'call', 'email');
  CREATE TYPE "public"."enum_leads_best_time" AS ENUM('morning', 'afternoon');
  CREATE TYPE "public"."enum_leads_visit_type" AS ENUM('on-site', 'remote', 'either');
  CREATE TABLE "leads_pain_points" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_leads_pain_points",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  ALTER TABLE "leads" ADD COLUMN "job_title" varchar;
  ALTER TABLE "leads" ADD COLUMN "industry" "enum_leads_industry";
  ALTER TABLE "leads" ADD COLUMN "sites" "enum_leads_sites";
  ALTER TABLE "leads" ADD COLUMN "it_support" "enum_leads_it_support";
  ALTER TABLE "leads" ADD COLUMN "devices" "enum_leads_devices";
  ALTER TABLE "leads" ADD COLUMN "servers" "enum_leads_servers";
  ALTER TABLE "leads" ADD COLUMN "preferred_contact" "enum_leads_preferred_contact";
  ALTER TABLE "leads" ADD COLUMN "best_time" "enum_leads_best_time";
  ALTER TABLE "leads" ADD COLUMN "visit_type" "enum_leads_visit_type";
  ALTER TABLE "leads" ADD COLUMN "related_lead_id" integer;
  ALTER TABLE "site_settings" ADD COLUMN "form_recipients_assessment_auto_reply" boolean DEFAULT true;
  ALTER TABLE "leads_pain_points" ADD CONSTRAINT "leads_pain_points_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."leads"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "leads_pain_points_order_idx" ON "leads_pain_points" USING btree ("order");
  CREATE INDEX "leads_pain_points_parent_idx" ON "leads_pain_points" USING btree ("parent_id");
  ALTER TABLE "leads" ADD CONSTRAINT "leads_related_lead_id_leads_id_fk" FOREIGN KEY ("related_lead_id") REFERENCES "public"."leads"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "leads_related_lead_idx" ON "leads" USING btree ("related_lead_id");
  ALTER TABLE "leads" DROP COLUMN "pain_points";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "leads_pain_points" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "leads_pain_points" CASCADE;
  ALTER TABLE "leads" DROP CONSTRAINT "leads_related_lead_id_leads_id_fk";
  
  DROP INDEX "leads_related_lead_idx";
  ALTER TABLE "leads" ADD COLUMN "pain_points" varchar;
  ALTER TABLE "leads" DROP COLUMN "job_title";
  ALTER TABLE "leads" DROP COLUMN "industry";
  ALTER TABLE "leads" DROP COLUMN "sites";
  ALTER TABLE "leads" DROP COLUMN "it_support";
  ALTER TABLE "leads" DROP COLUMN "devices";
  ALTER TABLE "leads" DROP COLUMN "servers";
  ALTER TABLE "leads" DROP COLUMN "preferred_contact";
  ALTER TABLE "leads" DROP COLUMN "best_time";
  ALTER TABLE "leads" DROP COLUMN "visit_type";
  ALTER TABLE "leads" DROP COLUMN "related_lead_id";
  ALTER TABLE "site_settings" DROP COLUMN "form_recipients_assessment_auto_reply";
  DROP TYPE "public"."enum_leads_pain_points";
  DROP TYPE "public"."enum_leads_industry";
  DROP TYPE "public"."enum_leads_sites";
  DROP TYPE "public"."enum_leads_it_support";
  DROP TYPE "public"."enum_leads_devices";
  DROP TYPE "public"."enum_leads_servers";
  DROP TYPE "public"."enum_leads_preferred_contact";
  DROP TYPE "public"."enum_leads_best_time";
  DROP TYPE "public"."enum_leads_visit_type";`)
}
