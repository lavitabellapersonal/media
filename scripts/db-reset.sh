#!/usr/bin/env bash
# 重置 v0.2 数据库：drop + create + prisma migrate dev
# 用法：bash scripts/db-reset.sh [--yes]
# ⚠️ 所有数据丢失，操作前会让你确认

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

if [ ! -x "$PSQL" ]; then
  echo "❌ 找不到 psql：$PSQL"
  exit 1
fi

if [ "${1:-}" != "--yes" ]; then
  echo "⚠️  即将 DROP 数据库 $PG_DB，所有数据会丢失！"
  read -r -p "确认？输入 yes 继续：" CONFIRM
  if [ "$CONFIRM" != "yes" ]; then
    echo "已取消"
    exit 0
  fi
fi

echo "🧹 drop $PG_DB（如存在）..."
"$DROPDB" -U "$PG_USER" --if-exists "$PG_DB"

echo "🛠  create $PG_DB..."
"$PG_BIN/createdb" -U "$PG_USER" -E UTF8 "$PG_DB"

echo "🚀 跑 Prisma migrate..."
cd "$ROOT_DIR"
npx prisma migrate dev --name init --skip-seed

echo "✅ $PG_DB 已重置，schema 已应用"
