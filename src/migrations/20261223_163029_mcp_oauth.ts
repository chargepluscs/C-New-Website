import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE \`mcp_connections\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`app\` text NOT NULL,
  	\`user_id\` integer,
  	\`last_used_at\` text,
  	\`expires_at\` text NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`mcp_connections_user_idx\` ON \`mcp_connections\` (\`user_id\`);`)
  await db.run(sql`CREATE INDEX \`mcp_connections_expires_at_idx\` ON \`mcp_connections\` (\`expires_at\`);`)
  await db.run(sql`CREATE INDEX \`mcp_connections_updated_at_idx\` ON \`mcp_connections\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`mcp_connections_created_at_idx\` ON \`mcp_connections\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`mcp_oauth_grants\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`hash\` text NOT NULL,
  	\`kind\` text NOT NULL,
  	\`client_id\` text NOT NULL,
  	\`expires_at\` text NOT NULL,
  	\`used_at\` text,
  	\`connection_id\` integer,
  	\`user_id\` integer,
  	\`app\` text,
  	\`redirect_uri\` text,
  	\`code_challenge\` text,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`connection_id\`) REFERENCES \`mcp_connections\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`mcp_oauth_grants_hash_idx\` ON \`mcp_oauth_grants\` (\`hash\`);`)
  await db.run(sql`CREATE INDEX \`mcp_oauth_grants_expires_at_idx\` ON \`mcp_oauth_grants\` (\`expires_at\`);`)
  await db.run(sql`CREATE INDEX \`mcp_oauth_grants_connection_idx\` ON \`mcp_oauth_grants\` (\`connection_id\`);`)
  await db.run(sql`CREATE INDEX \`mcp_oauth_grants_user_idx\` ON \`mcp_oauth_grants\` (\`user_id\`);`)
  await db.run(sql`CREATE INDEX \`mcp_oauth_grants_updated_at_idx\` ON \`mcp_oauth_grants\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`mcp_oauth_grants_created_at_idx\` ON \`mcp_oauth_grants\` (\`created_at\`);`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE \`mcp_connections\`;`)
  await db.run(sql`DROP TABLE \`mcp_oauth_grants\`;`)
}
