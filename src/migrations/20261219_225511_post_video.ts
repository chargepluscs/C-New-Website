import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`posts\` ADD \`video_url\` text;`)
  await db.run(sql`ALTER TABLE \`posts\` ADD \`video_id\` text;`)
  await db.run(sql`ALTER TABLE \`_posts_v\` ADD \`version_video_url\` text;`)
  await db.run(sql`ALTER TABLE \`_posts_v\` ADD \`version_video_id\` text;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`posts\` DROP COLUMN \`video_url\`;`)
  await db.run(sql`ALTER TABLE \`posts\` DROP COLUMN \`video_id\`;`)
  await db.run(sql`ALTER TABLE \`_posts_v\` DROP COLUMN \`version_video_url\`;`)
  await db.run(sql`ALTER TABLE \`_posts_v\` DROP COLUMN \`version_video_id\`;`)
}
