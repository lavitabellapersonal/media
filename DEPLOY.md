# v3 部署文档

> 2026-05-24 v13 · 小团队 SaaS(5-20 人)部署指南
>
> **当前生产部署走「路线 A」**：复用现有 ECS + PM2 + 共享 nginx/postgres。
> **路线 C** Docker compose 是预案，未来搬新服务器时直接用。

---

## 路线 A · 复用现有 ECS + PM2（当前生产部署）

**适用场景**：
- 共享一台已有 ECS（如 `8.152.163.103` 同时跑 dify / livekit 等其他服务）
- 已有 nginx 反代 + SSL 证书可复用
- 已有 host postgres 实例（如 v2 时期的 `xhs_v2` 库）
- 用户规模 1-20，单 PM2 进程够用
- 想用最小改造原地替换旧版本

**核心架构**：
```
xhs.tongxinyiliao.com
  → nginx vhost (/etc/nginx/sites-enabled/xhs-v3.conf)
  → 127.0.0.1:3344
  → PM2 进程 "xhs-v3" (next start)
  → host postgres xhs_v2 库
  → public/{video,audio,image2}/ 本地存储
```

### A.1 服务器一次性 setup（15-20 min）

前提：服务器已装 nginx + postgres + node ≥ 20 + PM2。

```bash
# 1. clone 到 /data/xiaohongshu/app-v3
ssh root@8.152.163.103
cd /data/xiaohongshu
git clone -b main git@github.com:lumosaic/xiaohongshu.git app-v3   # 或冻结分支
cd app-v3

# 2. 装依赖（跳 puppeteer chrome 下载，复用系统 google-chrome-stable；
#    不能 --omit=optional，会丢 Tailwind v4 用的 lightningcss linux 二进制）
PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true PUPPETEER_SKIP_DOWNLOAD=true npm ci

# 3. 准备 .env（软链 /data/xiaohongshu/shared/.env · 跟 v2 同一份）
# 关键字段：DATABASE_URL / SESSION_SECRET（复用 v2 的） / PORT=3344 / ROLE=worker
# /STORAGE_DRIVER=local / ADMIN_USERNAMES=weiqi / PROJECT_ROOT=/data/xiaohongshu/app-v3
# / INTERNAL_BASE_URL=http://127.0.0.1:3344 / PUPPETEER_EXECUTABLE_PATH=/usr/bin/google-chrome-stable
# 完整字段见本目录 .env.example
ln -s /data/xiaohongshu/shared/.env .env

# 4. prisma migrate（首次部署用 bridge.sql 桥接 v2→v3 schema · 见对应文档；
#    后续增量发布走 prisma migrate deploy 即可）
npx prisma generate
npx prisma migrate deploy

# 5. 首次构建
NODE_ENV=production npm run build

# 6. PM2 启动（ecosystem.config.js 已配 xhs-v3 进程 · ROLE=worker / port 3344）
pm2 start ecosystem.config.js
pm2 save   # 让 pm2 reboot 后自动恢复

# 7. nginx vhost（已有 xhs-v2.conf 改 upstream 端口即可，或新建 xhs-v3.conf）
# server xhs.tongxinyiliao.com → proxy_pass http://127.0.0.1:3344;
sudo nginx -t && sudo nginx -s reload

# 8. 验证
curl -sI https://xhs.tongxinyiliao.com/login   # 应返回 200
pm2 logs xhs-v3 --lines 30
```

### A.2 日常增量发布（2-5 min · 一行命令）

```bash
ssh root@8.152.163.103
cd /data/xiaohongshu/app-v3
bash scripts/deploy-route-a.sh
```

[scripts/deploy-route-a.sh](scripts/deploy-route-a.sh) 做的事：
1. `git fetch && git reset --hard origin/main`
2. `npm ci --omit=optional`
3. `prisma generate && prisma migrate deploy`
4. `NODE_ENV=production npm run build`
5. `pm2 restart xhs-v3 --update-env`
6. 健康检查 curl 本地 + 域名

