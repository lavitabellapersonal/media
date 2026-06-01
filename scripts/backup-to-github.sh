#!/usr/bin/env bash
# 备份数据库快照 → 提交进 GitHub 个人私有仓库 lavitabellapersonal/media
#
# 手动跑: bash scripts/backup-to-github.sh   或   npm run backup
# 定时跑: ~/Library/LaunchAgents/com.lavitabella.xhs-v3-backup.plist(每周日 04:00)
#
# 备份范围:代码(git push 顺带推未推的 commit)+ 数据库(pg_dump 纯 SQL → db-backups/)
# 不含:媒体素材(public/* 174MB)/ .env 密钥(永不进 git)

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$ROOT_DIR"

mkdir -p "$ROOT_DIR/backups" "$ROOT_DIR/db-backups"
LOG="$ROOT_DIR/backups/backup.log"

log() { echo "[$(date '+%F %T')] $*" | tee -a "$LOG"; }

read_env() { grep -E "^$1=" "$ROOT_DIR/.env" 2>/dev/null | head -1 | cut -d= -f2-; }
PG_DB="$(read_env PG_DB)"; PG_DB="${PG_DB:-xhs_v2}"

REPO_HTTPS="https://github.com/lavitabellapersonal/media.git"
SNAPSHOT="db-backups/${PG_DB}.sql"

log "===== backup start (PG_DB=$PG_DB) ====="

# 1) dump(复用既有脚本 · 本地保留最近 10 份 · 输出落 gitignored backups/)
bash "$ROOT_DIR/scripts/db-backup.sh" >> "$LOG" 2>&1
log "pg_dump 完成"

# 2) 取最新一份 dump → tracked 快照文件
LATEST="$(ls -1t "$ROOT_DIR"/backups/${PG_DB}_*.sql 2>/dev/null | head -1 || true)"
if [ -z "$LATEST" ]; then
  log "ERROR: 找不到 dump 文件(backups/${PG_DB}_*.sql)"
  exit 1
fi
cp "$LATEST" "$ROOT_DIR/$SNAPSHOT"
log "快照 → $SNAPSHOT ($(wc -c < "$ROOT_DIR/$SNAPSHOT" | tr -d ' ') bytes)"

# 3) 只提交这一个文件(不卷入用户未提交的其它改动)· 无变化则跳过 commit
git add "$SNAPSHOT"
if git diff --cached --quiet -- "$SNAPSHOT"; then
  log "db 无变化 · 跳过 commit"
else
  git commit -m "backup: db 快照 $(date +%F)" -- "$SNAPSHOT" >> "$LOG" 2>&1
  log "已 commit db 快照"
fi

# 4) push(launchd 无 ssh-agent → 用 gh 凭证助手走 HTTPS · 否则回退 SSH origin)
if command -v gh >/dev/null 2>&1 && gh auth status >/dev/null 2>&1; then
  git -c credential.helper='!gh auth git-credential' push "$REPO_HTTPS" HEAD:main >> "$LOG" 2>&1
  log "已 push(gh/https)"
else
  git push origin main >> "$LOG" 2>&1
  log "已 push(ssh origin)"
fi

log "===== backup done ====="
