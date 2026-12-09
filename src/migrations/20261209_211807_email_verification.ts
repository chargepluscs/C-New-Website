import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_recipient_emails_status" AS ENUM('pending', 'verified');
  CREATE TYPE "public"."enum_email_verifications_purpose" AS ENUM('form', 'recipient');
  CREATE TYPE "public"."enum_email_verifications_status" AS ENUM('pending', 'verified', 'cancelled');
  CREATE TABLE "recipient_emails_log" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"at" timestamp(3) with time zone,
  	"by" varchar,
  	"action" varchar
  );
  
  CREATE TABLE "recipient_emails" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"email" varchar NOT NULL,
  	"label" varchar,
  	"status" "enum_recipient_emails_status" DEFAULT 'pending',
  	"verified_by" varchar,
  	"verified_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "email_verifications" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"token" varchar NOT NULL,
  	"purpose" "enum_email_verifications_purpose" NOT NULL,
  	"email" varchar NOT NULL,
  	"code_hash" varchar NOT NULL,
  	"expires_at" timestamp(3) with time zone NOT NULL,
  	"last_sent_at" timestamp(3) with time zone NOT NULL,
  	"tries" numeric DEFAULT 0 NOT NULL,
  	"status" "enum_email_verifications_status" DEFAULT 'pending' NOT NULL,
  	"locale" varchar,
  	"form_id" varchar,
  	"pending" jsonb,
  	"recipient_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "site_settings_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"recipient_emails_id" integer
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "recipient_emails_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "email_verifications_id" integer;
  ALTER TABLE "recipient_emails_log" ADD CONSTRAINT "recipient_emails_log_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."recipient_emails"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "email_verifications" ADD CONSTRAINT "email_verifications_recipient_id_recipient_emails_id_fk" FOREIGN KEY ("recipient_id") REFERENCES "public"."recipient_emails"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "site_settings_rels" ADD CONSTRAINT "site_settings_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_settings_rels" ADD CONSTRAINT "site_settings_rels_recipient_emails_fk" FOREIGN KEY ("recipient_emails_id") REFERENCES "public"."recipient_emails"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "recipient_emails_log_order_idx" ON "recipient_emails_log" USING btree ("_order");
  CREATE INDEX "recipient_emails_log_parent_id_idx" ON "recipient_emails_log" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "recipient_emails_email_idx" ON "recipient_emails" USING btree ("email");
  CREATE INDEX "recipient_emails_status_idx" ON "recipient_emails" USING btree ("status");
  CREATE INDEX "recipient_emails_updated_at_idx" ON "recipient_emails" USING btree ("updated_at");
  CREATE INDEX "recipient_emails_created_at_idx" ON "recipient_emails" USING btree ("created_at");
  CREATE UNIQUE INDEX "email_verifications_token_idx" ON "email_verifications" USING btree ("token");
  CREATE INDEX "email_verifications_email_idx" ON "email_verifications" USING btree ("email");
  CREATE INDEX "email_verifications_status_idx" ON "email_verifications" USING btree ("status");
  CREATE INDEX "email_verifications_recipient_idx" ON "email_verifications" USING btree ("recipient_id");
  CREATE INDEX "email_verifications_updated_at_idx" ON "email_verifications" USING btree ("updated_at");
  CREATE INDEX "email_verifications_created_at_idx" ON "email_verifications" USING btree ("created_at");
  CREATE INDEX "site_settings_rels_order_idx" ON "site_settings_rels" USING btree ("order");
  CREATE INDEX "site_settings_rels_parent_idx" ON "site_settings_rels" USING btree ("parent_id");
  CREATE INDEX "site_settings_rels_path_idx" ON "site_settings_rels" USING btree ("path");
  CREATE INDEX "site_settings_rels_recipient_emails_id_idx" ON "site_settings_rels" USING btree ("recipient_emails_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_recipient_emails_fk" FOREIGN KEY ("recipient_emails_id") REFERENCES "public"."recipient_emails"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_email_verifications_fk" FOREIGN KEY ("email_verifications_id") REFERENCES "public"."email_verifications"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_recipient_emails_id_idx" ON "payload_locked_documents_rels" USING btree ("recipient_emails_id");
  CREATE INDEX "payload_locked_documents_rels_email_verifications_id_idx" ON "payload_locked_documents_rels" USING btree ("email_verifications_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "recipient_emails_log" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "recipient_emails" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "email_verifications" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "site_settings_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "recipient_emails_log" CASCADE;
  DROP TABLE "recipient_emails" CASCADE;
  DROP TABLE "email_verifications" CASCADE;
  DROP TABLE "site_settings_rels" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_recipient_emails_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_email_verifications_fk";
  
  DROP INDEX "payload_locked_documents_rels_recipient_emails_id_idx";
  DROP INDEX "payload_locked_documents_rels_email_verifications_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "recipient_emails_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "email_verifications_id";
  DROP TYPE "public"."enum_recipient_emails_status";
  DROP TYPE "public"."enum_email_verifications_purpose";
  DROP TYPE "public"."enum_email_verifications_status";`)
}
