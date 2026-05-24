// 2026-05-22 v11 P1.D · 笔记数据回流 API
//
// 端点:
//   - metrics.importOne: 插件抓取单篇笔记 metrics 后 POST 上来 · 写 PostMetrics + 跑 7 死法 + 反哺 HumanSample
//   - metrics.listPublishedForSync: 给插件查可同步的已发布笔记
//   - metrics.recentVerdicts: 给 ChatPreview / dashboard 看最近笔记的 verdict 列表
//
// 接入方:chrome-extension/popup.js + background.js · 通过 /api/trpc/metrics.* 调

import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { createTRPCRouter, accountProcedure } from '../trpc';
import {
  detectVerdicts,
  computeCES,
  classifyCES,
  type MetricsLite,
  type PostContextLite,
} from '@/lib/post-analyst';
import { pickVertical } from '@/lib/vertical-module';

/** 反哺到 HumanSample 阈值:CES > 30(跟 4 月 Top 3 阈值一致 · 用户 niche 起来后调到 50+) */
const HUMAN_SAMPLE_CES_THRESHOLD = 30;

/** 粗判开头风格(跟 import-top-posts-as-samples 一致 · 后续可提到 lib 复用) */
function detectOpeningStyle(body: string): string | null {
  const head = body.slice(0, 30);
  if (/^\d|^[一二三四五六七八九十]/.test(head)) return '数字钩子';
  if (/差点|居然|没想到|反而|竟然|真的|笑死|破防/.test(head)) return '反差吐槽';
  if (/^[别不要].{0,3}[在][没X]?/.test(head) || /^别.{0,5}了/.test(head)) return '痛点提问';
  if (/你/.test(head) && /[?？]/.test(head)) return '痛点提问';
  if (/上(周|月|个|次)|今[早天晚]|昨晚|早上|下午|晚上|凌晨/.test(head)) return '场景叙事';
  if (/^[把让用]/.test(head) || /^第.次/.test(head)) return '直接动作';
  return '场景叙事';
}

