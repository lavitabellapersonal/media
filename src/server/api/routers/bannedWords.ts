// bannedWords router — 违禁词词典查询 / 账号级 override 读写
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { createTRPCRouter, publicProcedure, accountProcedure } from '../trpc';
import {
  DEFAULT_CATEGORIES,
  EMPTY_OVERRIDE,
  buildDict,
  type UserDictOverride,
  type Severity,
} from '@/lib/banned-words';

const severitySchema = z.enum(['block', 'warn']);

const overrideSchema: z.ZodType<UserDictOverride> = z.object({
  disabledWords: z.array(z.string()),
  severityOverrides: z.record(z.string(), severitySchema),
  customWords: z.array(z.object({
    word: z.string(),
    severity: severitySchema,
  })),
});

async function readOverride(
  prisma: Prisma.TransactionClient | typeof import('../../db').prisma,
  accountId: string | null,
): Promise<UserDictOverride> {
  // 优先按账号取；若无则取全局（accountId=null）
  const row = accountId
    ? await (prisma as typeof import('../../db').prisma).bannedWordsOverride.findFirst({
        where: { accountId },
      })
    : await (prisma as typeof import('../../db').prisma).bannedWordsOverride.findFirst({
        where: { accountId: null },
      });
  if (!row) return { ...EMPTY_OVERRIDE, customWords: [] };
  return {
    disabledWords: (row.disabledWords as string[]) ?? [],
    severityOverrides: (row.severityOverrides as Record<string, Severity>) ?? {},
    customWords: (row.customWords as UserDictOverride['customWords']) ?? [],
  };
}

export const bannedWordsRouter = createTRPCRouter({
  /** 拿默认分类（不含 override）*/
  categories: publicProcedure.query(() => ({
    categories: DEFAULT_CATEGORIES,
  })),

  /** 拿当前账号（或全局）合并后的运行时词典 */
  getDict: publicProcedure.query(async ({ ctx }) => {
    const override = await readOverride(ctx.prisma, ctx.currentAccountId);
    return { dict: buildDict(override), override };
  }),

  /** 拿当前账号的 override 原始数据（用于设置页）*/
  getOverride: accountProcedure.query(async ({ ctx }) => {
    const override = await readOverride(ctx.prisma, ctx.accountId);
    return override;
  }),

  /** 写 override（upsert 账号维度）*/
  upsertOverride: accountProcedure
    .input(overrideSchema)
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.prisma.bannedWordsOverride.findFirst({
        where: { accountId: ctx.accountId },
      });
      if (existing) {
        return ctx.prisma.bannedWordsOverride.update({
          where: { id: existing.id },
          data: {
            disabledWords: input.disabledWords,
            severityOverrides: input.severityOverrides as Prisma.InputJsonValue,
            customWords: input.customWords as unknown as Prisma.InputJsonValue,
          },
        });
      }
      return ctx.prisma.bannedWordsOverride.create({
        data: {
          accountId: ctx.accountId,
          disabledWords: input.disabledWords,
          severityOverrides: input.severityOverrides as Prisma.InputJsonValue,
          customWords: input.customWords as unknown as Prisma.InputJsonValue,
        },
      });
    }),
});
