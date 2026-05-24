import type { NextConfig } from "next";

// 锁 workspace root · 防 turbopack 选共同祖先误认
// 2026-05-24 v13 · 优先 env PROJECT_ROOT(docker 部署传 /app)
// - dev 本机:fallback 硬编码 /Users/weiqi/xiaohongshu/system-v3
// - docker:Dockerfile 设 PROJECT_ROOT=/app
const PROJECT_ROOT = process.env.PROJECT_ROOT || "/Users/weiqi/xiaohongshu/system-v3";

console.log(`[next.config] turbopack.root = ${PROJECT_ROOT}`);
console.log(`[next.config] process.cwd() = ${process.cwd()}`);

const nextConfig: NextConfig = {
  turbopack: {
    root: PROJECT_ROOT,
  },
  outputFileTracingRoot: PROJECT_ROOT,
  // 这些包必须在 server runtime 原生 require,不要被 turbopack 打包/hash。
  // - node-cron:instrumentation.ts → cron.ts 启动时 require,turbopack hash 后会丢
  //   ("Cannot find module 'node-cron-511ae4906bc82a2e'")
  // - puppeteer:截图 / 卡片渲染走真 Chrome,binary 不能被打包
  // - @remotion/*:Remotion 自带 esbuild / chromium binary + README/LICENSE 等非 JS 文件,
  //   turbopack 直接打包会炸("Unknown module type ./@esbuild/darwin-x64/README.md")
  //   server 端运行时 require 即可(只在 video-long.ts tool execute 里用)
  // - remotion:同上,主包也跟 React 19 / Next 16 直接打包有冲突
  // - esbuild:Remotion 间接依赖,bundler 包 README.md 解析问题
  serverExternalPackages: [
    "node-cron",
    "puppeteer",
    "@remotion/bundler",
    "@remotion/renderer",
    "@remotion/player",
    "remotion",
    "esbuild",
  ],
};

export default nextConfig;