export const metricsRouter = createTRPCRouter({
  /**
   * 插件抓取单篇笔记 metrics 后调
   * 写 PostMetrics(upsert · 最新数据覆盖)+ 跑 7 死法 + 自动反哺 HumanSample
   */
  importOne: accountProcedure
    .input(
      z.object({
        postId: z.string(),
        impressions: z.number().int().min(0),
        views: z.number().int().min(0),
        coverCtr: z.number().min(0).max(1).optional(),
        likes: z.number().int().min(0),
        comments: z.number().int().min(0),
        saves: z.number().int().min(0),
        follows: z.number().int().min(0).default(0),
        shares: z.number().int().min(0).default(0),
        avgWatchSeconds: z.number().min(0).optional(),
        source: z.string().default('plugin'), // 'plugin' / 'manual' / 'cron'
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const post = await ctx.prisma.post.findFirst({
        where: { id: input.postId, accountId: ctx.accountId },
      });
      if (!post) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'post 不存在或不属于当前账号' });
      }
      if (post.status !== 'published') {
        throw new TRPCError({
          code: 'PRECONDITION_FAILED',
          message: 'post 还没标记为 published · 先 markPublished',
        });
      }

      const metricsLite: MetricsLite = {
        impressions: input.impressions,
        views: input.views,
        coverCtr:
          input.coverCtr ?? (input.impressions > 0 ? input.views / input.impressions : null),
        likes: input.likes,
        comments: input.comments,
        saves: input.saves,
        follows: input.follows,
        shares: input.shares,
        avgWatchSeconds: input.avgWatchSeconds ?? null,
      };

      const cesScore = computeCES(metricsLite);
      const cesLevel = classifyCES(cesScore);

      // 1. upsert PostMetrics(单篇最新数据)
      await ctx.prisma.postMetrics.upsert({
        where: { postId: input.postId },
        create: {
          postId: input.postId,
          impressions: input.impressions,
          views: input.views,
          coverCtr: metricsLite.coverCtr,
          likes: input.likes,
          comments: input.comments,
          saves: input.saves,
          follows: input.follows,
          shares: input.shares,
          avgWatchSeconds: input.avgWatchSeconds,
          source: input.source,
          cesScore,
        },
        update: {
          impressions: input.impressions,
          views: input.views,
          coverCtr: metricsLite.coverCtr,
          likes: input.likes,
          comments: input.comments,
          saves: input.saves,
          follows: input.follows,
          shares: input.shares,
          avgWatchSeconds: input.avgWatchSeconds,
          source: input.source,
          cesScore,
          recordedAt: new Date(),
        },
      });

      // 2. 跑 7 死法识别
      const account = await ctx.prisma.account.findUnique({
        where: { id: ctx.accountId },
        select: { niches: true },
      });
      const hoursSincePublish = post.publishedAt
        ? (Date.now() - post.publishedAt.getTime()) / 3_600_000
        : undefined;
      // 2026-05-23 v11 bugfix · postNiche 应该用 post 自己内容路由 · 不是用账号 niches
      // 用账号 niches 路由 → cross_vertical 永远 false(自己跟自己比)
      const postNicheVertical = pickVertical([
        post.title ?? '',
        (post.body ?? '').slice(0, 300),
        (post.tags ?? []).join(' '),
      ].filter(Boolean));
      const accountVertical = pickVertical(account?.niches ?? []);
      const postCtx: PostContextLite = {
        contentForm: post.contentForm,
        videoDurationSec: post.videoDurationSec,
        accountNiches: account?.niches ?? [],
        accountVertical,
        postNiche: postNicheVertical,
        hoursSincePublish,
      };
      const verdicts = detectVerdicts(metricsLite, postCtx);

      // 3. 反哺 HumanSample(若 CES > 30 + body 非空 + 未入库)
      let humanSampleCreated = false;
      if (cesScore >= HUMAN_SAMPLE_CES_THRESHOLD && (post.body ?? '').length >= 200) {
        const existing = await ctx.prisma.humanSample.findFirst({
          where: {
            source: 'self_top',
            title: post.title,
            accountId: ctx.accountId,
          },
        });
        if (!existing) {
          const vertical = pickVertical(account?.niches ?? []);
          const openingStyle = detectOpeningStyle(post.body ?? '');
          await ctx.prisma.humanSample.create({
            data: {
              accountId: ctx.accountId,
              source: 'self_top',
              vertical,
              skeleton: post.skeleton ?? null,
              openingStyle,
              title: post.title,
              body: (post.body ?? '').slice(0, 1500),
              ces: cesScore,
              saves: input.saves,
              notes: `自动反哺 · 来源 post.id=${post.id} · CES=${Math.round(cesScore)} · 反哺时 metrics 来源:${input.source}`,
              manualVerified: true, // 数据证明的笔记 · 默认 verified
              enabled: true,
            },
          });
          humanSampleCreated = true;
        }
      }

      return {
        ok: true as const,
        postId: input.postId,
        metrics: {
          impressions: input.impressions,
          views: input.views,
          cesScore: Math.round(cesScore),
          cesLevel: cesLevel.level,
          cesLabel: cesLevel.label,
        },
        verdicts,
        humanSampleCreated,
        message: humanSampleCreated
          ? `✓ 数据已写入 · CES ${Math.round(cesScore)} ${cesLevel.label} · 已反哺到样本库`
          : `✓ 数据已写入 · CES ${Math.round(cesScore)} ${cesLevel.label}` +
            (verdicts.length > 0 ? ` · ⚠️ 发现 ${verdicts.length} 个死法` : ''),
      };
    }),

  /**
   * 给插件查可同步的 published 笔记
   * 返回最近 30 天发布的 · 带最后一次抓取时间(给用户判断是否再抓)
   */
  listPublishedForSync: accountProcedure.query(async ({ ctx }) => {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 3600_000);
    const posts = await ctx.prisma.post.findMany({
      where: {
        accountId: ctx.accountId,
        status: 'published',
        publishedAt: { gte: thirtyDaysAgo },
      },
      include: {
        metrics: true,
      },
      orderBy: { publishedAt: 'desc' },
      take: 50,
    });
    return posts.map((p) => ({
      id: p.id,
      title: p.title,
      contentForm: p.contentForm,
      videoType: p.videoType,
      publishedAt: p.publishedAt,
      lastSyncAt: p.metrics?.recordedAt ?? null,
      lastSyncSource: p.metrics?.source ?? null,
      cesScore: p.metrics?.cesScore ?? null,
      impressions: p.metrics?.impressions ?? null,
    }));
  }),

  /**
   * 最近笔记的 verdict 列表 · 给 dashboard / ChatPreview 看
   * 跑实时:看每篇 PostMetrics + post 上下文重新算 verdict
   */
  recentVerdicts: accountProcedure
    .input(z.object({ limit: z.number().int().min(1).max(50).default(20) }).optional())
    .query(async ({ ctx, input }) => {
      const limit = input?.limit ?? 20;
      const posts = await ctx.prisma.post.findMany({
        where: {
          accountId: ctx.accountId,
          status: 'published',
          metrics: { isNot: null },
        },
        include: { metrics: true },
        orderBy: { publishedAt: 'desc' },
        take: limit,
      });
      const account = await ctx.prisma.account.findUnique({
        where: { id: ctx.accountId },
        select: { niches: true },
      });

      return posts.map((p) => {
        const m = p.metrics;
        if (!m) return null;
        const metricsLite: MetricsLite = {
          impressions: m.impressions ?? 0,
          views: m.views ?? 0,
          coverCtr: m.coverCtr,
          likes: m.likes ?? 0,
          comments: m.comments ?? 0,
          saves: m.saves ?? 0,
          follows: m.follows ?? 0,
          shares: m.shares ?? 0,
          avgWatchSeconds: m.avgWatchSeconds,
        };
        // 2026-05-23 v11 bugfix · postNiche 用 post 自己内容路由
        const postNicheVertical = pickVertical([
          p.title ?? '',
          (p.body ?? '').slice(0, 300),
          (p.tags ?? []).join(' '),
        ].filter(Boolean));
        const accountVerticalForP = pickVertical(account?.niches ?? []);
        const ctxLite: PostContextLite = {
          contentForm: p.contentForm,
          videoDurationSec: p.videoDurationSec,
          accountNiches: account?.niches ?? [],
          accountVertical: accountVerticalForP,
          postNiche: postNicheVertical,
          hoursSincePublish: p.publishedAt
            ? (Date.now() - p.publishedAt.getTime()) / 3_600_000
            : undefined,
        };
        const verdicts = detectVerdicts(metricsLite, ctxLite);
        return {
          postId: p.id,
          title: p.title,
          cesScore: Math.round(m.cesScore ?? 0),
          cesLevel: classifyCES(m.cesScore ?? 0),
          verdicts,
        };
      });
    }),
});
