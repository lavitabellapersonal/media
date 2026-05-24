// publish router：打包发布物料到 zip 或本地文件夹
// 2026-05-13 改造:buildPackage 移到 lib/publish/build-package.ts(共享 + 按 contentForm 分支)
// 2026-05-16 v1 自动化发布:加 getStagedPayload(给 Chrome 扩展用) + 24h 频次 check
import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import { promises as fs } from 'fs';
import path from 'path';
import archiver from 'archiver';
import { exec } from 'child_process';
import { createTRPCRouter, accountProcedure } from '../trpc';
import { writeToClipboard } from '@/lib/publish/clipboard';
import { stagePublish as runStagePublish, openUrl } from '@/lib/publish/stage';
import { buildPackage, getPackageRoot } from '@/lib/publish/build-package';
import type { PrismaClient } from '@prisma/client';

/// 2026-05-16:查 24h 内同 account 已发布数 · 用作频次 check
/// 调研:小红书新号日发 ≤ 2 → 100% 存活;≥ 5 首周 30% 限流
/// 本系统硬限 3,软警告 2
async function get24hPublishedCount(
  prisma: PrismaClient,
  accountId: string,
): Promise<number> {
  const since = new Date(Date.now() - 24 * 3600 * 1000);
  return prisma.post.count({
    where: {
      accountId,
      status: 'published',
      publishedAt: { gte: since },
    },
  });
}

/// 生成给用户看的诚诚提示(在扩展 toast + ChatPreview 都展示)
function buildPublishNotes(count24h: number, aigcLabeled: boolean | null | undefined): string[] {
  const notes: string[] = [];
  if (aigcLabeled) {
    notes.push('✓ 已勾 AIGC 声明(避免风控限流)');
  } else {
    notes.push('⚠️ 没勾 AIGC 声明,小红书可能限流 AI 内容');
  }
  if (count24h >= 2) {
    notes.push(`⚠️ 24 小时内已发 ${count24h} 篇,再发会接近风控阈值(≤ 3)`);
  } else if (count24h === 1) {
    notes.push('📝 24 小时内已发 1 篇,建议跟上一篇间隔 4 小时以上');
  }
  notes.push('🛡 单账号专用 · 同一 Mac 别登多账号轮发(Canvas 指纹会被识别)');
  notes.push('⏰ 发布后 3-7 天去 /import 导入数据 → agent 下次选题更准');
  return notes;
}

// getBaseUrl / getPackageRoot 已移到 lib/publish/build-package.ts

// buildPackage 已移到 lib/publish/build-package.ts(共享 · 按 contentForm 分支)

