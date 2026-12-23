import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE \`promo_popup\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`enabled\` integer DEFAULT false,
  	\`image_id\` integer,
  	\`link_type\` text DEFAULT 'reference',
  	\`url\` text,
  	\`updated_at\` text,
  	\`created_at\` text,
  	FOREIGN KEY (\`image_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`promo_popup_image_idx\` ON \`promo_popup\` (\`image_id\`);`)
  await db.run(sql`CREATE TABLE \`promo_popup_locales\` (
  	\`badge\` text,
  	\`title\` text,
  	\`text\` text,
  	\`button_label\` text,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`_locale\` text NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`promo_popup\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`promo_popup_locales_locale_parent_id_unique\` ON \`promo_popup_locales\` (\`_locale\`,\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`promo_popup_locales_parent_id_idx\` ON \`promo_popup_locales\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`promo_popup_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`products_id\` integer,
  	\`product_categories_id\` integer,
  	\`services_id\` integer,
  	\`software_id\` integer,
  	\`pages_id\` integer,
  	\`posts_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`promo_popup\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`products_id\`) REFERENCES \`products\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`product_categories_id\`) REFERENCES \`product_categories\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`services_id\`) REFERENCES \`services\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`software_id\`) REFERENCES \`software\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`pages_id\`) REFERENCES \`pages\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`posts_id\`) REFERENCES \`posts\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`promo_popup_rels_order_idx\` ON \`promo_popup_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`promo_popup_rels_parent_idx\` ON \`promo_popup_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`promo_popup_rels_path_idx\` ON \`promo_popup_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`promo_popup_rels_products_id_idx\` ON \`promo_popup_rels\` (\`products_id\`);`)
  await db.run(sql`CREATE INDEX \`promo_popup_rels_product_categories_id_idx\` ON \`promo_popup_rels\` (\`product_categories_id\`);`)
  await db.run(sql`CREATE INDEX \`promo_popup_rels_services_id_idx\` ON \`promo_popup_rels\` (\`services_id\`);`)
  await db.run(sql`CREATE INDEX \`promo_popup_rels_software_id_idx\` ON \`promo_popup_rels\` (\`software_id\`);`)
  await db.run(sql`CREATE INDEX \`promo_popup_rels_pages_id_idx\` ON \`promo_popup_rels\` (\`pages_id\`);`)
  await db.run(sql`CREATE INDEX \`promo_popup_rels_posts_id_idx\` ON \`promo_popup_rels\` (\`posts_id\`);`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE \`promo_popup\`;`)
  await db.run(sql`DROP TABLE \`promo_popup_locales\`;`)
  await db.run(sql`DROP TABLE \`promo_popup_rels\`;`)
}