**双轨纪律**：
- 本地 `prisma migrate dev --name xxx` 生成新 migration → `git add prisma/migrations/`
- 推 main → 服务器 `bash scripts/deploy-route-a.sh` 自动 deploy

### A.3 邀请新成员

**方式 A · web admin**（推荐）：
1. 登录 admin 账号（用户名在 `.env` 的 `ADMIN_USERNAMES` 里）
2. 进 `/admin/invites`
3. 点「+ 生成邀请码」，填备注 + 过期天数
4. 复制邀请码（形如 `XHS-7K2M-9PQR`），微信/邮件发给团队成员
5. 成员收到后：打开 `https://xhs.tongxinyiliao.com/login` → 「注册」tab → 填邀请码 + 用户名 + 密码

**方式 B · CLI**（admin 后台坏了时兜底）：
```bash
ssh root@8.152.163.103
cd /data/xiaohongshu/app-v3
npx tsx scripts/admin-create-invite.ts --note "李四 13900139000" --days 30
```

### A.4 日常运维

**看日志**：
```bash
pm2 logs xhs-v3                # 所有日志
pm2 logs xhs-v3 --err          # 仅 error
tail -f /data/xiaohongshu/shared/logs/xhs-v3-out.log
```

**数据库备份**（推荐 cron 每天 3:00）：
```bash
# 一次性手动
sudo -u postgres pg_dump -F c -d xhs_v2 -f /data/xiaohongshu/shared/backups/xhs_v2_$(date +%Y%m%d_%H%M).dump

# cron
crontab -e
0 3 * * * sudo -u postgres pg_dump -F c -d xhs_v2 -f /data/xiaohongshu/shared/backups/xhs_v2_$(date +\%Y\%m\%d).dump
# 7 天前清理
0 4 * * * find /data/xiaohongshu/shared/backups -name "xhs_v2_*.dump" -mtime +7 -delete
```

**回滚到旧版本**：
```bash
ssh root@8.152.163.103
cd /data/xiaohongshu/app-v3
git log --oneline | head -10            # 找想回的 sha
git reset --hard <sha>
bash scripts/deploy-route-a.sh
```

**紧急停服 / 启服**：
```bash
pm2 stop xhs-v3
pm2 start xhs-v3
pm2 restart xhs-v3 --update-env   # .env 改了之后用这个，注入新 env
```

### A.5 常见问题

| 问题 | 解决 |
|---|---|
| 注册不了 / 显示"邀请码无效" | 检查邀请码格式（XHS-XXXX-XXXX）· 检查是否过期 · 用 admin CLI 重新生成 |
| 用户登录后 cookie 立即失效 | `.env` 的 SESSION_SECRET 改过 · 全员需重新登录一次 |
| 图卡/视频生成失败 | `pm2 logs xhs-v3` 看 puppeteer / chromium 错误 · 检查 `PUPPETEER_EXECUTABLE_PATH=/usr/bin/google-chrome-stable` 存在 |
| cron 没跑 | 检查 `ROLE=worker` 在 .env 里（默认 web 跳过 cron）· 看 pm2 logs 应有 `[instrumentation] cron 注册中(ROLE=worker, prod=true)` |
| LLM 调用超时 | 检查 ECS 出网能否访问 `gigacoder.org` · `curl -i https://www.gigacoder.org/api/v1/models` |
| 视频渲染失败 | `pm2 logs xhs-v3` 八成是 ffmpeg / chromium 错 · 装 `apt install -y ffmpeg fonts-noto-cjk` |
| 磁盘满（public/ 涨大） | 看 `du -sh public/{video,audio,image2}/*` · 老 post 物料可手动 rm · 或考虑切 OSS（见路线 C） |

---

## 路线 C · 新开 ECS + Docker compose（未来可选）

