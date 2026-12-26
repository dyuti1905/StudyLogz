#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."
for js in site/*.js web/*.js ui/*.js; do node --check "$js"; done
node tests/timer.cjs
node tests/backup.cjs
node tests/sync.cjs
node tests/updates.cjs
