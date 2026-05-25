// accounts router — Phase 3: 全部 scope 到当前 user
import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import {
  accountIdSchema,
  createAccountSchema,
  updateAccountSchema,
} from '@/src/schemas/account';
import { createTRPCRouter, accountProcedure, protectedProcedure } from '../trpc';
import {
  uploadVoiceSample as minimaxUpload,
  cloneVoice as minimaxClone,
  textToSpeech as minimaxTTS,
  MinimaxAPIError,
} from '@/lib/minimax';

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

  /** 2026-05-25 hotfix H1 · 当前 currentAccountId cookie 选中的 account
   *  给 ChatPreview / 签名档动态化用 · 比 getDefault 更精确 (跨账号切换时正确) */
  getCurrent: accountProcedure.query(async ({ ctx }) => {
    return ctx.prisma.account.findUnique({
      where: { id: ctx.accountId },
    });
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

  // ============== 2026-05-16 v1 · Minimax 声音克隆 + TTS ==============
  //
  // 流程:
  //   1. uploadVoiceSample(audioBase64) → fileId
  //   2. cloneVoice({fileId, label}) → voice_id 落库
  //   3. testTTS({text}) → 短文本试听 base64
  //   4. deleteVoiceClone() → 清字段(Minimax 那边 voice_id 一直在,我们只删本地记录)

  uploadVoiceSample: accountProcedure
    .input(
      z.object({
        audioBase64: z.string().min(100),
        mimeType: z.string().default('audio/mp3'),
        filename: z.string().default('sample.mp3'),
      }),
    )
    .mutation(async ({ input }) => {
      try {
        const buf = Buffer.from(input.audioBase64, 'base64');
        // 检查文件大小(Minimax 上限 20MB)
        if (buf.length > 20 * 1024 * 1024) {
          throw new TRPCError({
            code: 'PAYLOAD_TOO_LARGE',
            message: '声音样本 > 20MB,请压缩或重录',
          });
        }
        if (buf.length < 10 * 1024) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: '声音样本太短(< 10KB),Minimax 要求 10 秒以上',
          });
        }
        const { fileId } = await minimaxUpload(buf, input.mimeType, input.filename);
        return { fileId, sizeBytes: buf.length };
      } catch (e) {
        if (e instanceof TRPCError) throw e;
        if (e instanceof MinimaxAPIError) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: `Minimax 上传失败: ${e.message}`,
          });
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: `上传失败: ${e instanceof Error ? e.message : String(e)}`,
        });
      }
    }),

  cloneVoice: accountProcedure
    .input(
      z.object({
        fileId: z.string().min(1),
        label: z.string().min(1).max(50),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      try {
        // 生成 unique voiceId · 12 字符自定义 prefix + 时间戳 hex
        const ts = Date.now().toString(36);
        const acctSuffix = ctx.accountId.slice(-6).replace(/[^a-z0-9]/gi, '0');
        const voiceId = `xhs${acctSuffix}${ts}`.slice(0, 30);

        const result = await minimaxClone({
          fileId: input.fileId,
          voiceId,
          previewText: '你好,这是我的声音,用于小红书短视频配音',
        });

        await ctx.prisma.account.update({
          where: { id: ctx.accountId },
          data: {
            minimaxVoiceId: result.voiceId,
            minimaxVoiceLabel: input.label,
            minimaxVoiceClonedAt: new Date(),
          },
        });

        return {
          voiceId: result.voiceId,
          label: input.label,
          previewAudio: result.previewAudio
            ? `data:audio/mp3;base64,${result.previewAudio}`
            : null,
        };
      } catch (e) {
        if (e instanceof MinimaxAPIError) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: `Minimax 克隆失败: ${e.message}`,
          });
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: `克隆失败: ${e instanceof Error ? e.message : String(e)}`,
        });
      }
    }),

  deleteVoiceClone: accountProcedure.mutation(async ({ ctx }) => {
    await ctx.prisma.account.update({
      where: { id: ctx.accountId },
      data: {
        minimaxVoiceId: null,
        minimaxVoiceLabel: null,
        minimaxVoiceClonedAt: null,
      },
    });
    return { ok: true };
  }),

  testTTS: accountProcedure
    .input(
      z.object({
        text: z.string().min(2).max(200),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const account = await ctx.prisma.account.findUnique({
        where: { id: ctx.accountId },
        select: { minimaxVoiceId: true, minimaxVoiceLabel: true },
      });
      if (!account?.minimaxVoiceId) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: '还没克隆声音 · 先点上面"开始克隆"',
        });
      }
      try {
        const { audioBase64, durationMs } = await minimaxTTS({
          text: input.text,
          voiceId: account.minimaxVoiceId,
          model: 'speech-2.8-turbo',  // 试听用快的
        });
        return {
          audioDataUrl: `data:audio/mp3;base64,${audioBase64}`,
          durationMs,
          voiceLabel: account.minimaxVoiceLabel ?? account.minimaxVoiceId,
        };
      } catch (e) {
        if (e instanceof MinimaxAPIError) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: `Minimax TTS 失败: ${e.message}`,
          });
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: `试听失败: ${e instanceof Error ? e.message : String(e)}`,
        });
      }
    }),

  /** 查当前账号的 voice 状态(给 UI 用) */
  getVoiceCloneState: accountProcedure.query(async ({ ctx }) => {
    const account = await ctx.prisma.account.findUnique({
      where: { id: ctx.accountId },
      select: {
        minimaxVoiceId: true,
        minimaxVoiceLabel: true,
        minimaxVoiceClonedAt: true,
      },
    });
    return {
      voiceId: account?.minimaxVoiceId ?? null,
      label: account?.minimaxVoiceLabel ?? null,
      clonedAt: account?.minimaxVoiceClonedAt?.toISOString() ?? null,
      hasClone: !!account?.minimaxVoiceId,
    };
  }),

  // ============================================
  // 2026-05-17 v3 选题升级 · niche 语义关键词
  // 用户改 niches 后 / 觉得选题套路化时 / cache 过期时 都可调
  // ============================================

  /** 强制重新计算 niche 语义关键词集 · 30 天 cache 内 LLM 一次,过期重算 */
  recomputeNicheKeywords: accountProcedure.mutation(async ({ ctx }) => {
    const { recomputeNicheKeywords } = await import(
      '@/lib/account/niche-keywords'
    );
    const result = await recomputeNicheKeywords(ctx.prisma, ctx.accountId);
    return {
      ok: result.source !== 'fallback',
      source: result.source,
      nicheCount: Object.keys(result.keywords).length,
      totalKeywords: Object.values(result.keywords).reduce(
        (s, arr) => s + arr.length,
        0,
      ),
      keywords: result.keywords,
      computedAt: result.computedAt?.toISOString() ?? null,
      message:
        result.source === 'llm'
          ? `✅ 重新算了 ${Object.keys(result.keywords).length} 个 niche 的语义关键词`
          : result.source === 'cache'
            ? '已使用缓存(< 30 天)'
            : '⚠️ LLM 不可用,fallback 到 niche 字面',
    };
  }),

  /** 查 niche 关键词当前状态(UI 显示用 · 不强制重算) */
  getNicheKeywords: accountProcedure.query(async ({ ctx }) => {
    const { getOrComputeNicheKeywords } = await import(
      '@/lib/account/niche-keywords'
    );
    const result = await getOrComputeNicheKeywords(ctx.prisma, ctx.accountId);
    return {
      source: result.source,
      nicheCount: Object.keys(result.keywords).length,
      totalKeywords: Object.values(result.keywords).reduce(
        (s, arr) => s + arr.length,
        0,
      ),
      keywords: result.keywords,
      ageMs: result.ageMs ?? null,
      computedAt: result.computedAt?.toISOString() ?? null,
    };
  }),
});

void z;