**适用场景**：
- 新买独立 ECS，跟其他服务完全隔离
- 想用容器化收益（多副本 / 镜像版本管理 / GitHub Actions CI/CD）
- 已采购或愿意采购阿里 OSS（多媒体存云端，ECS 磁盘干净）

**资产已就绪**（仓库根目录）：
- `Dockerfile` · multi-stage build · 系统装 chromium/ffmpeg/字体
- `docker-compose.yml` · web + worker + postgres + caddy 四服务
- `Caddyfile` · 自动 Let's Encrypt HTTPS
- `.github/workflows/deploy.yml` · push main → build ghcr 镜像 → SSH deploy
- `.env.production.example` · docker 部署 env 模板
- `scripts/migrate-public-to-oss.ts` · 一次性把本地 public/ 多媒体迁 OSS

**简明步骤**（细节见此节后续完整流程）：
1. **阿里云资源**：买 ECS（4C8G 华东 1 Ubuntu 22.04）+ OSS bucket + RAM 子账号
2. **域名**：DNS A 记录指向 ECS 公网 IP
3. **ECS 一次性 setup**：装 docker + 拉代码 + 填 `.env.production`
4. **首次部署**：`docker compose --env-file .env.production up -d`
5. **数据迁移**：本机 pg_dump → ECS docker postgres pg_restore；本机 multimedia → 跑 `migrate-public-to-oss.ts`
6. **配 CI/CD**：GitHub Secrets（SSH_HOST / SSH_USER / SSH_KEY / GHCR_TOKEN）

### C.1 阿里云资源准备（15 min）

**ECS 实例**：
- 阿里云控制台 → ECS → 创建实例
- 推荐 `ecs.t6-c1m2.large 4C8G · 华东 1(杭州) · Ubuntu 22.04 LTS`
- 系统盘 80GB
- 安全组：只开 22 / 80 / 443
- 成本 ~¥150-200/月

**OSS Bucket**：
- 阿里云控制台 → 对象存储 OSS → 创建 Bucket
- Bucket 名 `xhs-v3-prod`（全网唯一）· 华东 1 杭州 · 私有读写
- 成本 ~¥6-15/月（50GB）

**RAM 子账号**：
- 控制台 → RAM → 用户 → 创建子用户
- 用户名 `xhs-v3-oss-rw` · 仅 OpenAPI
- 权限 AliyunOSSFullAccess 范围限定到 `xhs-v3-prod` bucket
- 保存 AccessKey ID + Secret（只显示一次）

### C.2 ECS 一次性初始化（10 min）

```bash
# 1. 装 docker + docker compose
curl -fsSL https://get.docker.com | bash
systemctl enable --now docker

# 2. 装 git
apt-get update && apt-get install -y git

# 3. 拉代码
mkdir -p /home/root && cd /home/root
git clone https://github.com/lumosaic/xiaohongshu.git xhs-v3
cd xhs-v3

# 4. 复制 + 填 .env.production
cp .env.production.example .env.production
nano .env.production
#   填 DOMAIN / EMAIL / POSTGRES_PASSWORD / SESSION_SECRET / XHS_API_KEY /
#      ADMIN_USERNAMES / ALIYUN_OSS_* / TAVILY_API_KEY(可选) / MINIMAX_API_KEY(可选)

# 5. SESSION_SECRET 生成
openssl rand -hex 32
# 把输出贴到 SESSION_SECRET=
```

### C.3 首次部署（5 min）

```bash
cd /home/root/xhs-v3

# 1. docker compose up（第一次 build 在 GHCR · 如已有镜像直接 pull）
docker compose --env-file .env.production up -d

# 2. 看日志
docker compose --env-file .env.production logs -f web
# 等 "Ready in xxx ms" + worker container 看到 "[cron] 已注册"

# 3. 验证健康
curl -k https://xhs.yourdomain.com/login   # 应 200

# 4. 创建首个邀请码（给 admin 自己）
docker compose --env-file .env.production exec -T web \
  npx tsx scripts/admin-create-invite.ts --note "首次部署 admin" --days 30
# 输出 XHS-XXXX-XXXX · 截图保存

# 5. 浏览器 https://xhs.yourdomain.com/login → 注册 admin 账号
#    用户名要跟 .env.production 的 ADMIN_USERNAMES 一致
```

