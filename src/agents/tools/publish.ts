// Agent tools: 渲染 + 发布物料 + 标记发布（4 个）
// 复用 v2 publish router 的 buildPackage / archiver 逻辑（移植到这里方便 agent 调用）
import { tool } from 'ai';
import { z } from 'zod';
import { promises as fs } from 'fs';
import path from 'path';
import archiver from 'archiver';
import { exec } from 'child_process';
import type { AgentCtx } from '../types';
import { ToolError } from '../types';
import { renderCard } from '@/lib/renderer';
import type { CardData } from '@/lib/types';

function getBaseUrl(): string {
  return process.env.INTERNAL_BASE_URL || 'http://localhost:3003';
}
function getPackageRoot(): string {
  return process.env.XHS_POSTS_DIR || path.join(process.cwd(), 'data', 'publish-packages');
}

interface PostForPackage {
  title: string;
  body: string;
  tags: string[];
  cards: unknown;
  info: string | null;
  skeleton: string | null;
  critic: unknown;
  aigcLabeled: boolean;
}

async function buildPackage(postId: string, post: PostForPackage) {
  const cards = Array.isArray(post.cards) ? (post.cards as CardData[]) : [];
  const outputDir = path.join(getPackageRoot(), postId);
  await fs.mkdir(outputDir, { recursive: true });
  const baseUrl = getBaseUrl();
  const files: string[] = [];

  for (let i = 0; i < cards.length; i++) {
    const buf = await renderCard(baseUrl, postId, i);
    const filename = i === 0 ? 'cover.png' : `page-${i}.png`;
    await fs.writeFile(path.join(outputDir, filename), buf);
    files.push(filename);
  }

  const writeText = async (name: string, content: string) => {
    await fs.writeFile(path.join(outputDir, name), content, 'utf-8');
    files.push(name);
  };
  if (post.title) await writeText('title.txt', post.title);
  if (post.body) await writeText('body.txt', post.body);
  if (post.tags.length) await writeText('tags.txt', post.tags.join(' '));
  if (post.info) await writeText('info.txt', post.info);

  const aigc = post.aigcLabeled
    ? '✅ 本稿件已勾选 AIGC 合成标识'
    : '⚠️ 本稿件未勾选 AIGC 标识 —— 发布到小红书时务必开启「内容含 AI 生成/合成」';
  const criticScore = (post.critic && typeof post.critic === 'object' && 'totalScore' in post.critic)
    ? (post.critic as { totalScore?: number }).totalScore
    : null;

  await writeText('publish-checklist.txt', [
    `发布清单（${postId} · ${post.title}）`,
    '='.repeat(60),
    '',
    aigc,
    '',
    '【操作指引】',
    '1. 打开 https://creator.xiaohongshu.com/publish/publish?source=official',
    '2. 上传 cover.png + page-*.png 所有图片',
    '3. 把 title.txt 内容粘到标题框',
    '4. 把 body.txt 内容粘到正文框',
    '5. 把 tags.txt 逐个加到话题（不要整段粘，要逐个点选）',
    '6. 勾选「内容含 AI 生成/合成」',
    '7. 点发布',
    '',
    `骨架：${post.skeleton ?? '（未指定）'}`,
    criticScore != null ? `去 AI 味评分：${criticScore}/100` : '去 AI 味评分：（未诊断）',
  ].join('\n'));

  return { outputDir, files };
}

