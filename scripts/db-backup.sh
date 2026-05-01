#!/usr/bin/env bash
# 备份 v0.2 数据库到 backups/YYYY-MM-DD_HHMMSS.sql
# 用法：bash scripts/db-backup.sh

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

read_env() {
  local key="$1"
  if [ -f "$ROOT_DIR/.env" ]; then
    grep -E "^${key}=" "$ROOT_DIR/.env" | head -1 | cut -d= -f2-
  fi
}
PG_BIN="$(read_env PG_BIN)"
PG_DB="$(read_env PG_DB)"
PG_USER="$(read_env PG_USER)"

PG_BIN="${PG_BIN:-/usr/local/Cellar/postgresql@18/18.2/bin}"
PG_DB="${PG_DB:-xhs_v2}"
PG_USER="${PG_USER:-$(whoami)}"

PG_DUMP="$PG_BIN/pg_dump"

if [ ! -x "$PG_DUMP" ]; then
  echo "❌ 找不到 pg_dump：$PG_DUMP"
  exit 1
fi

BACKUP_DIR="$ROOT_DIR/backups"
mkdir -p "$BACKUP_DIR"

STAMP=$(date +"%Y-%m-%d_%H%M%S")
FILE="$BACKUP_DIR/${PG_DB}_${STAMP}.sql"

echo "📦 pg_dump → $FILE"
"$PG_DUMP" -U "$PG_USER" -d "$PG_DB" -F p -f "$FILE"

SIZE=$(wc -c < "$FILE" | tr -d ' ')
echo "✅ 备份完成，大小：$SIZE 字节"

# 保留最近 10 份备份
cd "$BACKUP_DIR"
ls -1t "${PG_DB}_"*.sql 2>/dev/null | tail -n +11 | while read -r old; do
  echo "🗑️  删除旧备份：$old"
  rm -f "$old"
done
