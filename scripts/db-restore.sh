#!/usr/bin/env bash
# 从 backups/seed.sql 恢复数据库（新环境首次拉代码后跑）
# 用法：bash scripts/db-restore.sh            # 从 seed.sql 恢复
#       bash scripts/db-restore.sh <path.sql> # 从指定 sql 文件恢复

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

PSQL="$PG_BIN/psql"
DROPDB="$PG_BIN/dropdb"
CREATEDB="$PG_BIN/createdb"

if [ ! -x "$PSQL" ]; then
  echo "❌ 找不到 psql: $PSQL"
  echo "   请先装 PostgreSQL 18（brew install postgresql@18），并在 .env 里设 PG_BIN"
  exit 1
fi

SQL_FILE="${1:-$ROOT_DIR/backups/seed.sql}"
if [ ! -f "$SQL_FILE" ]; then
  echo "❌ SQL 文件不存在: $SQL_FILE"
  exit 1
fi

echo "⚠️  即将清空并重建数据库 $PG_DB，然后从 $SQL_FILE 恢复"
echo "    (如果你有本地数据，先 bash scripts/db-backup.sh)"
read -r -p "继续？[y/N] " yn
case "$yn" in
  [yY]*) ;;
  *) echo "已取消"; exit 0 ;;
esac

echo "📦 dropdb $PG_DB (ignore error if not exists)..."
"$DROPDB" -U "$PG_USER" --if-exists "$PG_DB" || true
echo "📦 createdb $PG_DB..."
"$CREATEDB" -U "$PG_USER" "$PG_DB"
echo "📦 psql < $SQL_FILE..."
"$PSQL" -U "$PG_USER" -d "$PG_DB" -f "$SQL_FILE" > /tmp/xhs-restore.log 2>&1
TAIL=$(tail -5 /tmp/xhs-restore.log)
echo "$TAIL"
echo "✅ 恢复完成。现在可以 npx prisma generate && npm run dev"
echo
echo "初始登录：用户名 weiqi / 密码 123456（如果 seed.sql 含 weiqi）"
