#!/usr/bin/env bash
# Dumps the production Postgres container to a timestamped, gzip-compressed file.
# Run on the server via cron (crontab -e):
#   0 3 * * * /opt/learnflow/scripts/backup.sh >> /var/log/learnflow-backup.log 2>&1
# Off-site copy (D38): set RCLONE_REMOTE (e.g. "b2:learnflow-backups") and configure that remote
# with `rclone config`; every dump is then also copied there and old copies pruned the same way.
set -euo pipefail

CONTAINER="${POSTGRES_CONTAINER:-learnflow-postgres}"
DB="${POSTGRES_DB:-learnflow}"
DB_USER="${POSTGRES_USER:-learnflow}"
BACKUP_DIR="${BACKUP_DIR:-/opt/learnflow/backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
RCLONE_REMOTE="${RCLONE_REMOTE:-}"

mkdir -p "$BACKUP_DIR"
timestamp=$(date -u +%Y%m%dT%H%M%SZ)
out_file="$BACKUP_DIR/learnflow-$timestamp.sql.gz"

docker exec "$CONTAINER" pg_dump -U "$DB_USER" "$DB" | gzip > "$out_file"
echo "Backup written to $out_file"

find "$BACKUP_DIR" -name 'learnflow-*.sql.gz' -mtime "+$RETENTION_DAYS" -delete

if [ -n "$RCLONE_REMOTE" ]; then
  rclone copy "$out_file" "$RCLONE_REMOTE"
  rclone delete "$RCLONE_REMOTE" --min-age "${RETENTION_DAYS}d" --include 'learnflow-*.sql.gz'
  echo "Copied to $RCLONE_REMOTE"
fi
