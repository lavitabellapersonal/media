// Phase 3 · 登录 / 注册 / 登出 / me
import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import { createTRPCRouter, publicProcedure } from '../trpc';
import {
  hashPassword, verifyPassword,
  signSession, buildSetCookie, buildClearCookie,
  DEFAULT_TTL_SECONDS,
} from '../../lib/auth';

/** 注册时的 Account 人设字段（对齐 accountSchema） */
const accountInitSchema = z.object({
  name: z.string().min(1).max(40),
  slogan: z.string().default(''),
  positioning: z.string().min(1).max(200),
  audience: z.string().default(''),
  voice: z.string().default(''),
  niches: z.array(z.string()).min(1).max(20),
  avoidList: z.array(z.string()).default([]),
  goals: z.string().default(''),
});

function setSessionCookie(resHeaders: Headers | undefined, userId: string) {
  if (!resHeaders) return;
  const token = signSession({
    uid: userId,
    exp: Math.floor(Date.now() / 1000) + DEFAULT_TTL_SECONDS,
  });
  resHeaders.append('Set-Cookie', buildSetCookie(token));
}

export const authRouter = createTRPCRouter({
  /** 当前登录用户（未登录返回 null，不抛错）*/
  me: publicProcedure.query(async ({ ctx }) => {
    if (!ctx.userId) return null;
    const user = await ctx.prisma.user.findUnique({
      where: { id: ctx.userId },
      select: { id: true, username: true, displayName: true, createdAt: true },
    });
    return user ?? null;
  }),

  /** 登录 */
  login: publicProcedure
    .input(z.object({
      username: z.string().min(3).max(20),
      password: z.string().min(6),
    }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.prisma.user.findUnique({
        where: { username: input.username },
      });
      // 脱敏：用户名错 vs 密码错统一返回同一提示
      const ok = user ? await verifyPassword(input.password, user.passwordHash) : false;
      if (!user || !ok) {
        throw new TRPCError({ code: 'UNAUTHORIZED', message: '用户名或密码错误' });
      }
      setSessionCookie(ctx.resHeaders, user.id);
      // 登录时也默认把用户的 default account 设为当前
      const defAcc = await ctx.prisma.account.findFirst({
        where: { userId: user.id, isDefault: true },
        select: { id: true },
      }) ?? await ctx.prisma.account.findFirst({
        where: { userId: user.id },
        select: { id: true },
        orderBy: { createdAt: 'asc' },
      });
      if (defAcc && ctx.resHeaders) {
        ctx.resHeaders.append(
          'Set-Cookie',
          `currentAccountId=${encodeURIComponent(defAcc.id)}; Path=/; Max-Age=${DEFAULT_TTL_SECONDS}; SameSite=Lax`,
        );
      }
      return {
        user: { id: user.id, username: user.username, displayName: user.displayName },
        accountId: defAcc?.id ?? null,
      };
    }),

  /** 注册（同时建 User + 首个 Account 人设）*/
  register: publicProcedure
    .input(z.object({
      username: z.string().min(3).max(20).regex(/^[a-zA-Z0-9_-]+$/, '用户名只能含字母、数字、下划线、短横线'),
      password: z.string().min(6).max(64),
      displayName: z.string().max(40).optional(),
      account: accountInitSchema,
    }))
    .mutation(async ({ ctx, input }) => {
      // 重名检查
      const existing = await ctx.prisma.user.findUnique({
        where: { username: input.username },
      });
      if (existing) {
        throw new TRPCError({ code: 'CONFLICT', message: '用户名已存在，请换一个' });
      }

      const passwordHash = await hashPassword(input.password);

      const { user, account } = await ctx.prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            username: input.username,
            passwordHash,
            displayName: input.displayName ?? input.username,
          },
        });
        const account = await tx.account.create({
          data: {
            ...input.account,
            userId: user.id,
            isDefault: true,
          },
        });
        return { user, account };
      });

      setSessionCookie(ctx.resHeaders, user.id);
      if (ctx.resHeaders) {
        ctx.resHeaders.append(
          'Set-Cookie',
          `currentAccountId=${encodeURIComponent(account.id)}; Path=/; Max-Age=${DEFAULT_TTL_SECONDS}; SameSite=Lax`,
        );
      }

      return {
        user: { id: user.id, username: user.username, displayName: user.displayName },
        accountId: account.id,
      };
    }),

  /** 登出 */
  logout: publicProcedure.mutation(async ({ ctx }) => {
    if (ctx.resHeaders) {
      ctx.resHeaders.append('Set-Cookie', buildClearCookie());
      ctx.resHeaders.append(
        'Set-Cookie',
        `currentAccountId=; Path=/; Max-Age=0; SameSite=Lax`,
      );
    }
    return { ok: true as const };
  }),
});