export function buildPublishTools(ctx: AgentCtx) {
  return {
    /** 选 / 改图卡主题 */
    selectTheme: tool({
      description: '为 post 选定图卡主题（如 warm-minimal / dark-tech / bubble-note 等 v2 已有的 60+ 模板之一）。常用 ID：warm-minimal（暖色极简，默认）/ dark-tech（暗色科技）/ ai-flow（AI 流，赛博风）。',
      inputSchema: z.object({
        postId: z.string(),
        theme: z.string().describe('模板 id'),
      }),
      execute: async ({ postId, theme }) => {
        const post = await ctx.prisma.post.findFirst({
          where: { id: postId, accountId: ctx.accountId },
        });
        if (!post) throw new ToolError('post 不存在或不属于当前账号');
        await ctx.prisma.post.update({
          where: { id: postId },
          data: { theme },
        });
        return { postId, theme, status: post.status };
      },
    }),

    /** 渲染图卡 + 打包 zip + 写发布清单。生成完整发布物料 */
    packageZip: tool({
      description: '为 post 渲染所有图卡 PNG（用 puppeteer 截图）+ 写入 title.txt/body.txt/tags.txt/checklist.txt + 打包 zip。返回 zip 的 base64 + 大小 + 本地目录路径。**这一步会有 10-30 秒延迟（puppeteer 启动）**。',
      inputSchema: z.object({
        postId: z.string(),
      }),
      execute: async ({ postId }) => {
        const post = await ctx.prisma.post.findFirst({
          where: { id: postId, accountId: ctx.accountId },
        });
        if (!post) throw new ToolError('post 不存在或不属于当前账号');

        const { outputDir, files } = await buildPackage(postId, {
          title: post.title,
          body: post.body,
          tags: post.tags,
          cards: post.cards,
          info: post.info,
          skeleton: post.skeleton,
          critic: post.critic,
          aigcLabeled: post.aigcLabeled,
        });

        const archive = archiver('zip', { zlib: { level: 9 } });
        const chunks: Buffer[] = [];
        const buf = await new Promise<Buffer>((resolve, reject) => {
          archive.on('data', (c: Buffer) => chunks.push(c));
          archive.on('end', () => resolve(Buffer.concat(chunks)));
          archive.on('error', reject);
          archive.directory(outputDir, postId);
          archive.finalize().catch(reject);
        });

        return {
          postId,
          outputDir,         // 让 agent 告诉用户去哪个文件夹找
          fileCount: files.length,
          files,
          zipFilename: `${postId}.zip`,
          zipSizeBytes: buf.length,
          // base64 不返回到 agent context（太大），只放到 ctx 里供 UI 取
          // 实际 UI 通过 trpc.publish.packageZip 重新拿一次（v2 已有）
        };
      },
    }),

    /** 在 macOS Finder 里打开打包目录 */
    revealInFinder: tool({
      description: '在 macOS Finder 打开 post 的打包目录。前置必须先 packageZip。仅 macOS 有效。',
      inputSchema: z.object({
        postId: z.string(),
      }),
      execute: async ({ postId }) => {
        const post = await ctx.prisma.post.findFirst({
          where: { id: postId, accountId: ctx.accountId },
        });
        if (!post) throw new ToolError('post 不存在或不属于当前账号');
        const dir = path.join(getPackageRoot(), postId);
        try {
          await fs.access(dir);
        } catch {
          throw new ToolError('打包目录不存在，先 packageZip');
        }
        await new Promise<void>((resolve, reject) => {
          exec(`open "${dir}"`, (err) => err ? reject(err) : resolve());
        });
        return { opened: dir };
      },
    }),

    /**
     * HIGH_RISK: 标记 post 已发布
     * agent 必须先 askUserToConfirm，runner 会 gate 这个
     */
    markPublished: tool({
      description: '⚠️ HIGH RISK: 标记 post 为已发布（status=published + publishedAt=now）。**必须先用 askUserToConfirm 拿到用户的明确"已发布"确认**，否则会被 safety gate 拒绝。',
      inputSchema: z.object({
        postId: z.string(),
      }),
      execute: async ({ postId }) => {
        const post = await ctx.prisma.post.findFirst({
          where: { id: postId, accountId: ctx.accountId },
        });
        if (!post) throw new ToolError('post 不存在或不属于当前账号');
        if (post.status === 'published') {
          return { postId, status: 'published', message: 'already published' };
        }
        const updated = await ctx.prisma.post.update({
          where: { id: postId },
          data: {
            status: 'published',
            publishedAt: new Date(),
          },
        });
        return { postId: updated.id, status: updated.status, publishedAt: updated.publishedAt };
      },
    }),
  };
}
