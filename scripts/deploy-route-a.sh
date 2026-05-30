#!/usr/bin/env bash
# 2026-05-24 路线 A · 服务器侧一键 redeploy
#
# 用法（在服务器上 /data/xiaohongshu/app-v3 目录）:
#   bash scripts/deploy-route-a.sh
#
# 适用范围:
# - 首次 cut-over 之后的常规增量发布
# - 本地 push main → ssh 进来跑这个脚本，2-5 min 上线
#
# 不适用:
# - 首次 cut-over（要走 plan 里的 30min 窗口 + bridge.sql）
# - 重大 schema 破坏性变更（要先在本地算 bridge.sql）
set -euo pipefail

cd "$(dirname "$0")/.."   # 切到项目根

echo "==> [1/6] git pull main"
git fetch origin main
git reset --hard origin/main

echo "==> [2/6] npm ci（跳 puppeteer chrome 下载；不能 --omit=optional，否则 lightningcss linux binary 缺失）"
echo "    ci 失败回退 install（容忍跨平台 / 跨 npm 版本的 lock 微差,如 vitest 带的 @emnapi）"
PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true PUPPETEER_SKIP_DOWNLOAD=true npm ci \
  || PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true PUPPETEER_SKIP_DOWNLOAD=true npm install --no-audit --no-fund

echo "==> [3/6] prisma generate + migrate deploy"
npx prisma generate
npx prisma migrate deploy

echo "==> [4/6] next build (NODE_ENV=production)"
NODE_ENV=production npm run build

echo "==> [5/6] pm2 restart xhs-v3 --update-env"
pm2 restart xhs-v3 --update-env
sleep 3
pm2 logs xhs-v3 --lines 30 --nostream || true

echo "==> [6/6] 健康检查"
HEALTH=$(curl -sI http://127.0.0.1:3344/login | head -1 || echo "FAIL")
echo "Local: $HEALTH"
HEALTH_DOMAIN=$(curl -sI https://xhs.tongxinyiliao.com/login | head -1 || echo "FAIL")
echo "Domain: $HEALTH_DOMAIN"

echo ""
echo "==> done. 如果 Local 不是 HTTP/1.1 200，看 pm2 logs xhs-v3 排查"
