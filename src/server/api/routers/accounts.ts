// accounts router — Phase 3: 全部 scope 到当前 user
import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import {
  accountIdSchema,
  createAccountSchema,
  updateAccountSchema,
} from '@/src/schemas/account';
import { createTRPCRouter, protectedProcedure } from '../trpc';

export const accountsRouter = createTRPCRouter({
  /** 列出当前用户的所有账号 */
  list: protectedProcedure.query(async ({ ctx }) => {
    return ctx.prisma.account.findMany({
      where: { userId: ctx.userId },
      orderBy: [{ isDefault: 'desc' }, { updatedAt: 'desc' }],
    });
  }),

  /** 取单个账号（必须归属当前 user）*/
  get: protectedProcedure
    .input(accountIdSchema)
    .query(async ({ ctx, input }) => {
      const acc = await ctx.prisma.account.findFirst({
        where: { id: input.id, userId: ctx.userId },
      });
      if (!acc) throw new TRPCError({ code: 'NOT_FOUND', message: '账号不存在' });
      return acc;
    }),

  /** 默认账号（当前 user 的）*/
  getDefault: protectedProcedure.query(async ({ ctx }) => {
    let acc = await ctx.prisma.account.findFirst({
      where: { userId: ctx.userId, isDefault: true },
    });
    if (!acc) {
      acc = await ctx.prisma.account.findFirst({
        where: { userId: ctx.userId },
        orderBy: { updatedAt: 'desc' },
      });
    }
    return acc;
  }),

  /** 创建账号（自动归当前 user）*/
  create: protectedProcedure
    .input(createAccountSchema)
    .mutation(async ({ ctx, input }) => {
      const count = await ctx.prisma.account.count({ where: { userId: ctx.userId } });
      const shouldBeDefault = input.isDefault || count === 0;

      if (shouldBeDefault) {
        // 只清当前 user 的其他 default（不影响别的 user）
        await ctx.prisma.account.updateMany({
          where: { userId: ctx.userId },
          data: { isDefault: false },
        });
      }

      return ctx.prisma.account.create({
        data: { ...input, userId: ctx.userId, isDefault: shouldBeDefault },
      });
    }),

  /** 更新账号 */
  update: protectedProcedure
    .input(updateAccountSchema)
    .mutation(async ({ ctx, input }) => {
      const { id, ...data } = input;
      const existing = await ctx.prisma.account.findFirst({
        where: { id, userId: ctx.userId },
      });
      if (!existing) throw new TRPCError({ code: 'NOT_FOUND', message: '账号不存在' });

      if (data.isDefault === true) {
        await ctx.prisma.account.updateMany({
          where: { userId: ctx.userId, NOT: { id } },
          data: { isDefault: false },
        });
      }

      return ctx.prisma.account.update({ where: { id }, data });
    }),

  /** 设为默认账号 */
  setDefault: protectedProcedure
    .input(accountIdSchema)
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.prisma.account.findFirst({
        where: { id: input.id, userId: ctx.userId },
      });
      if (!existing) throw new TRPCError({ code: 'NOT_FOUND', message: '账号不存在' });

      await ctx.prisma.account.updateMany({
        where: { userId: ctx.userId, NOT: { id: input.id } },
        data: { isDefault: false },
      });

      return ctx.prisma.account.update({
        where: { id: input.id },
        data: { isDefault: true },
      });
    }),

  /** 删除账号（级联删除所有 posts / insights / banned-words override） */
  delete: protectedProcedure
    .input(accountIdSchema)
    .mutation(async ({ ctx, input }) => {
      const total = await ctx.prisma.account.count({ where: { userId: ctx.userId } });
      if (total <= 1) {
        throw new TRPCError({
          code: 'PRECONDITION_FAILED',
          message: '至少保留 1 个账号。请先新建其他账号再删除。',
        });
      }
      const existing = await ctx.prisma.account.findFirst({
        where: { id: input.id, userId: ctx.userId },
      });
      if (!existing) throw new TRPCError({ code: 'NOT_FOUND', message: '账号不存在' });

      await ctx.prisma.account.delete({ where: { id: input.id } });

      if (existing.isDefault) {
        const next = await ctx.prisma.account.findFirst({
          where: { userId: ctx.userId },
          orderBy: { updatedAt: 'desc' },
        });
        if (next) {
          await ctx.prisma.account.update({
            where: { id: next.id },
            data: { isDefault: true },
          });
        }
      }
      return { ok: true as const, deletedId: input.id };
    }),
});

void z;