export const publishRouter = createTRPCRouter({
  /** 打包到本地目录，返回路径 + 文件列表 */
  package: accountProcedure
    .input(z.object({ postId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const post = await ctx.prisma.post.findUnique({ where: { id: input.postId } });
      if (!post) throw new TRPCError({ code: 'NOT_FOUND' });
      if (post.accountId !== ctx.accountId) {
        throw new TRPCError({ code: 'FORBIDDEN' });
      }

      const { outputDir, files } = await buildPackage({
        id: input.postId,
        contentForm: post.contentForm,
        videoType: post.videoType,
        title: post.title,
        body: post.body,
        tags: post.tags,
        cards: post.cards,
        imageUrls: post.imageUrls,
        scenePlan: post.scenePlan,
        videoUrl: post.videoUrl,
        coverImageUrl: post.coverImageUrl,
        info: post.info,
        skeleton: post.skeleton,
        critic: post.critic,
        aigcLabeled: post.aigcLabeled,
      });

      return { outputDir, files, fileCount: files.length };
    }),

  /** 打包 + 返回 zip 的 base64（前端触发下载）*/
  packageZip: accountProcedure
    .input(z.object({ postId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const post = await ctx.prisma.post.findUnique({ where: { id: input.postId } });
      if (!post) throw new TRPCError({ code: 'NOT_FOUND' });
      if (post.accountId !== ctx.accountId) {
        throw new TRPCError({ code: 'FORBIDDEN' });
      }

      const { outputDir } = await buildPackage({
        id: input.postId,
        contentForm: post.contentForm,
        videoType: post.videoType,
        title: post.title,
        body: post.body,
        tags: post.tags,
        cards: post.cards,
        imageUrls: post.imageUrls,
        scenePlan: post.scenePlan,
        videoUrl: post.videoUrl,
        coverImageUrl: post.coverImageUrl,
        info: post.info,
        skeleton: post.skeleton,
        critic: post.critic,
        aigcLabeled: post.aigcLabeled,
      });

      // 建 zip：直接 on('data') 收集，避免 PassThrough 的 race
      const archive = archiver('zip', { zlib: { level: 9 } });
      const chunks: Buffer[] = [];

      const buf = await new Promise<Buffer>((resolve, reject) => {
        archive.on('data', (c: Buffer) => chunks.push(c));
        archive.on('end', () => resolve(Buffer.concat(chunks)));
        archive.on('error', reject);
        archive.on('warning', (err: Error) => {
          // eslint-disable-next-line no-console
          console.warn('[archiver warning]', err);
        });
        archive.directory(outputDir, input.postId);
        // finalize 不 await（它会通过 'end' 事件回调）
        archive.finalize().catch(reject);
      });
      return {
        filename: `${input.postId}.zip`,
        base64: buf.toString('base64'),
        size: buf.length,
      };
    }),

  /** 2026-05-17 v3 · 给 Chrome 扩展用 · 一键准备发布材料
   *  内部:buildPackage(确保目录最新)→ exec open Finder(异步,失败不阻塞)
   *  返回:postId / contentForm / outputDir / hint · 前端拿到后写 localStorage + alert
   *  注意:不返回完整 payload,让扩展 popup 之后用 content-ready 拿(走 background storage) */
  prepareExtensionPublish: accountProcedure
    .input(z.object({ postId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const post = await ctx.prisma.post.findUnique({
        where: { id: input.postId },
      });
      if (!post) throw new TRPCError({ code: 'NOT_FOUND' });
      if (post.accountId !== ctx.accountId) {
        throw new TRPCError({ code: 'FORBIDDEN' });
      }

      // 1. buildPackage 确保 outputDir 是最新的(含最新的 publish.md / body-with-tags.txt / cover.png)
      const { outputDir } = await buildPackage({
        id: input.postId,
        contentForm: post.contentForm,
        videoType: post.videoType,
        title: post.title,
        body: post.body,
        tags: post.tags,
        cards: post.cards,
        imageUrls: post.imageUrls,
        scenePlan: post.scenePlan,
        videoUrl: post.videoUrl,
        coverImageUrl: post.coverImageUrl,
        info: post.info,
        skeleton: post.skeleton,
        critic: post.critic,
        aigcLabeled: post.aigcLabeled,
      });

      // 2. exec open Finder 异步 · 失败不阻塞(macOS 才工作,其他平台静默跳过)
      // eslint-disable-next-line @typescript-eslint/no-empty-function
      exec(`open "${outputDir}"`, () => {});

      return {
        ok: true as const,
        postId: input.postId,
        contentForm: post.contentForm,
        outputDir,
        hint: 'Finder 已打开 · 请点 Chrome 工具栏「小红书助手」图标继续',
      };
    }),

  /** 在 Finder 打开打包目录（仅 macOS）*/
  revealInFinder: accountProcedure
    .input(z.object({ postId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const post = await ctx.prisma.post.findUnique({ where: { id: input.postId } });
      if (!post) throw new TRPCError({ code: 'NOT_FOUND' });
      if (post.accountId !== ctx.accountId) {
        throw new TRPCError({ code: 'FORBIDDEN' });
      }

      // 如果没打包过先打包
      const { outputDir } = await buildPackage({
        id: input.postId,
        contentForm: post.contentForm,
        videoType: post.videoType,
        title: post.title,
        body: post.body,
        tags: post.tags,
        cards: post.cards,
        imageUrls: post.imageUrls,
        scenePlan: post.scenePlan,
        videoUrl: post.videoUrl,
        coverImageUrl: post.coverImageUrl,
        info: post.info,
        skeleton: post.skeleton,
        critic: post.critic,
        aigcLabeled: post.aigcLabeled,
      });

      await new Promise<void>((resolve, reject) => {
        exec(`open "${outputDir}"`, (err) => (err ? reject(err) : resolve()));
      });

      return { outputDir, opened: true };
    }),

  // ============================================
  // 「一键直达半自动发布」· 2026-05-12 新
  // ChatPreview PublishActions 组件直调这些 mutation
  // ============================================

  /** 把 post.title 复制到剪贴板 */
  copyTitleToClipboard: accountProcedure
    .input(z.object({ postId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const post = await ctx.prisma.post.findFirst({
        where: { id: input.postId, accountId: ctx.accountId },
        select: { title: true },
      });
      if (!post) throw new TRPCError({ code: 'NOT_FOUND', message: 'post 不存在' });
      const result = await writeToClipboard(post.title);
      if (!result.ok) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: '复制失败: ' + result.errorMessage,
        });
      }
      return { ok: true, copied: post.title.slice(0, 50), bytes: result.bytesWritten };
    }),

  /** 把 post.body 复制到剪贴板 */
  copyBodyToClipboard: accountProcedure
    .input(z.object({ postId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const post = await ctx.prisma.post.findFirst({
        where: { id: input.postId, accountId: ctx.accountId },
        select: { body: true },
      });
      if (!post) throw new TRPCError({ code: 'NOT_FOUND', message: 'post 不存在' });
      const result = await writeToClipboard(post.body);
      if (!result.ok) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: '复制失败: ' + result.errorMessage,
        });
      }
      return { ok: true, bytes: result.bytesWritten, charCount: post.body.length };
    }),

  /** 把 post.tags 转成 "#tag1 #tag2 #tag3" 复制到剪贴板(小红书发布栏需要 # 前缀) */
  copyTagsToClipboard: accountProcedure
    .input(z.object({ postId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const post = await ctx.prisma.post.findFirst({
        where: { id: input.postId, accountId: ctx.accountId },
        select: { tags: true },
      });
      if (!post) throw new TRPCError({ code: 'NOT_FOUND', message: 'post 不存在' });
      const formatted = post.tags.map((t) => `#${t}`).join(' ');
      const result = await writeToClipboard(formatted);
      if (!result.ok) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: '复制失败: ' + result.errorMessage,
        });
      }
      return { ok: true, tagsCount: post.tags.length, copied: formatted };
    }),

  /** 打开小红书创作中心网页(本机默认浏览器) */
  openXhsCreator: accountProcedure
    .input(z.object({ postId: z.string().optional() }).optional().default({}))
    .mutation(async () => {
      const url = 'https://creator.xiaohongshu.com/publish/publish?source=official';
      const opened = await openUrl(url);
      return { opened, url };
    }),

  /** 一键直达:打开 Finder + 打开网页 + 顺手复制 title
   *  2026-05-13 改造:不再要求"必须先 packageZip" — 如果打包目录不存在,自动跑一次 buildPackage
   *  这样 image_ai 路径下,用户直接点"一键直达"也能用(图直接从 public/image2/ copy 过去)
   */
  stagePublish: accountProcedure
    .input(z.object({ postId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const post = await ctx.prisma.post.findUnique({ where: { id: input.postId } });
      if (!post) throw new TRPCError({ code: 'NOT_FOUND', message: 'post 不存在' });
      if (post.accountId !== ctx.accountId) {
        throw new TRPCError({ code: 'FORBIDDEN' });
      }

      // 总是重新跑一次 buildPackage(覆盖旧的 outputDir),确保 image_ai 拿到最新 scene 图
      // (老的 stagePublish 只是 "fs.access 检查",但旧 packageZip 的产物可能是 cards 渲染图,
      //  跟当前 contentForm=image_ai 不匹配 — 这就是用户反馈"桌面是图卡资料,不是最新配图"的根因)
      const { outputDir } = await buildPackage({
        id: input.postId,
        contentForm: post.contentForm,
        videoType: post.videoType,
        title: post.title,
        body: post.body,
        tags: post.tags,
        cards: post.cards,
        imageUrls: post.imageUrls,
        scenePlan: post.scenePlan,
        videoUrl: post.videoUrl,
        coverImageUrl: post.coverImageUrl,
        info: post.info,
        skeleton: post.skeleton,
        critic: post.critic,
        aigcLabeled: post.aigcLabeled,
      });

      const result = await runStagePublish({
        postId: input.postId,
        outputDir,
        contentToCopy: post.title,
      });

      return result;
    }),

  /**
   * 2026-05-16 v1 · 给 Chrome 扩展拉一份"自动填表"用的完整 payload
   *
   * 扩展从这里拉数据后,跳转 creator.xiaohongshu.com/publish/publish,
   * 注入 content script 自动填:标题 / 正文 / 图片(base64) / 标签 / AIGC
   * 不点发布 — 留用户最后人工点。
   *
   * 安全设计:
   *  - 只在 24h 已发布 ≥ 3 时拒绝(其他情况返回 payload + 警告 notes)
   *  - 图片转 base64 内嵌,扩展可直接做 DataTransfer 模拟拖放
   *  - 返回单一 dataUrl 数组,扩展不需要再 fetch
   */
  getStagedPayload: accountProcedure
    .input(z.object({ postId: z.string() }))
    .query(async ({ ctx, input }) => {
      const post = await ctx.prisma.post.findUnique({
        where: { id: input.postId },
      });
      if (!post) throw new TRPCError({ code: 'NOT_FOUND', message: 'post 不存在' });
      if (post.accountId !== ctx.accountId) {
        throw new TRPCError({ code: 'FORBIDDEN' });
      }

      // 24h 频次 check · 硬阈值 3 拒绝
      const count24h = await get24hPublishedCount(ctx.prisma, ctx.accountId);
      if (count24h >= 3) {
        throw new TRPCError({
          code: 'TOO_MANY_REQUESTS',
          message: `今天已发 ${count24h} 篇,达到小红书风控阈值(≤ 3),建议明天再发`,
        });
      }

      // 重新跑 buildPackage 确保最新内容
      const { outputDir } = await buildPackage({
        id: input.postId,
        contentForm: post.contentForm,
        videoType: post.videoType,
        title: post.title,
        body: post.body,
        tags: post.tags,
        cards: post.cards,
        imageUrls: post.imageUrls,
        scenePlan: post.scenePlan,
        videoUrl: post.videoUrl,
        coverImageUrl: post.coverImageUrl,
        info: post.info,
        skeleton: post.skeleton,
        critic: post.critic,
        aigcLabeled: post.aigcLabeled,
      });

      // 读 outputDir 里的图片转 base64
      const allFiles = await fs.readdir(outputDir);
      const images: Array<{ filename: string; dataUrl: string }> = [];
      let totalSize = 0;
      const MAX_PAYLOAD_BYTES = 20 * 1024 * 1024; // 20MB 上限,防扩展 IPC 爆
      for (const filename of allFiles) {
        if (!/\.(png|jpe?g|webp)$/i.test(filename)) continue;
        const buf = await fs.readFile(path.join(outputDir, filename));
        totalSize += buf.length;
        if (totalSize > MAX_PAYLOAD_BYTES) {
          console.warn(`[getStagedPayload] payload > 20MB,跳过 ${filename}`);
          continue;
        }
        const ext = filename.split('.').pop()?.toLowerCase() ?? 'png';
        const mime = ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : ext === 'webp' ? 'image/webp' : 'image/png';
        images.push({
          filename,
          dataUrl: `data:${mime};base64,${buf.toString('base64')}`,
        });
      }

      // 排序:cover 在前,page-N 按 N 升序,scene-N 按 N 升序
      images.sort((a, b) => {
        if (a.filename.startsWith('cover')) return -1;
        if (b.filename.startsWith('cover')) return 1;
        const aN = parseInt(a.filename.match(/\d+/)?.[0] ?? '99', 10);
        const bN = parseInt(b.filename.match(/\d+/)?.[0] ?? '99', 10);
        return aN - bN;
      });

      // video 路径
      let videoUrl: string | undefined;
      const videoFile = allFiles.find((f) => /\.(mp4|mov|webm)$/i.test(f));
      if (videoFile) {
        // 视频不转 base64(大),给本地 file:// URL — 扩展可能没权限读,fallback 让用户手动选
        videoUrl = `file://${path.join(outputDir, videoFile)}`;
      }

      // 2026-05-17 v2 · 单独抽 coverImage 字段,便于扩展知道哪张是封面
      // 视频路径:cover.png 来自 gpt-image-2;图卡路径:cover.png 来自 renderCard
      const coverImage = images.find((img) => img.filename.startsWith('cover'));

      return {
        postId: post.id,
        title: post.title,
        body: post.body,
        tags: post.tags ?? [],
        contentForm: post.contentForm,
        images,
        coverImage,  // 2026-05-17 v2 · 封面图(若有)· 视频/图卡都用
        videoUrl,
        aigcLabeled: Boolean(post.aigcLabeled),
        publishedCount24h: count24h,
        publishNotes: buildPublishNotes(count24h, post.aigcLabeled),
        outputDir,  // 给扩展用 file:// 路径上传视频时用
      };
    }),

  /**
   * 2026-05-16 v1 · 单独查 24h 发布数 · 给 ChatPreview banner 用
   * 不动 post 数据,只查 count + notes
   */
  getPublishFrequency: accountProcedure
    .query(async ({ ctx }) => {
      const count24h = await get24hPublishedCount(ctx.prisma, ctx.accountId);
      return {
        count24h,
        softWarn: count24h >= 2,
        hardBlock: count24h >= 3,
        threshold: {
          softWarn: 2,
          hardBlock: 3,
        },
      };
    }),
});
