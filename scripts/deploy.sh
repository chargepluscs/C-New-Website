#!/usr/bin/env bash
# Build locally and deploy the standalone bundle to a cPanel Node.js app.
# Usage: scripts/deploy.sh staging|production
set -euo pipefail

TARGET="${1:-}"
[[ "$TARGET" == "staging" || "$TARGET" == "production" ]] || { echo "usage: $0 staging|production" >&2; exit 1; }

cd "$(dirname "$0")/.."
ENV_FILE="deploy/${TARGET}.env"
[[ -f "$ENV_FILE" ]] || { echo "missing $ENV_FILE (copy deploy/${TARGET}.env.example)" >&2; exit 1; }
set -a; source "$ENV_FILE"; set +a
SSH_KEY="${SSH_KEY/#\~/$HOME}"
SSH="ssh -i $SSH_KEY -p ${SSH_PORT:-22} -o IdentitiesOnly=yes"

echo "▸ Building for $TARGET ($NEXT_PUBLIC_SERVER_URL)"
export NEXT_PUBLIC_SERVER_URL NEXT_PUBLIC_WHATSAPP_NUMBER SITE_INDEXABLE
rm -rf .next
npm run build

echo "▸ Assembling bundle"
BUNDLE=".deploy/$TARGET"
rm -rf "$BUNDLE" && mkdir -p "$BUNDLE/app" "$BUNDLE/tmp"
# Copy only what the server runs. Next's file tracing pulls the whole project into standalone/
# (laptop database and backups, media, test.env, deploy/, src, docs), which must never ship.
for item in server.js package.json .next node_modules; do
  cp -a ".next/standalone/$item" "$BUNDLE/app/"
done
rm -rf "$BUNDLE/app/.next/cache"
cp -a .next/static "$BUNDLE/app/.next/static"
cp -a public "$BUNDLE/app/public"
rm -f "$BUNDLE/app/.env"                     # runtime config comes from cPanel, never from the bundle
cp scripts/start.cjs "$BUNDLE/start.cjs"
cp scripts/backup-db.mjs "$BUNDLE/app/backup-db.mjs"   # uses the bundle's node_modules (daily cron)
printf '{ "name": "chargeplus-web", "private": true }\n' > "$BUNDLE/package.json"

# Last line of defence: refuse to ship databases, env files or keys.
LEAKS=$(find "$BUNDLE" \( -name '*.db' -o -name '*.db-wal' -o -name '*.db-shm' -o -name '.env*' -o -name '*.env' \
  -o -name '*.pem' -o -name 'id_*' \) -not -path '*/node_modules/*' -print)
if [[ -n "$LEAKS" ]]; then echo "✗ Refusing to deploy, sensitive files in bundle:" >&2; echo "$LEAKS" >&2; exit 1; fi

if [[ "${DRY_RUN:-}" == "1" ]]; then echo "✓ DRY_RUN: bundle ready in $BUNDLE (not uploaded)"; exit 0; fi

# No SSH on the account: PACKAGE=1 writes a tar.gz laid out from the cPanel home folder, to upload
# and extract through cPanel (File Manager or the cPanel API). Private folders ship at mode 0700.
if [[ "${PACKAGE:-}" == "1" ]]; then
  STAGE=".deploy/package-$TARGET"
  rm -rf "$STAGE" && mkdir -p "$STAGE"
  cp -a "$BUNDLE" "$STAGE/$REMOTE_APP_ROOT"
  mkdir -p "$STAGE/chargeplus-data" "$STAGE/chargeplus-media/$TARGET" "$STAGE/chargeplus-backups/$TARGET"
  chmod 700 "$STAGE/chargeplus-data" "$STAGE/chargeplus-media" "$STAGE/chargeplus-media/$TARGET" \
    "$STAGE/chargeplus-backups" "$STAGE/chargeplus-backups/$TARGET"
  chmod 750 "$STAGE/$REMOTE_APP_ROOT"
  touch "$STAGE/$REMOTE_APP_ROOT/tmp/restart.txt"
  OUT=".deploy/chargeplus-$TARGET-$(date +%Y%m%d-%H%M).tar.gz"
  # Name the top folders, never ".": a "./" entry would chmod the cPanel home folder on extract.
  tar -C "$STAGE" --owner=0 --group=0 -czf "$OUT" "$REMOTE_APP_ROOT" chargeplus-data chargeplus-media chargeplus-backups
  rm -rf "$STAGE"
  echo "✓ PACKAGE: $OUT ($(du -h "$OUT" | cut -f1)). Upload to the home folder and extract there."
  exit 0
fi

echo "▸ Uploading to $SSH_USER@$SSH_HOST:$REMOTE_APP_ROOT"
# Leading "/" anchors excludes to the app root: protects cPanel's own node_modules symlink,
# Passenger's tmp/ and logs, without skipping app/node_modules.
rsync -az --delete --exclude '/node_modules' --exclude '/tmp/' --exclude '/.htaccess' --exclude '/*.log' \
  -e "$SSH" "$BUNDLE/" "$SSH_USER@$SSH_HOST:$REMOTE_APP_ROOT/"

echo "▸ Restarting app"
$SSH "$SSH_USER@$SSH_HOST" "mkdir -p '$REMOTE_APP_ROOT/tmp' && touch '$REMOTE_APP_ROOT/tmp/restart.txt'"

echo "▸ Health check"
sleep 3
for i in 1 2 3 4 5 6 7 8 9 10; do
  if curl -fsS "$NEXT_PUBLIC_SERVER_URL/healthz"; then echo; echo "✓ Deployed $TARGET"; exit 0; fi
  sleep 3
done
echo "✗ Health check failed — check cPanel > Setup Node.js App logs (stderr.log in the app root)" >&2
exit 1
