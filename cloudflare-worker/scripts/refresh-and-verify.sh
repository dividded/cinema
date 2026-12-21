#!/usr/bin/env bash
# Triggers a refresh on a deployed worker and verifies it serves fresh data.
# Usage: scripts/refresh-and-verify.sh https://cinema-api.example.workers.dev
set -euo pipefail

base="${1:-${WORKER_URL:-}}"
[[ -n "$base" ]] || { echo "usage: $0 <worker-base-url> (or set WORKER_URL)"; exit 2; }
base="${base%/}"
body="$(mktemp)"

echo "Triggering refresh on $base ..."
status="$(curl -sS -o "$body" -w '%{http_code}' -X POST --max-time 360 "$base/api/refresh")"
cat "$body"; echo
case "$status" in
  200) echo "Refresh succeeded." ;;
  429) echo "Refreshed recently; verifying existing data." ;;
  *)   echo "Refresh failed with HTTP $status"; exit 1 ;;
esac

"$(dirname "$0")/verify-health.sh" "$base"
