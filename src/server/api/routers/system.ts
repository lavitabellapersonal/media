// system router：健康检查 + DB 探活 + 手动触发 cron 任务
import { z } from 'zod';
import { createTRPCRouter, publicProcedure } from '../trpc';
import { runReminderNow } from '../../lib/cron';

export const systemRouter = createTRPCRouter({
  /** 纯 echo，验证 tRPC 连通 */
  hello: publicProcedure
    .input(z.object({ name: z.string().optional() }).optional())
    .query(({ input }) => {
      return {
        greeting: `hello ${input?.name ?? 'world'}`,
        timestamp: Date.now(),
      };
    }),

  /** DB 探活：返回各表 row count */
  ping: publicProcedure.query(async ({ ctx }) => {
    const [accounts, posts, insights] = await Promise.all([
      ctx.prisma.account.count(),
      ctx.prisma.post.count(),
      ctx.prisma.dailyInsight.count(),
    ]);
    return {
      status: 'ok' as const,
      db: {
        accounts,
        posts,
        insights,
      },
      serverTime: new Date().toISOString(),
    };
  }),

  /** 手动触发 9am 提醒（调试用） */
  triggerDailyReminder: publicProcedure.mutation(async () => {
    await runReminderNow();
    return { ok: true as const };
  }),
});
