// Agent tools: 查询类（5 个）
// 设计原则：
//   - description 写给 agent 看（不是给开发者），说清"什么时候调"
//   - input/output schema 用 zod，agent 编出非法参数会被驳回
//   - 复用 v2 已有的 prisma 查询模式（不重写业务逻辑）
import { tool } from 'ai';
import { z } from 'zod';
import type { AgentCtx } from '../types';
import { computeCES } from '@/lib/metrics';

// 共享 input schema（让 tool 调用看起来更一致）
const optionalLimit = z.number().int().min(1).max(50).default(10);

export function buildQueryTools(ctx: AgentCtx) {
  return {
    /** 列出当前账号最近 N 篇 published post + 它们的 metrics + CES */
    listRecentPublishedPosts: tool({
      description: '查询当前小红书账号最近 N 篇已发布的笔记，返回标题、发布日、9 项指标、CES 分。用于：(1) 选题前看历史表现 (2) 找 TOP/LOW 笔记参考 (3) 给用户做趋势分析。注意只返回 status="published" 的笔记。',
      inputSchema: z.object({
        limit: optionalLimit.describe('返回多少篇，默认 10，最多 50'),
        sortBy: z.enum(['publishedAt', 'ces']).default('publishedAt')
          .describe('排序：publishedAt=按发布日倒序；ces=按 CES 总分倒序（找爆款用 ces）'),
      }),
      execute: async ({ limit, sortBy }) => {
        const posts = await ctx.prisma.post.findMany({
          where: { accountId: ctx.accountId, status: 'published' },
          include: { metrics: true },
          orderBy: { publishedAt: 'desc' },
          take: 50,
        });
        const enriched = posts.map(p => {
          const m = p.metrics;
          const ces = m ? computeCES({
            impressions: m.impressions ?? undefined,
            views: m.views ?? undefined,
            coverCtr: m.coverCtr ?? undefined,
            likes: m.likes ?? undefined,
            comments: m.comments ?? undefined,
            saves: m.saves ?? undefined,
            follows: m.follows ?? undefined,
            shares: m.shares ?? undefined,
            avgWatchSeconds: m.avgWatchSeconds ?? undefined,
            recordedAt: m.recordedAt.toISOString(),
          }) : 0;
          return {
            id: p.id,
            title: p.title,
            tags: p.tags,
            skeleton: p.skeleton,
            theme: p.theme,
            publishedAt: p.publishedAt?.toISOString() ?? null,
            ces,
            metrics: m ? {
              impressions: m.impressions, views: m.views, coverCtr: m.coverCtr,
              likes: m.likes, comments: m.comments, saves: m.saves,
              follows: m.follows, shares: m.shares, avgWatchSeconds: m.avgWatchSeconds,
            } : null,
          };
        });
        const sorted = sortBy === 'ces'
          ? enriched.sort((a, b) => b.ces - a.ces)
          : enriched;
        return sorted.slice(0, limit);
      },
    }),

    /** 取单篇 post 详情（含 brief/cards/critic）*/
    getPost: tool({
      description: '查询某一篇 post 的完整信息：标题、正文、标签、图卡、brief、critic 评分、metrics。用于深入分析某条笔记或基于它做修改。',
      inputSchema: z.object({
        postId: z.string().describe('post id，如 post-33'),
      }),
      execute: async ({ postId }) => {
        const p = await ctx.prisma.post.findFirst({
          where: { id: postId, accountId: ctx.accountId },
          include: { metrics: true },
        });
        if (!p) return { error: 'post 不存在或不属于当前账号' };
        return {
          id: p.id,
          title: p.title,
          body: p.body,
          tags: p.tags,
          theme: p.theme,
          status: p.status,
          skeleton: p.skeleton,
          publishedAt: p.publishedAt?.toISOString() ?? null,
          aigcLabeled: p.aigcLabeled,
          cards: p.cards,
          brief: p.brief,
          critic: p.critic,
          metrics: p.metrics,
        };
      },
    }),

    /** 账号统计：均 CES / 均 likes 等，用于跟单篇做对比 */
    accountStats: tool({
      description: '当前账号最近 20 篇 published 笔记的均值统计（均 CES / 均 likes / 均 saves 等）。用于回答"这篇比账号均值高/低多少"。可选 excludePostId 排除自身。',
      inputSchema: z.object({
        excludePostId: z.string().optional().describe('排除某 post（计算均值时不算它，比如对比自己）'),
      }),
      execute: async ({ excludePostId }) => {
        const posts = await ctx.prisma.post.findMany({
          where: {
            accountId: ctx.accountId,
            status: 'published',
            ...(excludePostId ? { id: { not: excludePostId } } : {}),
          },
          include: { metrics: true },
          orderBy: { publishedAt: 'desc' },
          take: 20,
        });
        const withM = posts.filter(p => p.metrics);
        const n = withM.length;
        if (n === 0) return { count: 0 };
        const sum = (k: 'likes' | 'saves' | 'comments' | 'shares' | 'follows' | 'impressions' | 'views') =>
          withM.reduce((s, p) => s + (p.metrics?.[k] ?? 0), 0);
        const ces = withM.reduce((s, p) => {
          const m = p.metrics!;
          return s + (m.likes ?? 0) + (m.saves ?? 0)
            + (m.comments ?? 0) * 4 + (m.shares ?? 0) * 4
            + (m.follows ?? 0) * 8;
        }, 0);
        return {
          count: n,
          avgCES: Math.round(ces / n),
          avgLikes: Math.round(sum('likes') / n),
          avgSaves: Math.round(sum('saves') / n),
          avgComments: Math.round(sum('comments') / n),
          avgShares: Math.round(sum('shares') / n),
          avgFollows: Math.round(sum('follows') / n),
          avgImpressions: Math.round(sum('impressions') / n),
          avgViews: Math.round(sum('views') / n),
        };
      },
    }),

    /** 取最新「今日 AI 建议」(do/avoid/tryNew) */
    getDailyInsight: tool({
      description: '查询当前账号最新的"今日 AI 建议"。返回 do / avoid / tryNew 三类建议 + topPerformers 列表。用于选题前参考。可能没有（首次使用时返回 null）。',
      inputSchema: z.object({}),
      execute: async () => {
        const insight = await ctx.prisma.dailyInsight.findFirst({
          where: { accountId: ctx.accountId },
          orderBy: { createdAt: 'desc' },
        });
        if (!insight) return null;
        return {
          date: insight.date,
          summary: insight.summary,
          topPerformers: insight.topPerformers,
          suggestions: insight.suggestions,
        };
      },
    }),

    /** 当前账号的人设（agent 常用，写新稿时要参考）*/
    getCurrentAccount: tool({
      description: '查询当前选中的小红书账号的完整人设：name / slogan / positioning / audience / voice / niches / avoidList / goals。所有写作 agent 应该在开工前调一次，确保新稿符合品牌调性。',
      inputSchema: z.object({}),
      execute: async () => {
        const acc = await ctx.prisma.account.findFirst({
          where: { id: ctx.accountId, userId: ctx.userId },
        });
        if (!acc) return { error: 'account 不存在' };
        return {
          id: acc.id,
          name: acc.name,
          slogan: acc.slogan,
          positioning: acc.positioning,
          audience: acc.audience,
          voice: acc.voice,
          niches: acc.niches,
          avoidList: acc.avoidList,
          goals: acc.goals,
        };
      },
    }),
  };
}
