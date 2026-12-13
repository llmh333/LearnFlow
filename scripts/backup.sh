#!/usr/bin/env bash
# Dumps the production Postgres container to a timestamped, gzip-compressed file.
# Installed on the server by cron (crontab -e):
#   15 19 * * * /opt/learnflow/scripts/backup.sh >> /opt/learnflow/backups/backup.log 2>&1
# (19:15 UTC = 02:15 Asia/Ho_Chi_Minh, the quietest hour.)
# Off-site copy (D38): set RCLONE_REMOTE (e.g. "b2:learnflow-backups") and configure that remote
# with `rclone config`; every dump is then also copied there and old copies pruned the same way.
# Restore: gunzip -c learnflow-<ts>.sql.gz | docker exec -i learnflow-postgres \
#            sh -c 'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
set -euo pipefail

CONTAINER="${POSTGRES_CONTAINER:-learnflow-postgres}"
BACKUP_DIR="${BACKUP_DIR:-/opt/learnflow/backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
RCLONE_REMOTE="${RCLONE_REMOTE:-}"

mkdir -p "$BACKUP_DIR"
timestamp=$(date -u +%Y%m%dT%H%M%SZ)
out_file="$BACKUP_DIR/learnflow-$timestamp.sql.gz"
tmp_file="$out_file.partial"
trap 'rm -f "$tmp_file"' EXIT

# Database name and user come from the container's own environment, so cron needs no secrets.
docker exec "$CONTAINER" sh -c 'pg_dump --no-owner -U "$POSTGRES_USER" "$POSTGRES_DB"' \
  | gzip > "$tmp_file"

# A dump that is empty or cut short must never replace a good one.
gzip -t "$tmp_file"
if ! gunzip -c "$tmp_file" | tail -n 5 | grep -q 'PostgreSQL database dump complete'; then
  echo "$(date -u +%FT%TZ) ERROR: dump is incomplete, keeping previous backups" >&2
  exit 1
fi
mv "$tmp_file" "$out_file"
echo "$(date -u +%FT%TZ) Backup written to $out_file ($(du -h "$out_file" | cut -f1))"

find "$BACKUP_DIR" -name 'learnflow-*.sql.gz' -mtime "+$RETENTION_DAYS" -delete

if [ -n "$RCLONE_REMOTE" ]; then
  rclone copy "$out_file" "$RCLONE_REMOTE"
  rclone delete "$RCLONE_REMOTE" --min-age "${RETENTION_DAYS}d" --include 'learnflow-*.sql.gz'
  echo "$(date -u +%FT%TZ) Copied to $RCLONE_REMOTE"
fi
