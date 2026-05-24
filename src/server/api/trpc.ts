// tRPC 基础设施：context + initTRPC + 中间件
import { initTRPC, TRPCError } from '@trpc/server';
import { ZodError } from 'zod';
import superjson from 'superjson';
import { prisma } from '../db';
import {
  readSessionCookie,
  verifySession,
  readBearerToken,
  hashApiToken,
} from '../lib/auth';

/**
 * 上下文：每个请求独立创建
 * 携带 Prisma client + Request（读 cookie） + resHeaders（登录 Set-Cookie 回写）
 *
 * 2026-05-23 v11 P2 · 同时支持 API token(浏览器扩展用)
 *   - 优先看 Authorization: Bearer xhs_ext_xxx 头部
 *   - 没有 token 才看 cookie session
 *   - token 用户的 currentAccountId 自动选 user.accounts 里的 default account(扩展端无法切换)
 */
export async function createTRPCContext(opts: { req?: Request; resHeaders?: Headers }) {
  const cookieHeader = opts.req?.headers.get('cookie') ?? '';
  const authHeader = opts.req?.headers.get('authorization') ?? null;

  // currentAccountId（小红书人设切换 · 仅 cookie 模式用)
  const acctMatch = cookieHeader.match(/(?:^|;\s*)currentAccountId=([^;]+)/);
  let currentAccountId = acctMatch ? decodeURIComponent(acctMatch[1]) : null;

  let userId: string | null = null;
  let viaToken = false;

  // 2026-05-23 v11 P2 · 优先 API token 认证
  const bearer = readBearerToken(authHeader);
  if (bearer) {
    const tokenHash = hashApiToken(bearer);
    const apiToken = await prisma.apiToken.findUnique({
      where: { tokenHash },
      select: { id: true, userId: true, revoked: true },
    });
    if (apiToken && !apiToken.revoked) {
      userId = apiToken.userId;
      viaToken = true;
      // 标记 lastUsedAt(异步 · 不阻塞请求)
      prisma.apiToken
        .update({ where: { id: apiToken.id }, data: { lastUsedAt: new Date() } })
        .catch(() => {});
      // token 用户自动取 default account(没有 cookie 切账号机制)
      if (!currentAccountId) {
        const defAcc = await prisma.account.findFirst({
          where: { userId, isDefault: true },
          select: { id: true },
          orderBy: { updatedAt: 'desc' },
        });
        if (defAcc) {
          currentAccountId = defAcc.id;
        } else {
          // fallback:用户最近更新的账号
          const anyAcc = await prisma.account.findFirst({
            where: { userId },
            select: { id: true },
            orderBy: { updatedAt: 'desc' },
          });
          if (anyAcc) currentAccountId = anyAcc.id;
        }
      }
    }
  }

  // Phase 3 · cookie session(fallback · 同源浏览器登录走这条)
  if (!userId) {
    const sessionToken = readSessionCookie(cookieHeader);
    const session = verifySession(sessionToken);
    userId = session?.uid ?? null;
  }

  return {
    prisma,
    req: opts.req,
    resHeaders: opts.resHeaders,
    currentAccountId,
    userId,
    /** 2026-05-23 v11 P2 · 标记本次请求是 token 还是 cookie 来的(给 router 决定权限/限流) */
    viaToken,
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
 * 2026-05-24 v13 P0.2 / P2.1 · admin 角色判定
 *   - env ADMIN_USERNAMES 是逗号分隔列表(如 "weiqi,zhangsan")
 *   - 当前 user.username 在列表里 = admin
 *   - 用于:邀请码 CRUD / 用户管理 / 用量统计 等敏感操作
 */
export const isAdminProcedure = t.procedure.use(async ({ ctx, next }) => {
  if (!ctx.userId) {
    throw new TRPCError({ code: 'UNAUTHORIZED', message: '请先登录' });
  }
  const adminUsernames = (process.env.ADMIN_USERNAMES ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (adminUsernames.length === 0) {
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message: 'ADMIN_USERNAMES env 未配置 · 没有人能调 admin endpoints',
    });
  }
  const user = await ctx.prisma.user.findUnique({
    where: { id: ctx.userId },
    select: { username: true },
  });
  if (!user || !adminUsernames.includes(user.username)) {
    throw new TRPCError({ code: 'FORBIDDEN', message: '需要 admin 权限' });
  }
  return next({ ctx: { ...ctx, userId: ctx.userId, isAdmin: true } });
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
