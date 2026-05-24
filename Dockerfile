# 2026-05-24 v13 · v3 系统 Docker 镜像
# 复用 image 给 web + worker · 通过 env ROLE 区分行为
#
# 装的关键依赖:
#   - node:20-bookworm-slim(Debian · 比 alpine 兼容 puppeteer/remotion 好)
#   - chromium:puppeteer 图卡截图 + Remotion 视频渲染
#   - ffmpeg:视频合成
#   - 字体:Noto CJK + Inter(中文 + 英文渲染)

# ============ Stage 1 · 装依赖 + 构建 ============
FROM node:20-bookworm-slim AS builder

WORKDIR /app

# 装系统依赖(prisma 生成需要 openssl · chromium 需要一堆库)
RUN apt-get update && apt-get install -y --no-install-recommends \
    openssl \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# 复制 package + lockfile
COPY package.json package-lock.json* ./
COPY prisma ./prisma

# 装 npm 依赖(--ignore-scripts 跳 puppeteer 自动下载 chromium · 后面 runtime 用系统装的)
ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true
ENV PUPPETEER_SKIP_DOWNLOAD=true
RUN npm ci --ignore-scripts

# 生成 prisma client(必须在 build 前)
RUN npx prisma generate

# 复制源码 + 构建
COPY . .
ENV PROJECT_ROOT=/app
ENV NODE_ENV=production
RUN npm run build

# ============ Stage 2 · 运行时镜像(精简)============
FROM node:20-bookworm-slim AS runtime

WORKDIR /app

# 运行时系统依赖
RUN apt-get update && apt-get install -y --no-install-recommends \
    openssl \
    ca-certificates \
    chromium \
    chromium-common \
    ffmpeg \
    fonts-noto-cjk \
    fonts-noto-cjk-extra \
    fonts-inter \
    fontconfig \
    && rm -rf /var/lib/apt/lists/* \
    && fc-cache -fv

# 复制 builder 产物
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/remotion ./remotion
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/next.config.ts ./next.config.ts
COPY --from=builder /app/middleware.ts ./middleware.ts
COPY --from=builder /app/instrumentation.ts ./instrumentation.ts
COPY --from=builder /app/scripts ./scripts
COPY --from=builder /app/lib ./lib
COPY --from=builder /app/src ./src
COPY --from=builder /app/components ./components
COPY --from=builder /app/app ./app
COPY --from=builder /app/tsconfig.json ./tsconfig.json

# 准备 OSS 上传的临时本地副本目录(prod 模式仍用本地暂存)
RUN mkdir -p public/uploads public/video public/audio public/image2

# 让 puppeteer 用系统装的 chromium
ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium
ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true
ENV PROJECT_ROOT=/app
ENV NODE_ENV=production
ENV PORT=3003

# 默认 ROLE=web(不跑 cron)· worker container 通过 docker-compose 设 ROLE=worker
ENV ROLE=web

EXPOSE 3003

# 启动:先 migrate deploy(prod 模式只跑已有 migration · 不会自动创新)· 再 npm start
CMD ["sh", "-c", "npx prisma migrate deploy && node node_modules/.bin/next start -p 3003"]
