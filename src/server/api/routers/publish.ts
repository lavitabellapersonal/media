// publish router：打包发布物料到 zip 或本地文件夹
import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import { promises as fs } from 'fs';
import path from 'path';
import archiver from 'archiver';
import { exec } from 'child_process';
import { createTRPCRouter, accountProcedure } from '../trpc';
import { renderCard } from '@/lib/renderer';
import type { CardData } from '@/lib/types';

function getBaseUrl(): string {
  // 本地 dev server 默认 3001
  return process.env.INTERNAL_BASE_URL || 'http://localhost:3001';
}

function getPackageRoot(): string {
  const envRoot = process.env.XHS_POSTS_DIR;
  if (envRoot) return envRoot;
  return path.join(process.cwd(), 'data', 'publish-packages');
}

/** 渲染 + 写文件到本地目录，返回文件清单 */
async function buildPackage(postId: string, post: {
  title: string;
  body: string;
  tags: string[];
  cards: unknown;
  info: string | null;
  skeleton: string | null;
  critic: unknown;
  aigcLabeled: boolean;
}) {
  const cards = Array.isArray(post.cards) ? (post.cards as CardData[]) : [];
  const outputDir = path.join(getPackageRoot(), postId);
  await fs.mkdir(outputDir, { recursive: true });

  const baseUrl = getBaseUrl();
  const files: string[] = [];

  // 1. 渲染 N 张卡片
  for (let i = 0; i < cards.length; i++) {
    const buf = await renderCard(baseUrl, postId, i);
    const filename = i === 0 ? 'cover.png' : `page-${i}.png`;
    const full = path.join(outputDir, filename);
    await fs.writeFile(full, buf);
    files.push(filename);
  }

  // 2. 写文本文件
  const writeText = async (name: string, content: string) => {
    await fs.writeFile(path.join(outputDir, name), content, 'utf-8');
    files.push(name);
  };

  if (post.title) await writeText('title.txt', post.title);
  if (post.body) await writeText('body.txt', post.body);
  if (post.tags.length) await writeText('tags.txt', post.tags.join(' '));
  if (post.info) await writeText('info.txt', post.info);

  // 3. 发布清单
  const aigc = post.aigcLabeled
    ? '✅ 本稿件已勾选 AIGC 合成标识，发布页再次确认勾选状态'
    : '⚠️ 本稿件未勾选 AIGC 标识 —— 发布到小红书时务必开启「内容含 AI 生成/合成」，否则可能被降权';
  const criticScore = (post.critic && typeof post.critic === 'object' && 'totalScore' in post.critic)
    ? (post.critic as { totalScore?: number }).totalScore
    : null;

  const checklist = [
    `发布清单（${postId} · ${post.title}）`,
    '='.repeat(60),
    '',
    `${aigc}`,
    '',
    '【操作指引】',
    '1. 打开 https://creator.xiaohongshu.com/publish/publish?source=official',
    '2. 上传 cover.png + page-*.png 9 张图片',
    '3. 把 title.txt 内容粘到标题框',
    '4. 把 body.txt 内容粘到正文框',
    '5. 把 tags.txt 逐个加到话题（不要整段粘，要逐个点选）',
    '6. 勾选「内容含 AI 生成/合成」',
    '7. 点发布',
    '',
    '【发布后 0-30 分钟】',
    '用主号/小号问 1-2 个真问题引出对话（不要"沙发"）',
    '',
    '【发布后 0-2 小时】',
    '所有评论必须回复，回评尽量带 1 个反问，刺激二级流量',
    '',
    '【建议发布时段】',
    '中午 12:00-13:30 或 晚 20:00-23:00',
    '',
    '【本稿件 Meta】',
    post.skeleton ? `  骨架：${post.skeleton}` : '  骨架：（未指定）',
    criticScore != null ? `  去 AI 味评分：${criticScore}/100` : '  去 AI 味评分：（未诊断）',
  ];
  await writeText('publish-checklist.txt', checklist.join('\n'));

  return { outputDir, files };
}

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

      const { outputDir, files } = await buildPackage(input.postId, {
        title: post.title,
        body: post.body,
        tags: post.tags,
        cards: post.cards,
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

      const { outputDir } = await buildPackage(input.postId, {
        title: post.title,
        body: post.body,
        tags: post.tags,
        cards: post.cards,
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
      const { outputDir } = await buildPackage(input.postId, {
        title: post.title,
        body: post.body,
        tags: post.tags,
        cards: post.cards,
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
});
