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
