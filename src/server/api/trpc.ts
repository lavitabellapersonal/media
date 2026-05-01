// tRPC 基础设施：context + initTRPC + 中间件
import { initTRPC, TRPCError } from '@trpc/server';
import { ZodError } from 'zod';
import superjson from 'superjson';
import { prisma } from '../db';
import { readSessionCookie, verifySession } from '../lib/auth';

/**
 * 上下文：每个请求独立创建
 * 携带 Prisma client + Request（读 cookie） + resHeaders（登录 Set-Cookie 回写）
 */
export async function createTRPCContext(opts: { req?: Request; resHeaders?: Headers }) {
  const cookieHeader = opts.req?.headers.get('cookie') ?? '';

  // currentAccountId（小红书人设切换）
  const acctMatch = cookieHeader.match(/(?:^|;\s*)currentAccountId=([^;]+)/);
  const currentAccountId = acctMatch ? decodeURIComponent(acctMatch[1]) : null;

  // Phase 3 · 登录用户 session
  const sessionToken = readSessionCookie(cookieHeader);
  const session = verifySession(sessionToken);
  const userId = session?.uid ?? null;

  return {
    prisma,
    req: opts.req,
    resHeaders: opts.resHeaders,
    currentAccountId,
    userId,
  };
}

export type Context = Awaited<ReturnType<typeof createTRPCContext>>;

const t = initTRPC.context<Context>().create({
  transformer: superjson,
  errorFormatter({ shape, error }) {
    return {
      ...shape,
      data: {
        ...shape.data,
        zodError:
          error.cause instanceof ZodError ? error.cause.flatten() : null,
      },
    };
  },
});

/** tRPC router 构造器 */
export const createTRPCRouter = t.router;
export const mergeRouters = t.mergeRouters;

/** 公开 procedure（不需要账号上下文）*/
export const publicProcedure = t.procedure;

/** Phase 3 · 仅要求已登录；不要求选定 account */
export const protectedProcedure = t.procedure.use(async ({ ctx, next }) => {
  if (!ctx.userId) {
    throw new TRPCError({ code: 'UNAUTHORIZED', message: '请先登录' });
  }
  return next({
    ctx: { ...ctx, userId: ctx.userId },
  });
});

/**
 * 需要 currentAccountId 上下文的 procedure
 * Phase 3: 同时要求已登录 + 校验 account 归属当前 user
 */
export const accountProcedure = t.procedure.use(async ({ ctx, next }) => {
  if (!ctx.userId) {
    throw new TRPCError({ code: 'UNAUTHORIZED', message: '请先登录' });
  }
  if (!ctx.currentAccountId) {
    throw new TRPCError({
      code: 'PRECONDITION_FAILED',
      message: '请先选择小红书账号（或在 /settings/accounts 新建一个）',
    });
  }
  // 所有权检查：账号必须归属当前用户
  const acc = await ctx.prisma.account.findUnique({
    where: { id: ctx.currentAccountId },
    select: { userId: true },
  });
  if (!acc) {
    throw new TRPCError({ code: 'NOT_FOUND', message: '账号不存在' });
  }
  if (acc.userId !== ctx.userId) {
    throw new TRPCError({ code: 'FORBIDDEN', message: '该账号不属于当前用户' });
  }
  return next({
    ctx: {
      ...ctx,
      userId: ctx.userId,
      accountId: ctx.currentAccountId,
    },
  });
});
