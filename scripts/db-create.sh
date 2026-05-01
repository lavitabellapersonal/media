#!/usr/bin/env bash
# 创建 v0.2 数据库。幂等：已存在则跳过。
# 用法：bash scripts/db-create.sh

set -euo pipefail

# 加载 .env 里的 PG_BIN / PG_DB / PG_USER
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

# 只读需要的三个变量（避开 .env 里带空格/特殊字符的值，如 CRON 表达式）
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
CREATEDB="$PG_BIN/createdb"

if [ ! -x "$PSQL" ]; then
  echo "❌ 找不到 psql：$PSQL"
  echo "   请在 .env 里设置正确的 PG_BIN 目录，或修改本脚本"
  exit 1
fi

echo "🔍 检查 $PG_DB 是否已存在（connect as $PG_USER）..."
if "$PSQL" -U "$PG_USER" -lqt | cut -d\| -f1 | tr -d ' ' | grep -qx "$PG_DB"; then
  echo "ℹ️  数据库 $PG_DB 已存在，跳过创建"
else
  echo "🛠  创建数据库 $PG_DB..."
  "$CREATEDB" -U "$PG_USER" -E UTF8 "$PG_DB"
  echo "✅ $PG_DB 已创建"
fi

echo
echo "🔗 DATABASE_URL 预期：postgresql://$PG_USER@localhost:5432/$PG_DB?schema=public"
echo "   （确认 .env 里 DATABASE_URL 与此一致）"
