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
import { stagePublish, openUrl } from '@/lib/publish/stage';
import { buildPackage, getPackageRoot as getSharedPackageRoot } from '@/lib/publish/build-package';
import { runQualityScore } from './quality';

function getPackageRoot(): string {
  return getSharedPackageRoot();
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

    /** 打包发布物料 · 2026-05-13 改造为按 contentForm 分支
     *   image_cards → puppeteer 渲染图卡
     *   image_ai    → 复制 public/image2/{postId}/scene-*.png(不渲染)
     *   video       → 复制 post.videoUrl 指向 MP4(2026-05-19 v8 · 4 种 videoType 共用)
     *   text        → 只写文本(无图)
     */
    packageZip: tool({
      description:
        '为 post 打包发布物料 zip,按 contentForm 分支选图来源:\n' +
        '  image_cards: puppeteer 渲染图卡 PNG(10-30s)\n' +
        '  image_ai: 复制已生成的 AI 演示图(快,1s 内)\n' +
        '  video: 复制已渲染的 MP4(2026-05-19 v8 · 4 种 videoType 共用 · classic/ppt/screen/tools)\n' +
        '  text: 只写文字 txt(无图,瞬间)\n' +
        '+ 写入 title.txt/body.txt/tags.txt/publish-checklist.txt + 打 zip。',
      inputSchema: z.object({
        postId: z.string(),
      }),
      execute: async ({ postId }) => {
        const post = await ctx.prisma.post.findFirst({
          where: { id: postId, accountId: ctx.accountId },
        });
        if (!post) throw new ToolError('post 不存在或不属于当前账号');

        const { outputDir, files } = await buildPackage({
          id: postId,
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
     * 【一键直达半自动发布 · 2026-05-12 新】
     * 一键 stage:把 packageZip 输出**复制到桌面 v3-publish/{postId}/** + 打开 Finder
     *           + 打开 creator.xiaohongshu.com 创作中心网页 + 把 title 复制到剪贴板
     * 调用前提:必须先 packageZip(zip 物料才存在);仅 macOS / Linux 有效。
     */
    stagePublish: tool({
      description:
        '【一键发布预备】打开 macOS Finder(显示 5 张 PNG 拖拽用) + 打开小红书创作中心网页 + 把标题复制到剪贴板。' +
        '一键省掉 80% 搬运操作 — 用户只需:拖图、粘贴 title、复制粘贴 body/tags(右侧面板有 3 个按钮)、点小红书发布。\n' +
        '前置:必须先 packageZip,zip 物料才有(否则报错)。\n' +
        '⚠️ 不会真的发布,只是把环境准备好。最后用户点小红书"发布"后,跟 agent 说"已发"再 markPublished。',
      inputSchema: z.object({
        postId: z.string(),
      }),
      execute: async ({ postId }) => {
        const post = await ctx.prisma.post.findFirst({
          where: { id: postId, accountId: ctx.accountId },
        });
        if (!post) throw new ToolError('post 不存在或不属于当前账号');
        const outputDir = path.join(getPackageRoot(), postId);
        try {
          await fs.access(outputDir);
        } catch {
          throw new ToolError('打包目录不存在,先 packageZip');
        }
        const result = await stagePublish({
          postId,
          outputDir,
          contentToCopy: post.title, // 顺手把 title 放到剪贴板
        });
        return {
          ok: result.ok,
          postId,
          stagedDir: result.stagedDir,
          clipboard: result.clipboard,
          finderOpened: result.finderOpened,
          publishWebOpened: result.publishWebOpened,
          guide: [
            '1. 桌面 v3-publish/' + postId + '/ 里有 5 张 PNG + 4 个 txt(已为你打开 Finder)',
            '2. 标题已复制到剪贴板,粘贴到小红书发布页的标题栏即可',
            '3. 在 ChatPreview 右侧用 "复制正文" / "复制标签" 按钮一键复制其他内容',
            '4. 拖拽桌面 v3-publish 里的 5 张 PNG 到小红书发布页',
            '5. 检查 / 点 "发布",发完跟我说 "已发布" 我 markPublished',
          ].join('\n'),
          errorMessages: result.errorMessages,
        };
      },
    }),

    /**
     * HIGH_RISK: 标记 post 已发布
     * agent 必须先 askUserToConfirm，runner 会 gate 这个
     */
    markPublished: tool({
      description:
        '⚠️ HIGH RISK: 标记 post 为已发布（status=published + publishedAt=now）。**必须先用 askUserToConfirm 拿到用户的明确"已发布"确认**，否则会被 safety gate 拒绝。\n' +
        '2026-05-22 v11 P0.C · 加入质量门:\n' +
        '- 总分 < 60 阻断 · 必须先 critic-diagnose 或重写\n' +
        '- 60 ≤ total < 70 黄牌警告(允许发布 · publishWithWarning=true)\n' +
        '- ≥ 70 静默通过\n' +
        '- qualityOverride=true 强制跳过(仅用于用户明确说"我就要直接发"场景)',
      inputSchema: z.object({
        postId: z.string(),
        qualityOverride: z
          .boolean()
          .optional()
          .describe('强制跳过质量门(< 60 也允许发布)· 仅用户明确要求时用'),
      }),
      execute: async ({ postId, qualityOverride }) => {
        const post = await ctx.prisma.post.findFirst({
          where: { id: postId, accountId: ctx.accountId },
        });
        if (!post) throw new ToolError('post 不存在或不属于当前账号');
        if (post.status === 'published') {
          return { postId, status: 'published', message: 'already published' };
        }

        // 2026-05-22 v11 P0.C · 质量门 gate
        let qsTotal: number | null = (post.qualityScore as { total?: number } | null)?.total ?? null;
        let qsTopIssues: string[] = ((post.qualityScore as { topIssues?: string[] } | null)?.topIssues) ?? [];
        // 没评分过 · 兜底先跑一次
        if (qsTotal === null) {
          try {
            const qr = await runQualityScore({
              prisma: ctx.prisma,
              accountId: ctx.accountId,
              postId,
            });
            qsTotal = qr.total;
            qsTopIssues = qr.topIssues;
          } catch (err) {
            // 评分失败仍允许发(避免技术故障阻塞用户)· log 提示
            // eslint-disable-next-line no-console
            console.error('[markPublished] 兜底评分失败 · 跳过 gate:', err);
          }
        }

        let publishWithWarning = false;
        if (qsTotal !== null && qsTotal < 60 && !qualityOverride) {
          throw new ToolError(
            `🚫 质量分 ${qsTotal}/100 < 60 阻断发布。\n` +
              `主要问题:${qsTopIssues.join('; ')}\n` +
              `建议:先调 critic-diagnose 改写,或调整 brief 重新 generatePost。\n` +
              `若坚持发(用户明确说"我就要发")· 调用时传 qualityOverride=true`,
          );
        }
        if (qsTotal !== null && qsTotal >= 60 && qsTotal < 70) {
          publishWithWarning = true;
        }

        const updated = await ctx.prisma.post.update({
          where: { id: postId },
          data: {
            status: 'published',
            publishedAt: new Date(),
          },
        });
        return {
          postId: updated.id,
          status: updated.status,
          publishedAt: updated.publishedAt,
          qualityScore: qsTotal,
          publishWithWarning,
          qualityOverride: qualityOverride ?? false,
          message: publishWithWarning
            ? `⚠️ 已发布(质量分 ${qsTotal}/100 · 黄牌警告 · 主要问题:${qsTopIssues.slice(0, 2).join('; ')})`
            : qualityOverride
              ? `⚠️ 已发布(质量分 ${qsTotal}/100 · 用户强制 override)`
              : `✅ 已发布(质量分 ${qsTotal ?? 'N/A'}/100)`,
        };
      },
    }),
  };
}
