// Agent tools: 写作 + 修订（5 个）
// 这些 tools 直接复用 v2 的 lib 函数（generateFromTopic / criticDiagnose）
// 不重写业务逻辑，只把它们包成 agent 可调的形态
import { tool } from 'ai';
import { z } from 'zod';
import { Prisma, PostStatus } from '@prisma/client';
import type { AgentCtx } from '../types';
import { ToolError } from '../types';
import { generateFromTopic } from '@/lib/ai';
import type { Skeleton as V01Skeleton, ThemeId } from '@/lib/types';
import { criticDiagnose } from '@/src/server/lib/critic-diagnose';
import { toPrismaSkeleton, toV01Skeleton } from '@/src/server/lib/skeleton-map';
import { nextPostId } from '@/src/server/lib/post-id';

const skeletonEnum = z.enum(['hpss-i', 'list', 'anti-tutorial', 'case-study']);

export function buildWriteTools(ctx: AgentCtx) {
  return {
    /** 创建 brief：用户/agent 拍板选题后调一次，建一个 status='brief' 的空 post */
    createBrief: tool({
      description: '基于已确认的选题，创建一个新 post 占位（status=brief）。**必须先得到用户确认选题**，不要自己拍板。返回 postId 用于后续工具。',
      inputSchema: z.object({
        topic: z.string().min(1).describe('选题标题，如"我把周报1小时压到8分钟"'),
        angle: z.string().default('').describe('切入角度，如"复盘流：用 X 工具配合 Y 方法"'),
        points: z.array(z.string()).default([]).describe('3-5 个核心要点'),
        audience: z.string().default('').describe('目标受众，如"职场人"'),
        skeleton: skeletonEnum.optional().describe('骨架：hpss-i 钩子痛点流 / list 清单流 / anti-tutorial 避坑流 / case-study 复盘流。不指定则 AI 自选'),
        theme: z.string().default('warm-minimal').describe('图卡主题 id'),
        buildsOn: z.string().optional().describe('延续/参考的 post id，比如延续 post-33 的成功因子'),
      }),
      execute: async (input) => {
        const id = await nextPostId();
        const post = await ctx.prisma.post.create({
          data: {
            id,
            accountId: ctx.accountId,
            title: input.topic,
            theme: input.theme,
            body: '',
            tags: [],
            info: null,
            status: PostStatus.brief,
            skeleton: toPrismaSkeleton(input.skeleton ?? null),
            cards: [],
            brief: {
              topic: input.topic,
              angle: input.angle,
              points: input.points,
              audience: input.audience,
              skeleton: input.skeleton,
            } as Prisma.InputJsonValue,
            buildsOn: input.buildsOn ?? null,
            aigcLabeled: false,
          },
        });
        return { postId: post.id, status: 'brief' };
      },
    }),

    /** 生成正文 + 图卡 + 标签（核心工具，~30-60s） */
    generatePost: tool({
      description: '基于 post 的 brief，调 AI 生成完整正文 + 图卡文案 + 标签。会自动跑 critic 并尝试 1-2 次重写。post 必须已存在且有 brief（用 createBrief）。生成后 status 自动从 brief → draft。**单次耗时 30-90 秒**。',
      inputSchema: z.object({
        postId: z.string(),
        cardCount: z.number().int().min(3).max(10).default(5).describe('图卡数量（含封面），默认 5'),
      }),
      execute: async ({ postId, cardCount }) => {
        const post = await ctx.prisma.post.findFirst({
          where: { id: postId, accountId: ctx.accountId },
        });
        if (!post) throw new ToolError('post 不存在或不属于当前账号');

        const brief = post.brief as Record<string, unknown> | null;
        if (!brief || typeof brief !== 'object' || !('topic' in brief)) {
          throw new ToolError('该 post 没有 brief，先 createBrief');
        }

        const topic = String(brief.topic ?? post.title ?? '');
        const angle = String(brief.angle ?? '');
        const pointsRaw = brief.points;
        const points = Array.isArray(pointsRaw) ? pointsRaw.map(String) : [];
        const audience = String(brief.audience ?? '');
        const richTopic = [
          topic,
          angle ? `角度：${angle}` : '',
          points.length ? `要点：\n${points.map(p => `- ${p}`).join('\n')}` : '',
          audience ? `受众：${audience}` : '',
        ].filter(Boolean).join('\n\n');

        const skeletonV01 = toV01Skeleton(post.skeleton);
        const theme = post.theme as ThemeId;

        const result = await generateFromTopic(
          richTopic,
          theme,
          cardCount,
          (skeletonV01 as V01Skeleton | undefined) ?? undefined,
        );

        const updated = await ctx.prisma.post.update({
          where: { id: postId },
          data: {
            title: result.title,
            body: result.body,
            tags: result.tags,
            cards: result.cards as unknown as Prisma.InputJsonValue,
            skeleton: toPrismaSkeleton((result.skeleton as string | undefined) ?? skeletonV01),
            selfCheck: result.selfCheck
              ? (result.selfCheck as unknown as Prisma.InputJsonValue)
              : Prisma.JsonNull,
            critic: result.critic
              ? (result.critic as unknown as Prisma.InputJsonValue)
              : Prisma.JsonNull,
            status: PostStatus.draft,
            aigcLabeled: true,
          },
        });
        return {
          postId: updated.id,
          status: updated.status,
          title: updated.title,
          bodyLength: updated.body.length,
          tagCount: updated.tags.length,
          cardCount: Array.isArray(updated.cards) ? updated.cards.length : 0,
          criticScore: (result.critic as { totalScore?: number } | undefined)?.totalScore,
          retries: result.retries,
        };
      },
    }),

    /** 跑 critic 诊断（不写库，只返回建议）*/
    runCritic: tool({
      description: '对 post 跑去 AI 味诊断，返回 totalScore + diffSuggestions[]（具体的 before→after 改写建议）。不直接改正文（agent 用 applyCriticDiff 决定哪些 diff 接受）。',
      inputSchema: z.object({
        postId: z.string(),
      }),
      execute: async ({ postId }) => {
        const post = await ctx.prisma.post.findFirst({
          where: { id: postId, accountId: ctx.accountId },
        });
        if (!post) throw new ToolError('post 不存在或不属于当前账号');
        const result = await criticDiagnose({
          title: post.title,
          body: post.body,
          tags: post.tags,
        });
        return {
          totalScore: result.totalScore,
          diffSuggestions: result.diffSuggestions ?? [],
        };
      },
    }),

    /** 应用 critic 给的某条 diff 到 post 正文（before→after replace-first）*/
    applyCriticDiff: tool({
      description: '应用 runCritic 返回的某一条 diff 到 post 的 title 或 body 上。before 串必须能在当前 post 里找到才能替换。建议：先读 critic.diffSuggestions[]，挑高 severity 的接受。',
      inputSchema: z.object({
        postId: z.string(),
        anchor: z.enum(['title', 'body']).default('body'),
        before: z.string().min(1).describe('要被替换的旧文本'),
        after: z.string().describe('替换后的新文本'),
      }),
      execute: async ({ postId, anchor, before, after }) => {
        const post = await ctx.prisma.post.findFirst({
          where: { id: postId, accountId: ctx.accountId },
        });
        if (!post) throw new ToolError('post 不存在或不属于当前账号');
        const current = post[anchor] as string;
        if (!current.includes(before)) {
          throw new ToolError(`${anchor} 里找不到 "${before.slice(0, 30)}"，可能已被其他改动覆盖`);
        }
        const next = current.replace(before, after);
        const updated = await ctx.prisma.post.update({
          where: { id: postId },
          data: {
            [anchor]: next,
            status: 'polishing' as const,
          },
        });
        return {
          postId: updated.id,
          anchor,
          newLength: next.length,
          status: updated.status,
        };
      },
    }),

    /** 直接修改 post 字段（agent 微调用，不会改 status 为 published）*/
    updatePostField: tool({
      description: '直接修改 post 的某个字段。可改：title / body / tags / theme / aigcLabeled。**不能改 status 为 published**（必须用 markPublished + user confirm）。',
      inputSchema: z.object({
        postId: z.string(),
        title: z.string().optional(),
        body: z.string().optional(),
        tags: z.array(z.string()).optional(),
        theme: z.string().optional(),
        aigcLabeled: z.boolean().optional(),
      }),
      execute: async (input) => {
        const post = await ctx.prisma.post.findFirst({
          where: { id: input.postId, accountId: ctx.accountId },
        });
        if (!post) throw new ToolError('post 不存在或不属于当前账号');

        const data: Prisma.PostUpdateInput = {};
        if (input.title !== undefined) data.title = input.title;
        if (input.body !== undefined) data.body = input.body;
        if (input.tags !== undefined) data.tags = input.tags;
        if (input.theme !== undefined) data.theme = input.theme;
        if (input.aigcLabeled !== undefined) data.aigcLabeled = input.aigcLabeled;

        if (Object.keys(data).length === 0) {
          throw new ToolError('updatePostField 至少要传一个字段');
        }

        const updated = await ctx.prisma.post.update({
          where: { id: input.postId },
          data,
        });
        return {
          postId: updated.id,
          updated: Object.keys(data),
          status: updated.status,
        };
      },
    }),
  };
}
