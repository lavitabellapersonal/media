// insights router
import { TRPCError } from '@trpc/server';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { createTRPCRouter, accountProcedure } from '../trpc';
import { generateDailyInsight, generateDailyInsightFromDelta } from '../../lib/insights';

function todayStr(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const insightsRouter = createTRPCRouter({
  /** 取最新 1 条（不限日期）— 在 /topic 顶部展示 */
  latest: accountProcedure.query(async ({ ctx }) => {
    return ctx.prisma.dailyInsight.findFirst({
      where: { accountId: ctx.accountId },
      orderBy: { createdAt: 'desc' },
    });
  }),

  /** 按天列出（历史页用）*/
  listByDate: accountProcedure
    .input(z.object({ limit: z.number().int().min(1).max(60).default(30) }).default({ limit: 30 }))
    .query(async ({ ctx, input }) => {
      return ctx.prisma.dailyInsight.findMany({
        where: { accountId: ctx.accountId },
        orderBy: { date: 'desc' },
        take: input.limit,
      });
    }),

  /** 生成今日 insight（upsert by (date, accountId)）*/
  generate: accountProcedure.mutation(async ({ ctx }) => {
    const payload = await generateDailyInsight(ctx.accountId);
    const date = todayStr();

    const saved = await ctx.prisma.dailyInsight.upsert({
      where: { date_accountId: { date, accountId: ctx.accountId } },
      create: {
        date,
        accountId: ctx.accountId,
        summary: payload.summary,
        topPerformers: payload.topPerformers,
        suggestions: payload.suggestions as unknown as Prisma.InputJsonValue,
      },
      update: {
        summary: payload.summary,
        topPerformers: payload.topPerformers,
        suggestions: payload.suggestions as unknown as Prisma.InputJsonValue,
      },
    });

    return saved;
  }),

  /** Phase B · 基于今日/昨日快照 delta 生成 insight；若无昨日快照退化到 generate */
  generateFromDiff: accountProcedure.mutation(async ({ ctx }) => {
    const date = todayStr();
    const { payload, delta } = await generateDailyInsightFromDelta(ctx.accountId, date);

    const saved = await ctx.prisma.dailyInsight.upsert({
      where: { date_accountId: { date, accountId: ctx.accountId } },
      create: {
        date,
        accountId: ctx.accountId,
        summary: payload.summary,
        topPerformers: payload.topPerformers,
        suggestions: payload.suggestions as unknown as Prisma.InputJsonValue,
      },
      update: {
        summary: payload.summary,
        topPerformers: payload.topPerformers,
        suggestions: payload.suggestions as unknown as Prisma.InputJsonValue,
      },
    });

    return { insight: saved, delta };
  }),

  /** Phase B · 取今日 delta（不调 LLM，只算数字）*/
  latestDelta: accountProcedure.query(async ({ ctx }) => {
    const date = todayStr();
    const snapClient = (ctx.prisma as unknown as {
      metricsSnapshot?: {
        findUnique: (args: unknown) => Promise<{ rows: unknown } | null>;
        findFirst: (args: unknown) => Promise<{ date: string; rows: unknown } | null>;
      };
    }).metricsSnapshot;
    if (!snapClient) return null;
    const today = await snapClient.findUnique({
      where: { accountId_date: { accountId: ctx.accountId, date } },
    });
    if (!today) return null;
    const prev = await snapClient.findFirst({
      where: { accountId: ctx.accountId, date: { lt: date } },
      orderBy: { date: 'desc' },
    });
    // 动态加载避免循环依赖
    const { computeDelta } = await import('../../lib/insights');
    const todayRows = (today.rows as unknown as Array<{ postId: string; title: string; ces: number; likes?: number; impressions?: number }>) ?? [];
    const prevRows = prev ? ((prev.rows as unknown as typeof todayRows) ?? []) : null;
    const { summary } = computeDelta(todayRows, prevRows);
    return {
      date,
      comparedTo: prev?.date ?? null,
      totalPosts: summary.totalPosts,
      risers: summary.risers,
      fallers: summary.fallers,
      newPosts: summary.newPosts,
    };
  }),

  /** 删除一条（历史页清理用）*/
  delete: accountProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.prisma.dailyInsight.findUnique({ where: { id: input.id } });
      if (!existing || existing.accountId !== ctx.accountId) {
        throw new TRPCError({ code: 'NOT_FOUND' });
      }
      await ctx.prisma.dailyInsight.delete({ where: { id: input.id } });
      return { ok: true as const };
    }),
});
