#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
WEB_DIR="$ROOT_DIR/apps/web"

cd "$WEB_DIR"
echo "-> Syncing downloads/versions.json from patches/versions.json"
mkdir -p static/downloads
cp "$ROOT_DIR/patches/versions.json" static/downloads/versions.json

echo "-> Running svelte-kit sync & svelte-check"
./node_modules/.bin/svelte-kit sync
./node_modules/.bin/svelte-check --tsconfig ./tsconfig.json

echo "-> Building static SSG site (apps/web/build)"
./node_modules/.bin/vite build

echo "Build size summary:"
du -sh build build/_app build/assets 2>/dev/null || du -sh build
