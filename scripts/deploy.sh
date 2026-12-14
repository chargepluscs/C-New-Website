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
cp -a .next/standalone/. "$BUNDLE/app/"
cp -a .next/static "$BUNDLE/app/.next/static"
cp -a public "$BUNDLE/app/public"
rm -f "$BUNDLE/app/.env"                     # runtime config comes from cPanel, never from the bundle
cp scripts/start.cjs "$BUNDLE/start.cjs"
cp scripts/backup-db.mjs "$BUNDLE/app/backup-db.mjs"   # uses the bundle's node_modules (daily cron)
printf '{ "name": "chargeplus-web", "private": true }\n' > "$BUNDLE/package.json"

if [[ "${DRY_RUN:-}" == "1" ]]; then echo "✓ DRY_RUN: bundle ready in $BUNDLE (not uploaded)"; exit 0; fi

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