### C.4 数据迁移（可选 · 仅迁老数据）

```bash
# 本机
cd /Users/weiqi/xiaohongshu/system-v3

# 4.1 multimedia 上 OSS
STORAGE_DRIVER=aliyun-oss \
ALIYUN_OSS_ACCESS_KEY_ID=xxx \
ALIYUN_OSS_ACCESS_KEY_SECRET=xxx \
ALIYUN_OSS_BUCKET=xhs-v3-prod \
ALIYUN_OSS_REGION=oss-cn-hangzhou \
npx tsx scripts/migrate-public-to-oss.ts

# 4.2 DB
pg_dump -h localhost -U postgres -d xhs_v2 > /tmp/dump.sql
scp /tmp/dump.sql root@ECS_IP:/tmp/
ssh root@ECS_IP "docker compose --env-file /home/root/xhs-v3/.env.production exec -T postgres psql -U xhs xhs_v3 < /tmp/dump.sql"
```

### C.5 CI/CD（GitHub Actions）

**配 GitHub Secrets**（Repo → Settings → Secrets → Actions）：
- `SSH_HOST` ECS 公网 IP
- `SSH_USER` `root`（或自建 user）
- `SSH_KEY` 本机 `~/.ssh/id_rsa` 私钥内容
- `GHCR_TOKEN` GitHub PAT（`read:packages` + `write:packages`）

**触发流程**：
- push main → 跑 `.github/workflows/deploy.yml`
- test → build docker → push ghcr.io → SSH ECS → `docker compose pull && up -d`
- 时间：首次 ~5 min · 后续 ~2 min（缓存）

### C.6 回滚

```bash
# A · 回滚到上一个 working 镜像
nano .env.production   # WEB_IMAGE=ghcr.io/.../xhs-v3:<旧 sha>
docker compose --env-file .env.production up -d

# B · 全栈停机
docker compose --env-file .env.production down
# 修复后 up -d

# C · 还原 DB
gunzip -c /home/root/backups/xhs_YYYYMMDD.sql.gz | \
  docker compose --env-file .env.production exec -T postgres psql -U xhs xhs_v3
```

### C.7 成本预估（路线 C）

| 项 | 配置 | 月度 |
|---|---|---|
| ECS 4C8G | 华东 1 包月 | ¥150 |
| OSS 50GB | 标准存储 | ¥6 |
| OSS 流量 100GB | 外网下载 | ¥80 |
| 域名 | .com 年付分摊 | ¥6 |
| **小计** | | **~¥242/月** |

---

## 两条路线对比

| 维度 | 路线 A · PM2 共享 ECS | 路线 C · Docker 新 ECS |
|---|---|---|
| 成本 | 0（复用已买 ECS） | ~¥242/月 |
| 隔离度 | 共享 nginx/postgres/disk · 一台机器影响其他业务 | 完全隔离 · ECS 只跑 v3 |
| 部署难度 | 中（要懂 PM2 + 共享 nginx） | 高首次 / 低增量（docker compose） |
| CI/CD | 手动 `bash scripts/deploy-route-a.sh` | GitHub Actions 自动 |
| 多副本 | 不支持（单 PM2 进程） | 支持（compose scale web=N） |
| 多媒体存储 | 本地磁盘（涨大需手动清） | OSS 云端（无上限） |
| HTTPS 证书 | 复用现有 `/etc/nginx/all.tongxinyiliao.com.pem` | Caddy 自动 Let's Encrypt |
| 数据库 | host postgres（手动备份） | docker postgres + volume 持久化 |
| 适用规模 | 1-20 用户 | 任意 |

**目前 v3 走路线 A**，路线 C 资产保留作未来扩张时直接切换。
