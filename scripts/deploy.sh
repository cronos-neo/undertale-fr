#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
if [[ -f "$ROOT_DIR/.env" ]]; then
  set -a
  # shellcheck disable=SC1091
  source "$ROOT_DIR/.env"
  set +a
fi

: "${DEPLOY_HOST:?DEPLOY_HOST doit être défini dans .env}"
: "${DEPLOY_USER:=root}"
: "${DEPLOY_SSH_PORT:=22}"
: "${DEPLOY_WEB_DIR:?DEPLOY_WEB_DIR doit être défini dans .env}"

"$ROOT_DIR/scripts/build-web.sh"

echo "-> Deploying apps/web/build/ to ${DEPLOY_USER}@${DEPLOY_HOST}:${DEPLOY_WEB_DIR}"
rsync -avz --delete \
  --exclude 'downloads/' \
  --exclude 'studio/' \
  -e "ssh -p ${DEPLOY_SSH_PORT}" \
  "$ROOT_DIR/apps/web/build/" \
  "${DEPLOY_USER}@${DEPLOY_HOST}:${DEPLOY_WEB_DIR}/"

echo "-> Syncing versions.json & patcher binary into downloads/"
rsync -avz -e "ssh -p ${DEPLOY_SSH_PORT}" \
  "$ROOT_DIR/patches/versions.json" \
  "${DEPLOY_USER}@${DEPLOY_HOST}:${DEPLOY_WEB_DIR}/downloads/versions.json"
