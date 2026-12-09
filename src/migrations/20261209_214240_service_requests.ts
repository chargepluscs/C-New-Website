import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_leads_source" ADD VALUE 'service-request' BEFORE 'careers';
  CREATE TABLE "services_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"recipient_emails_id" integer
  );
  
  ALTER TABLE "leads" ADD COLUMN "service_id" integer;
  ALTER TABLE "services_rels" ADD CONSTRAINT "services_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "services_rels" ADD CONSTRAINT "services_rels_recipient_emails_fk" FOREIGN KEY ("recipient_emails_id") REFERENCES "public"."recipient_emails"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "services_rels_order_idx" ON "services_rels" USING btree ("order");
  CREATE INDEX "services_rels_parent_idx" ON "services_rels" USING btree ("parent_id");
  CREATE INDEX "services_rels_path_idx" ON "services_rels" USING btree ("path");
  CREATE INDEX "services_rels_recipient_emails_id_idx" ON "services_rels" USING btree ("recipient_emails_id");
  ALTER TABLE "leads" ADD CONSTRAINT "leads_service_id_services_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."services"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "leads_service_idx" ON "leads" USING btree ("service_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "services_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "services_rels" CASCADE;
  ALTER TABLE "leads" DROP CONSTRAINT "leads_service_id_services_id_fk";
  
  ALTER TABLE "leads" ALTER COLUMN "source" SET DATA TYPE text;
  DROP TYPE "public"."enum_leads_source";
  CREATE TYPE "public"."enum_leads_source" AS ENUM('assessment', 'quiz', 'guide', 'contact', 'careers', 'assistant');
  ALTER TABLE "leads" ALTER COLUMN "source" SET DATA TYPE "public"."enum_leads_source" USING "source"::"public"."enum_leads_source";
  DROP INDEX "leads_service_idx";
  ALTER TABLE "leads" DROP COLUMN "service_id";`)
}
