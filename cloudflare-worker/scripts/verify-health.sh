#!/usr/bin/env bash
# Verifies (GET only) that a deployed worker serves fresh, complete data.
# Usage: scripts/verify-health.sh https://cinema-api.example.workers.dev
# Settings: MIN_DAYS_AHEAD (14), MAX_AGE_SECONDS (3600), FAIL_ON_MISSING_DATES (0), RETRIES (0).
set -euo pipefail

base="${1:-${WORKER_URL:-}}"
[[ -n "$base" ]] || { echo "usage: $0 <worker-base-url> (or set WORKER_URL)"; exit 2; }
base="${base%/}"

health="$(curl -fsS --max-time 30 --retry "${RETRIES:-0}" --retry-delay 30 --retry-all-errors "$base/api/health")"

printf '%s' "$health" | node -e '
  const meta = JSON.parse(require("fs").readFileSync(0, "utf8"));
  const minDaysAhead = Number(process.env.MIN_DAYS_AHEAD ?? 14);
  const maxAgeSeconds = Number(process.env.MAX_AGE_SECONDS ?? 3600);
  const ageSeconds = Math.round((Date.now() - Date.parse(meta.updatedAt)) / 1000);
  const minLastDate = new Date(Date.now() + minDaysAhead * 864e5).toISOString().slice(0, 10);

  console.log("Health:", JSON.stringify(meta));
  const fail = msg => { console.error(msg); process.exit(1); };
  if (!(meta.movieCount > 0)) fail("No movies stored");
  if (!(ageSeconds <= maxAgeSeconds)) fail(`Data is ${ageSeconds}s old (max ${maxAgeSeconds}s)`);
  if (!(meta.lastScreeningDate >= minLastDate)) fail(`Last screening ${meta.lastScreeningDate} is before ${minLastDate}`);
  if (process.env.FAIL_ON_MISSING_DATES === "1" && meta.missingDates?.length !== 0) {
    fail(`Dates with no data: ${meta.missingDates?.join(", ")}`);
  }
  console.log(`OK: ${meta.movieCount} movies, updated ${ageSeconds}s ago, screenings through ${meta.lastScreeningDate}.`);
'
