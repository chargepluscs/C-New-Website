#!/usr/bin/env bash
# Old Laravel site → old-site.json, for the import in src/old-site/import.ts.
#
#   scripts/old-site/export.sh <dump.sql> [out.json]
#
# Loads the dump into a throwaway MariaDB container (removed afterwards) and writes the tables the
# import needs as one JSON file. The website itself never talks to MySQL/MariaDB.
# Needs Docker. Plan: docs/OLD_SITE_MIGRATION.md.
set -euo pipefail

DUMP=${1:?usage: export.sh <dump.sql> [out.json]}
OUT=${2:-old-site.json}
[ -f "$DUMP" ] || { echo "No such file: $DUMP" >&2; exit 1; }

NAME=chargeplus-oldsite-export-$$
PASS=export-$$-$RANDOM
cleanup() { docker rm -f "$NAME" >/dev/null 2>&1 || true; }
trap cleanup EXIT

echo "Starting MariaDB 10.11 ($NAME)…"
docker run -d --name "$NAME" -e MARIADB_ROOT_PASSWORD="$PASS" -e MARIADB_DATABASE=cms mariadb:10.11 >/dev/null
for _ in $(seq 1 60); do
  docker exec "$NAME" mariadb -uroot -p"$PASS" -e 'SELECT 1' cms >/dev/null 2>&1 && break
  sleep 1
done

echo "Loading $DUMP…"
docker exec -i "$NAME" mariadb -uroot -p"$PASS" cms < "$DUMP"

# One JSON object per row with every column, for each table. Column lists come from the dump
# itself, so a dump with extra columns still works.
TABLES="products product_images product_categories blogs blog_categories services portfolios"
SELECTS=""
for t in $TABLES; do
  cols=$(docker exec "$NAME" mariadb -uroot -p"$PASS" -N -B cms -e \
    "SELECT GROUP_CONCAT(CONCAT('''', COLUMN_NAME, ''', \`', COLUMN_NAME, '\`') ORDER BY ORDINAL_POSITION)
     FROM information_schema.COLUMNS WHERE TABLE_SCHEMA='cms' AND TABLE_NAME='$t'")
  [ -n "$cols" ] && [ "$cols" != "NULL" ] || { echo "Table $t is missing from the dump" >&2; exit 1; }
  SELECTS+="${SELECTS:+, }'$t', (SELECT COALESCE(JSON_ARRAYAGG(JSON_OBJECT($cols)), JSON_ARRAY()) FROM \`$t\`)"
done

echo "Writing $OUT…"
docker exec -i "$NAME" mariadb -uroot -p"$PASS" -N -B --raw cms > "$OUT" <<SQL
SET SESSION group_concat_max_len = 1073741824;
SELECT JSON_OBJECT('exportedAt', NOW(), $SELECTS);
SQL

node -e '
  const d = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"));
  for (const [k, v] of Object.entries(d)) if (Array.isArray(v)) console.log(`  ${k}: ${v.length} rows`);
' "$OUT"
echo "Done: $OUT"
