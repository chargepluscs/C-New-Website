import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

import { applyPlans } from '../seed/plans-apply'

/**
 * Plans page (2026-12-20): monthly visits, user limit, critical response time, tier tagline and
 * "why step up" reasons on each plan, then the plan content and the rebuilt comparison table
 * from src/seed/plans-content.ts.
 */

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE \`plans_upgrade_reasons\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`plans\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`plans_upgrade_reasons_order_idx\` ON \`plans_upgrade_reasons\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`plans_upgrade_reasons_parent_id_idx\` ON \`plans_upgrade_reasons\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`plans_upgrade_reasons_locales\` (
  	\`text\` text NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`_locale\` text NOT NULL,
  	\`_parent_id\` text NOT NULL,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`plans_upgrade_reasons\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`plans_upgrade_reasons_locales_locale_parent_id_unique\` ON \`plans_upgrade_reasons_locales\` (\`_locale\`,\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`plans_upgrade_reasons_locales_parent_id_idx\` ON \`plans_upgrade_reasons_locales\` (\`_parent_id\`);`)
  await db.run(sql`ALTER TABLE \`plans\` ADD \`user_limit\` numeric;`)
  await db.run(sql`ALTER TABLE \`plans\` ADD \`scheduled_visits\` numeric;`)
  await db.run(sql`ALTER TABLE \`plans\` ADD \`on_call_visits\` numeric;`)
  await db.run(sql`ALTER TABLE \`plans\` ADD \`critical_response_minutes\` numeric;`)
  await db.run(sql`ALTER TABLE \`plans_locales\` ADD \`tagline\` text;`)

  await applyPlans(payload, req)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE \`plans_upgrade_reasons\`;`)
  await db.run(sql`DROP TABLE \`plans_upgrade_reasons_locales\`;`)
  await db.run(sql`ALTER TABLE \`plans\` DROP COLUMN \`user_limit\`;`)
  await db.run(sql`ALTER TABLE \`plans\` DROP COLUMN \`scheduled_visits\`;`)
  await db.run(sql`ALTER TABLE \`plans\` DROP COLUMN \`on_call_visits\`;`)
  await db.run(sql`ALTER TABLE \`plans\` DROP COLUMN \`critical_response_minutes\`;`)
  await db.run(sql`ALTER TABLE \`plans_locales\` DROP COLUMN \`tagline\`;`)
}
