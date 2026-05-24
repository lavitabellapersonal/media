// Phase 3 · 登录 / 注册 / 登出 / me
// 2026-05-23 v11 P2 · 新增 API Token CRUD(浏览器扩展用)
import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import { createTRPCRouter, publicProcedure, protectedProcedure, isAdminProcedure } from '../trpc';
import {
  hashPassword, verifyPassword,
  signSession, buildSetCookie, buildClearCookie,
  DEFAULT_TTL_SECONDS,
  generateApiToken, hashApiToken,
} from '../../lib/auth';
import {
  checkLogin, recordLoginFail, clearLoginFails, buildLoginKey,
} from '../../lib/rate-limit';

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
  /** 当前登录用户（未登录返回 null，不抛错）· 2026-05-25 加 isAdmin 给前端菜单条件渲染 */
  me: publicProcedure.query(async ({ ctx }) => {
    if (!ctx.userId) return null;
    const user = await ctx.prisma.user.findUnique({
      where: { id: ctx.userId },
      select: { id: true, username: true, displayName: true, createdAt: true },
    });
    if (!user) return null;
    const adminUsernames = (process.env.ADMIN_USERNAMES ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const isAdmin = adminUsernames.includes(user.username);
    return { ...user, isAdmin };
  }),

  /** 登录 · 2026-05-24 v13 P0.4 加 5 次失败锁 15 分钟 */
  login: publicProcedure
    .input(z.object({
      username: z.string().min(3).max(20),
      password: z.string().min(6),
    }))
    .mutation(async ({ ctx, input }) => {
      // 取 IP(优先 x-forwarded-for · 否则 fallback)
      const ip =
        ctx.req?.headers.get('x-forwarded-for')?.split(',')[0].trim() ??
        ctx.req?.headers.get('x-real-ip') ??
        'unknown';
      const rlKey = buildLoginKey(ip, input.username);

      // 先查锁状态
      const preCheck = checkLogin(rlKey);
      if (!preCheck.ok) {
        throw new TRPCError({
          code: 'TOO_MANY_REQUESTS',
          message: `登录失败次数过多 · 已锁定 · 请 ${Math.ceil((preCheck.retryAfterSec ?? 0) / 60)} 分钟后再试`,
        });
      }

      const user = await ctx.prisma.user.findUnique({
        where: { username: input.username },
      });
      // 脱敏:用户名错 vs 密码错统一返回同一提示
      const ok = user ? await verifyPassword(input.password, user.passwordHash) : false;
      if (!user || !ok) {
        const r = recordLoginFail(rlKey);
        if (!r.ok) {
          throw new TRPCError({
            code: 'TOO_MANY_REQUESTS',
            message: `登录失败次数过多 · 锁定 ${Math.ceil((r.retryAfterSec ?? 0) / 60)} 分钟`,
          });
        }
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: `用户名或密码错误 · 还能再试 ${r.remaining} 次`,
        });
      }
      // 登录成功 · 清掉失败计数
      clearLoginFails(rlKey);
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

  /** 注册（同时建 User + 首个 Account 人设）· 2026-05-24 v13 P0.2 加 inviteCode 必填 */
  register: publicProcedure
    .input(z.object({
      /** 2026-05-24 v13 · 邀请码必填 · 防陌生人注册 */
      inviteCode: z.string().min(6).max(30),
      username: z.string().min(3).max(20).regex(/^[a-zA-Z0-9_-]+$/, '用户名只能含字母、数字、下划线、短横线'),
      /** 密码 6+ · 跟登录接口对齐(用户偏好简短) */
      password: z.string().min(6).max(64),
      displayName: z.string().max(40).optional(),
      account: accountInitSchema,
    }))
    .mutation(async ({ ctx, input }) => {
      // 2026-05-24 v13 P0.2 · 邀请码校验(必须存在 + 未使用 + 未过期 + 未撤销)
      const invite = await ctx.prisma.inviteCode.findUnique({
        where: { code: input.inviteCode },
      });
      if (!invite) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: '邀请码无效 · 请确认输入正确' });
      }
      if (invite.revoked) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: '邀请码已被撤销' });
      }
      if (invite.usedByUserId) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: '邀请码已被使用 · 一次性使用 · 请向 admin 索要新邀请码' });
      }
      if (invite.expiresAt < new Date()) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: '邀请码已过期 · 请向 admin 索要新邀请码' });
      }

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
        // 标记邀请码使用
        await tx.inviteCode.update({
          where: { id: invite.id },
          data: { usedByUserId: user.id, usedAt: new Date() },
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

  // ============================================================
  // 2026-05-23 v11 P2 · API Token CRUD(浏览器扩展用)
  // ============================================================

  /** 列出当前用户的所有 API token(不返回明文 token · 只返回 metadata) */
  listApiTokens: protectedProcedure.query(async ({ ctx }) => {
    const tokens = await ctx.prisma.apiToken.findMany({
      where: { userId: ctx.userId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        label: true,
        revoked: true,
        lastUsedAt: true,
        createdAt: true,
      },
    });
    return tokens;
  }),

  /**
   * 创建新 API token
   * ⚠️ 明文 token 只在返回值里出现一次 · 用户必须保存 · 后续无法重新查看
   */
  createApiToken: protectedProcedure
    .input(z.object({
      label: z.string().min(1).max(60).describe('用户起的标签 · 如「我的 Mac Chrome」'),
    }))
    .mutation(async ({ ctx, input }) => {
      // 限制每用户最多 10 个 active token(防 DoS · 也方便管理)
      const activeCount = await ctx.prisma.apiToken.count({
        where: { userId: ctx.userId, revoked: false },
      });
      if (activeCount >= 10) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: '每个用户最多 10 个有效 token · 请先撤销不用的',
        });
      }

      const token = generateApiToken();
      const tokenHash = hashApiToken(token);
      const created = await ctx.prisma.apiToken.create({
        data: {
          userId: ctx.userId,
          tokenHash,
          label: input.label,
        },
        select: { id: true, label: true, createdAt: true },
      });
      return {
        id: created.id,
        label: created.label,
        createdAt: created.createdAt,
        /** ⚠️ 明文 token · 只在创建时返回一次 · 用户必须保存 */
        token,
      };
    }),

  /** 撤销 API token(软删除 · 不可恢复) */
  revokeApiToken: protectedProcedure
    .input(z.object({ tokenId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const token = await ctx.prisma.apiToken.findUnique({
        where: { id: input.tokenId },
        select: { userId: true, revoked: true },
      });
      if (!token) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'token 不存在' });
      }
      if (token.userId !== ctx.userId) {
        throw new TRPCError({ code: 'FORBIDDEN', message: '该 token 不属于你' });
      }
      if (token.revoked) {
        return { ok: true as const, alreadyRevoked: true };
      }
      await ctx.prisma.apiToken.update({
        where: { id: input.tokenId },
        data: { revoked: true },
      });
      return { ok: true as const, alreadyRevoked: false };
    }),

  // ============================================================
  // 2026-05-24 v13 P0.2 · 邀请码 CRUD(仅 admin 可调)
  // ============================================================

  /** 列出所有邀请码(active + revoked + used 都看) */
  listInviteCodes: isAdminProcedure.query(async ({ ctx }) => {
    const codes = await ctx.prisma.inviteCode.findMany({
      orderBy: { createdAt: 'desc' },
    });
    // 单独查 usedByUser(可空 · InviteCode 无 relation · 用 in 查)
    const userIds = codes.map((c) => c.usedByUserId).filter((x): x is string => !!x);
    const users =
      userIds.length > 0
        ? await ctx.prisma.user.findMany({
            where: { id: { in: userIds } },
            select: { id: true, username: true, displayName: true },
          })
        : [];
    const userMap = new Map(users.map((u) => [u.id, u]));
    return codes.map((c) => ({
      id: c.id,
      code: c.code,
      createdByUserId: c.createdByUserId,
      usedByUserId: c.usedByUserId,
      usedByUser: c.usedByUserId ? userMap.get(c.usedByUserId) : null,
      usedAt: c.usedAt,
      expiresAt: c.expiresAt,
      revoked: c.revoked,
      note: c.note,
      createdAt: c.createdAt,
      status: c.revoked
        ? 'revoked'
        : c.usedByUserId
          ? 'used'
          : c.expiresAt < new Date()
            ? 'expired'
            : 'active',
    }));
  }),

  /**
   * 生成新邀请码
   * code 格式:XHS-{4}-{4}(易读 · 去除易混淆字符 0/O/1/l/I)
   * 默认 7 天过期(可配)
   */
  createInviteCode: isAdminProcedure
    .input(
      z.object({
        note: z.string().max(200).optional(),
        expiresInDays: z.number().int().min(1).max(90).default(7),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // 去 0/O/1/l/I
      const randPart = (n: number) =>
        Array.from({ length: n }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('');
      // 重试最多 5 次(理论碰撞概率极低)
      let code = '';
      for (let attempt = 0; attempt < 5; attempt++) {
        code = `XHS-${randPart(4)}-${randPart(4)}`;
        const dup = await ctx.prisma.inviteCode.findUnique({ where: { code } });
        if (!dup) break;
        code = '';
      }
      if (!code) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: '生成邀请码碰撞 5 次 · 请重试',
        });
      }
      const expiresAt = new Date(Date.now() + input.expiresInDays * 24 * 3600_000);
      const created = await ctx.prisma.inviteCode.create({
        data: {
          code,
          createdByUserId: ctx.userId,
          expiresAt,
          note: input.note ?? null,
        },
      });
      return {
        id: created.id,
        code: created.code,
        expiresAt: created.expiresAt,
        note: created.note,
        message: `✅ 邀请码生成成功 · ${created.code}(${input.expiresInDays} 天过期)· 发给团队成员`,
      };
    }),

  /** 撤销邀请码(软删除) */
  revokeInviteCode: isAdminProcedure
    .input(z.object({ inviteId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const invite = await ctx.prisma.inviteCode.findUnique({
        where: { id: input.inviteId },
        select: { revoked: true, usedByUserId: true },
      });
      if (!invite) {
        throw new TRPCError({ code: 'NOT_FOUND', message: '邀请码不存在' });
      }
      if (invite.revoked) {
        return { ok: true as const, message: '已撤销过' };
      }
      if (invite.usedByUserId) {
        return { ok: true as const, message: '已被使用 · 撤销不影响已注册用户' };
      }
      await ctx.prisma.inviteCode.update({
        where: { id: input.inviteId },
        data: { revoked: true },
      });
      return { ok: true as const, message: '✅ 邀请码已撤销' };
    }),
});
