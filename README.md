# xhs-v3 · 个人版（personal fork）

> 这是小红书 AI 内容创作系统 v3 的**个人 fork**，托管在私有仓库
> [`lavitabellapersonal/media`](https://github.com/lavitabellapersonal/media)，**以后主要供我自己使用**。
> 上游团队版在 [`lumosaic/xhs-v3`](https://github.com/lumosaic/xhs-v3)，两边独立演进、互不冲突。

---

## 远端拓扑

| remote | URL | 用途 |
|---|---|---|
| `origin` | `git@github.com:lavitabellapersonal/media.git` | 个人仓库 · 默认 `push` / `pull` 目标 |
| `lumosaic` | `git@github.com:lumosaic/xhs-v3.git` | 上游团队版 · **只 fetch**，不 push |

`main` 分支的 upstream 已指向 `origin/main`，所以 `git push` / `git pull` 默认走个人仓库，**不会误推到团队版**。

### 从上游同步更新

```bash
git fetch lumosaic
git merge lumosaic/main      # 或 git rebase lumosaic/main
git push                     # 推回个人仓库
```

> ⚠️ 合并上游后，如果 `.github/workflows/deploy.yml`（团队版的阿里云 ECS 部署）被带了回来，
> 需要再删掉一次 —— 个人版只用本地，不做云端自动部署（见下方「CI」）。

---

## 本地启动

固定端口 **3003**（与同机 v0.1=3000 / v0.2=3002 隔离）。

```bash
cd /Users/weiqi/xiaohongshu/system-v3

# 1) 先杀 3003 残留
lsof -iTCP:3003 -sTCP:LISTEN 2>/dev/null | awk 'NR>1 {print $2}' | xargs -I {} kill -9 {} 2>/dev/null

# 2) 依赖 + Prisma client
npm install
npx prisma generate

# 3) 首次：建库 / 迁移
npm run db:migrate          # prisma migrate dev

# 4) 启动 dev server
npm run dev                 # = next dev -p 3003
```

健康检查：

```bash
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3003/login   # 期望 200
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3003/        # 期望 307（middleware 重定向到 /login）
```

常用脚本（详见 `package.json`）：`npm run typecheck` · `npm test`（vitest）· `npm run db:studio` · `npm run db:reset`。

---

## 本地专属（不入库）

以下都在 `.gitignore` 里，只存在本地、不会推到 GitHub：

- `.env` —— API key（GigaCoder / Minimax / Tavily）、`DATABASE_URL`、`SESSION_SECRET` 等
- `.claude/` —— 本地 Claude Code 配置
- `public/{audio,image2,video}/`、`data/`、`backups/` —— 生成的素材 / 本地数据 / 备份

**插件** `chrome-extension/`（小红书发布助手）随仓库走，但在本地浏览器「加载已解压的扩展程序」里使用。

---

## 技术栈

- Next.js 16 + Turbopack + React 19 + TypeScript
- Prisma 6 + PostgreSQL
- tRPC 11
- 默认 LLM：GigaCoder（`gpt-5.5`）· 配音：Minimax TTS · 搜索：Tavily

> ⚠️ Next.js 16 + Turbopack 与训练数据里的旧版本有 breaking changes。写代码前先看
> `node_modules/next/dist/docs/` 里的对应文档，留意 deprecation。

---

## CI

`.github/workflows/ci.yml` —— 每次 push / PR 跑一遍 `tsc --noEmit` typecheck（不需要 Postgres，保证 green）。

原团队版的 `deploy.yml`（阿里云 ECS 自动部署）**已在个人版移除**：个人版主要本地使用，不做云端部署。

---

## 备份

把**数据库快照**备份进这个私有仓库（代码本来就在 git 里，会顺带推送未推的 commit）。

| 内容 | 是否进 GitHub |
|---|---|
| 代码 | ✅（git push） |
| 数据库 `xhs_v2`（pg_dump 纯 SQL → `db-backups/xhs_v2.sql`） | ✅（~1.7MB · 含所有笔记/账号/历史/指标） |
| 媒体素材 `public/{video,image2,audio}` + `data/`（~174MB） | ❌ 太大 · 另行本地/移动硬盘备份（本地 `backups/` 已留最近 10 份 dump 轮转） |
| `.env`（密钥） | ❌ **永不进 git** · 单独保管（如密码管理器） |

### 手动备份

```bash
npm run backup          # = bash scripts/backup-to-github.sh
```
做的事：`pg_dump` → 写 `db-backups/xhs_v2.sql` → 只提交这一个文件（不卷入你未提交的改动）→ push。日志在 `backups/backup.log`。

### 每周自动备份（launchd）

已装一个 LaunchAgent：**每周日 04:00** 自动跑上面的脚本。

```bash
# 安装 / 重装（模板在 launchd/，把 __ROOT__ 替换成真实路径）
ROOT=/Users/weiqi/xiaohongshu/system-v3
sed "s#__ROOT__#$ROOT#g" "$ROOT/launchd/com.lavitabella.xhs-v3-backup.plist" \
  > ~/Library/LaunchAgents/com.lavitabella.xhs-v3-backup.plist
launchctl unload ~/Library/LaunchAgents/com.lavitabella.xhs-v3-backup.plist 2>/dev/null
launchctl load -w ~/Library/LaunchAgents/com.lavitabella.xhs-v3-backup.plist

launchctl start com.lavitabella.xhs-v3-backup   # 手动触发一次
launchctl list | grep xhs-v3-backup             # 看状态(第二列是上次 exit code)
launchctl unload -w ~/Library/LaunchAgents/com.lavitabella.xhs-v3-backup.plist   # 停用
```
launchd 跑的日志在 `backups/launchd-backup.log`。需要登录会话（脚本用 `gh` 的 keychain token 推送、且要本地 Postgres 在跑）。

> 注：`pg_dump` 纯文本输出行序不完全稳定，所以基本每周都会产生一个 ~1.7MB 的 db 快照 commit。体量对私有仓库没问题；以后嫌历史大可改成 gzip 或单文件滚动。

### 恢复

```bash
git pull                                          # 拉到最新 db 快照
bash scripts/db-restore.sh db-backups/xhs_v2.sql  # drop+create+psql 导入（会二次确认）
npx prisma generate && npm run dev
```
