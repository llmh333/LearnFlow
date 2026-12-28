#!/usr/bin/env bash
# Proves that the newest backup can really be restored: loads it into a throwaway Postgres
# container and counts the rows that matter. Never touches the production database.
# On the server, once a month and before any risky release:
#   /opt/learnflow/scripts/restore-check.sh
# or for one file:  restore-check.sh /opt/learnflow/backups/learnflow-<ts>.sql.gz
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-/opt/learnflow/backups}"
IMAGE="${POSTGRES_IMAGE:-postgres:17-alpine}"
MAX_AGE_HOURS="${MAX_AGE_HOURS:-26}"

file="${1:-}"
if [ -z "$file" ]; then
  # Timestamps in the names sort by age.
  file=$(find "$BACKUP_DIR" -maxdepth 1 -name 'learnflow-*.sql.gz' | sort | tail -n 1)
  if [ -z "$file" ]; then
    echo "ERROR: no backup in $BACKUP_DIR" >&2
    exit 1
  fi
  if [ -z "$(find "$file" -mmin "-$((MAX_AGE_HOURS * 60))")" ]; then
    echo "ERROR: newest backup is older than $MAX_AGE_HOURS hours: $file" >&2
    exit 1
  fi
fi
echo "Checking $file"

# No published port and no volume to keep: --rm -v leaves nothing behind.
container=$(docker run -d --rm -e POSTGRES_HOST_AUTH_METHOD=trust --network none "$IMAGE")
trap 'docker rm -f -v "$container" > /dev/null 2>&1 || true' EXIT

# The image starts a temporary server first, reachable by socket only; TCP means it is ready.
for _ in $(seq 1 60); do
  docker exec "$container" pg_isready -q -h 127.0.0.1 -U postgres && ready=1 && break
  sleep 1
done
if [ -z "${ready:-}" ]; then
  echo "ERROR: the test database did not start" >&2
  exit 1
fi

gunzip -c "$file" | docker exec -i "$container" psql -q -v ON_ERROR_STOP=1 -U postgres > /dev/null

count() {
  docker exec "$container" psql -At -v ON_ERROR_STOP=1 -U postgres -c "SELECT count(*) FROM $1"
}
for table in app_user lesson_progress srs_card review_log activity_log; do
  echo "  $table: $(count "$table") rows"
done
if [ "$(count app_user)" -eq 0 ] || [ "$(count lesson)" -eq 0 ]; then
  echo "ERROR: the restored database has no learners or no lessons" >&2
  exit 1
fi
echo "OK: the backup restores"
