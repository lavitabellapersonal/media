// 智能创作 agent 主入口 router · v3
//
// 设计:把 v2 chat router 的 ChatSession/ChatMessage 双表角色,合并到 v3 的
// AgentRun/AgentStep 双表上,让 v3 既能保留 6 步工作流 UX,又能走 Vercel AI SDK runAgent。
//
// 数据 mapping:
//   v2 ChatSession  → v3 AgentRun (1:1 Post,加 currentStep / title / meta)
//   v2 ChatMessage  → v3 AgentStep (type: thought/tool_call/tool_result/user_input/assistant_text/step_change)
//
// 8 个 procedure(对照 v2 chatRouter):
//   createSession / listSessions / getSession / listSteps / sendMessage
//   transitionStep / setSessionMeta / deleteSession

import { TRPCError } from '@trpc/server';
import { Prisma, type PrismaClient } from '@prisma/client';
import { z } from 'zod';
import type { ModelMessage } from 'ai';
import { createTRPCRouter, accountProcedure, protectedProcedure, isAdminProcedure } from '../trpc';
import { runAgent } from '@/src/agents/runner';
import { ORCHESTRATOR_SYSTEM_PROMPT } from '@/src/agents/system-prompts';
import { nextPostId } from '../../lib/post-id';
import type { AgentCtx } from '@/src/agents/types';
import { MessagePartSchema, MAX_TOTAL_PARTS_BYTES, totalPartsBytes, messagePartsToText, messagePartsToModelContent, type MessagePart } from '@/src/agents/message-parts';
import { detectBanned, getBannedDict } from '@/lib/banned-words';
import { suggestBannedReplacements } from '@/lib/banned-suggest';
import { criticDiagnose } from '@/src/server/lib/critic-diagnose';

// 6 步工作流字面量 - 跟 prisma schema 的 ChatStep enum 同步,但不直接依赖
// runtime enum(避免 turbopack 缓存导致的 'undefined' import 时机问题)
const CHAT_STEP_VALUES = ['brief', 'mediaType', 'generate', 'media', 'publish', 'review'] as const;

const sessionIdInput = z.object({ id: z.string() });

async function ensureSessionOwned(
  prisma: PrismaClient,
  sessionId: string,
  accountId: string,
  userId: string,
) {
  const s = await prisma.agentRun.findUnique({
    where: { id: sessionId },
    select: { id: true, accountId: true, userId: true, postId: true },
  });
  if (!s) throw new TRPCError({ code: 'NOT_FOUND', message: '会话不存在' });
  if (s.userId !== userId) {
    throw new TRPCError({ code: 'FORBIDDEN', message: '会话不属于当前用户' });
  }
  // accountId 可能为 null(老 run),只在非 null 时校验
  if (s.accountId && s.accountId !== accountId) {
    throw new TRPCError({ code: 'FORBIDDEN', message: '会话不属于当前账号' });
  }
  return s;
}

async function getNextStepIndex(
  prisma: PrismaClient,
  runId: string,
): Promise<number> {
  const last = await prisma.agentStep.findFirst({
    where: { runId },
    orderBy: { index: 'desc' },
    select: { index: true },
  });
  return (last?.index ?? -1) + 1;
}

/**
 * 2026-05-30 · run 级锁:原子抢锁防同一 session 并发跑(用户连点双发 → trace 串/重复扣费)。
 * 只有 status≠running 才能抢到并置 running;已 running 则抛 CONFLICT。
 * 兜底:上一个 run 卡死(进程被杀没复位 status)超过单轮上限 → 强制接管。
 */
async function claimRunOrThrow(prisma: PrismaClient, sessionId: string): Promise<void> {
  const claimed = await prisma.agentRun.updateMany({
    where: { id: sessionId, status: { not: 'running' } },
    data: { status: 'running', endedAt: null, pausedQuestion: Prisma.JsonNull, errorMsg: null },
  });
  if (claimed.count > 0) return;
  const lastStep = await prisma.agentStep.findFirst({
    where: { runId: sessionId },
    orderBy: { index: 'desc' },
    select: { createdAt: true },
  });
  const ageMs = lastStep ? Date.now() - new Date(lastStep.createdAt).getTime() : Infinity;
  const STALE_MS = Number(process.env.AGENT_MAX_MS || 120_000) + 60_000;
  if (ageMs < STALE_MS) {
    throw new TRPCError({
      code: 'CONFLICT',
      message: '上一条还在处理中 · 请等它跑完再发(或刷新页面看进度)。',
    });
  }
  // 卡死/超时 · 强制接管
  await prisma.agentRun.update({
    where: { id: sessionId },
    data: { status: 'running', endedAt: null, pausedQuestion: Prisma.JsonNull, errorMsg: null },
  });
}

/**
 * 把 AgentStep 历史(单 run 内、不含当前刚写的 user_input)序列化成 ModelMessage[],
 * 喂给 runAgent 的 priorMessages,让 LLM 知道之前发生了什么。
 *
 * mapping:
 *   user_input     → { role: 'user', content }
 *   assistant_text → { role: 'assistant', content }
 *   tool_call      → { role: 'assistant', content: '[调用 X({args})]' }    ← 用 string 包装,不走 ai SDK 原生 toolCalls
 *   tool_result    → { role: 'user',      content: '<tool_result name=X>...</tool_result>' }
 *   thought / step_change / error → 跳过(不喂回 LLM)
 */
function serializeStepsToMessages(
  steps: Array<{
    type: string;
    toolName: string | null;
    input: unknown;
    output: unknown;
    errorMsg: string | null;
  }>,
): ModelMessage[] {
  const out: ModelMessage[] = [];
  for (const s of steps) {
    switch (s.type) {
      case 'user_input': {
        const o = s.output as { text?: string; parts?: MessagePart[] } | null;
        // 件套 ① 多模态 · 优先 parts
        if (o?.parts && Array.isArray(o.parts) && o.parts.length > 0) {
          const content = messagePartsToModelContent(o.parts);
          if (content.length > 0) {
            out.push({ role: 'user', content });
          }
        } else {
          const text = o?.text ?? '';
          if (text.trim()) out.push({ role: 'user', content: text });
        }
        break;
      }
      case 'assistant_text': {
        const text = (s.output as { text?: string } | null)?.text ?? '';
        if (text.trim()) out.push({ role: 'assistant', content: text });
        break;
      }
      case 'tool_call': {
        // 2026-05-16 修关键 bug:之前用 `[调用工具 xxx(...)]` 文本格式喂回 LLM,
        // 但 AI SDK 的实际 tool call 是结构化 ToolCallPart,**不是这种文本**。
        // LLM 看到历史里有 `[调用工具 xxx]` 文本,就模仿这个格式**输出文本而不真调工具**
        // (post-54 卡死渲染的根因 · 用户报告)。
        //
        // 修法:tool_call 完全跳过 — tool_result 里的 <tool_result name="X"> 已经
        // 隐含告诉 LLM 之前调过 X,且不会被模仿(那是 XML 风格,LLM 不会输出 user 格式)。
        break;
      }
      case 'tool_result': {
        const body = s.errorMsg
          ? `error: ${s.errorMsg}`
          : JSON.stringify(s.output ?? {}).slice(0, 2500);
        out.push({
          role: 'user',
          content: `<tool_result name="${s.toolName ?? '?'}">${body}</tool_result>`,
        });
        break;
      }
      // thought / step_change / error 不喂回(避免污染 + 节省 token)
      default:
        break;
    }
  }
  return out;
}

// 2026-05-17 v3 · 简单 cron expression 下次触发时间估算
//
// 支持的格式:
//   - '* * * * *'  · 每分钟(返回 + 60s)
//   - '0 * * * *'  · 每小时(下个整点)
//   - '0 H * * *'  · 每天 H 点
//   - '0 H1,H2 * * *' · 每天多个时段(选最近的)
//   - '0 H STEP * *' (STEP=*∕N) · 每 N 天 H 点(用反斜杠转义避免 JSDoc 块注释问题)
//
// 不支持复杂表达式 · 失败返回 null(UI 上不显示下次时间即可)
function computeNextCronRun(expr: string): Date | null {
  const parts = expr.trim().split(/\s+/);
  if (parts.length !== 5) return null;
  const [minPart, hourPart, dayPart, monthPart, weekPart] = parts;
  if (monthPart !== '*' || weekPart !== '*') return null;

  // 解析 minute / hour
  const minute = parseInt(minPart, 10);
  if (isNaN(minute) || minute < 0 || minute > 59) return null;

  const hours: number[] = [];
  if (hourPart === '*') {
    for (let h = 0; h < 24; h++) hours.push(h);
  } else {
    for (const tok of hourPart.split(',')) {
      const h = parseInt(tok, 10);
      if (!isNaN(h) && h >= 0 && h <= 23) hours.push(h);
    }
  }
  if (hours.length === 0) return null;
  hours.sort((a, b) => a - b);

  // 解析 day: '*' 每天 / '*/N' 每 N 天
  let dayStep = 1;
  if (dayPart !== '*') {
    const m = /^\*\/(\d+)$/.exec(dayPart);
    if (m) dayStep = parseInt(m[1], 10);
    else return null;
  }

  const now = new Date();
  for (let dOffset = 0; dOffset < 31 * dayStep; dOffset++) {
    const candidate = new Date(now);
    candidate.setDate(now.getDate() + dOffset);
    // 每 N 天:看 date % N === 1(节奏跟 node-cron 一致 · 月头日子 1, 1+N, 1+2N, ...)
    if (dayStep > 1 && candidate.getDate() % dayStep !== 1) continue;
    for (const h of hours) {
      candidate.setHours(h, minute, 0, 0);
      if (candidate.getTime() > now.getTime()) return candidate;
    }
  }
  return null;
}

export const agentChatRouter = createTRPCRouter({
  /** 新建会话:建空 brief Post + AgentRun 1:1 绑定 + 引导 assistant_text */
  createSession: accountProcedure
    .input(z.object({ topic: z.string().optional() }).optional().default({}))
    .mutation(async ({ ctx, input }) => {
      const postId = await nextPostId();
      const post = await ctx.prisma.post.create({
        data: {
          id: postId,
          accountId: ctx.accountId,
          title: (input.topic ?? '').slice(0, 60) || '未命名作品',
          theme: 'warm-minimal',
          body: '',
          tags: [],
          cards: [],
          status: 'brief',
          // contentForm 默认 image_cards(从 schema 默认值取),用户后续可通过 setSessionMeta 切到其他 4 种
        },
      });

      const run = await ctx.prisma.agentRun.create({
        data: {
          userId: ctx.userId,
          accountId: ctx.accountId,
          postId: post.id,
          goal: input.topic ?? '',
          title: input.topic ? input.topic.slice(0, 30) : '新对话',
          currentStep: 'brief',
          status: 'idle', // 还没启动 agent
          kind: 'orchestrator',
          systemMsg: ORCHESTRATOR_SYSTEM_PROMPT,
          source: 'chat', // 2026-05-25 v3 Phase B · 入口追溯
        },
      });

      // 写一条引导 assistant_text(index=0)
      await ctx.prisma.agentStep.create({
        data: {
          runId: run.id,
          index: 0,
          type: 'assistant_text',
          output: {
            text: input.topic
              ? `好,我们来聊聊「${input.topic}」这个选题。先告诉我:你最近在哪些场景有体验?目标读者是谁?`
              : '欢迎!告诉我你想做的下一篇笔记是关于什么的?可以是一句话主题,也可以让我帮你联网搜索热点话题。',
          },
        },
      });

      return { sessionId: run.id, postId: post.id };
    }),

  /** 列出当前账号的所有会话(sidebar 用) */
  listSessions: accountProcedure
    .input(
      z
        .object({ limit: z.number().min(1).max(200).default(50) })
        .optional()
        .default({ limit: 50 }),
    )
    .query(({ ctx, input }) =>
      ctx.prisma.agentRun.findMany({
        where: { userId: ctx.userId, accountId: ctx.accountId },
        orderBy: { createdAt: 'desc' },
        take: input.limit,
        select: {
          id: true,
          title: true,
          currentStep: true,
          status: true,
          createdAt: true,
          post: {
            select: { id: true, title: true, contentForm: true, videoType: true, status: true },
          },
        },
      }),
    ),

  /** 取单个会话(含 post + 最近 500 步 · 2026-05-13 修 bug)
   *
   * 之前 bug:`orderBy: index asc + take 100` → 只拿前 100 个 step
   *   → 长 session(>100 step)用户看不到自己最近发的消息(就在 100+ 区间)
   *   → 要等 listSteps polling 800ms 后补,但 dev 重启 / polling 卡住时一直看不到
   * 修复:`orderBy: index desc + take 500` 拿最新 500 个,然后 reverse(asc 给前端)
   *       覆盖 99% 对话场景(单 session 几乎不会超过 500 step)
   */
  getSession: accountProcedure
    .input(sessionIdInput)
    .query(async ({ ctx, input }) => {
      const s = await ensureSessionOwned(
        ctx.prisma,
        input.id,
        ctx.accountId,
        ctx.userId,
      );
      const session = await ctx.prisma.agentRun.findUnique({
        where: { id: s.id },
        include: { post: true },
      });
      // desc 拿最新 500 条,reverse 后给前端按 index asc 顺序
      const stepsDesc = await ctx.prisma.agentStep.findMany({
        where: { runId: s.id },
        orderBy: { index: 'desc' },
        take: 500,
      });
      const steps = stepsDesc.reverse(); // 前端期望 asc
      return { session, steps };
    }),

  /** 增量拉 steps(前端轮询) */
  listSteps: accountProcedure
    .input(
      z.object({
        sessionId: z.string(),
        afterIndex: z.number().int().nonnegative().optional(),
      }),
    )
    .query(async ({ ctx, input }) => {
      await ensureSessionOwned(
        ctx.prisma,
        input.sessionId,
        ctx.accountId,
        ctx.userId,
      );
      return ctx.prisma.agentStep.findMany({
        where: {
          runId: input.sessionId,
          ...(input.afterIndex !== undefined
            ? { index: { gt: input.afterIndex } }
            : {}),
        },
        orderBy: { index: 'asc' },
        take: 200,
      });
    }),

  /** 用户发消息:写 user_input step + fire-and-forget runAgent
   *
   * 2026-05-25 v3 Phase B 件套 ① · 支持 multimodal parts (图片附件)
   *   - content (纯文本, 旧调用方式 · 向后兼容)
   *   - parts (multimodal · 新方式 · text/image/file)
   *   - 二选一或都给 (parts 优先, content 作为补充文本)
   */
  sendMessage: accountProcedure
    .input(
      z.object({
        sessionId: z.string(),
        content: z.string().max(8000).optional(),
        parts: z
          .array(MessagePartSchema)
          .max(20)
          .refine((parts) => totalPartsBytes(parts) <= MAX_TOTAL_PARTS_BYTES, {
            message: '附件总量超过 24MB 上限 · 请减少图片数量或先压缩',
          })
          .optional(),
      }).refine(
        (d) => (d.content && d.content.length > 0) || (d.parts && d.parts.length > 0),
        { message: '需要 content 或 parts 至少一个' },
      ),
    )
    .mutation(async ({ ctx, input }) => {
      await ensureSessionOwned(
        ctx.prisma,
        input.sessionId,
        ctx.accountId,
        ctx.userId,
      );

      // 2026-05-30 · run 级锁:防用户连点双发(两条消息并发跑同一 session)
      await claimRunOrThrow(ctx.prisma, input.sessionId);

      // 拉历史 step(序列化成 priorMessages 喂给 LLM,让它知道之前的对话)
      const priorSteps = await ctx.prisma.agentStep.findMany({
        where: { runId: input.sessionId },
        orderBy: { index: 'asc' },
        take: 200,
        select: {
          type: true,
          toolName: true,
          input: true,
          output: true,
          errorMsg: true,
        },
      });
      const priorMessages = serializeStepsToMessages(priorSteps);

      // 决定 user 这一步存什么 + 喂给 runAgent 什么
      // 优先 parts (multimodal); content 单独时是旧路径; 都有时 parts 包含 content 作为 text part
      let userParts: MessagePart[] | undefined;
      let userMessageText: string | undefined;
      let stepOutput: { text?: string; parts?: MessagePart[] };

      if (input.parts && input.parts.length > 0) {
        // multimodal 路径
        userParts = input.parts;
        // 如果还附带了 content, 当成额外的 text part 加进去
        if (input.content && input.content.trim()) {
          userParts = [{ kind: 'text', text: input.content }, ...userParts];
        }
        stepOutput = {
          parts: userParts,
          // text fallback 给 trace viewer / 历史回放显示
          text: messagePartsToText(userParts),
        };
      } else {
        // 旧文本路径
        userMessageText = input.content!;
        stepOutput = { text: userMessageText };
      }

      const nextIndex = await getNextStepIndex(ctx.prisma, input.sessionId);
      const userStep = await ctx.prisma.agentStep.create({
        data: {
          runId: input.sessionId,
          index: nextIndex,
          type: 'user_input',
          output: stepOutput as unknown as Prisma.InputJsonValue,
        },
      });

      // status 已在上面 run 级锁里原子置为 running(不再重复 update)

      let stepCounter = nextIndex + 1;
      const agentCtx: AgentCtx = {
        prisma: ctx.prisma,
        userId: ctx.userId,
        accountId: ctx.accountId,
        runId: input.sessionId,
        currentStepIndex: () => stepCounter++,
      };
      void runAgent({
        ctx: agentCtx,
        systemPrompt: ORCHESTRATOR_SYSTEM_PROMPT,
        priorMessages,
        userMessage: userMessageText,
        userParts,
      }).catch((e) => {
        console.error('[agentChat.sendMessage] runAgent failed:', e);
      });

      return { stepId: userStep.id };
    }),

  /** 切换 6 步工作流位置(用户点 step bar) */
  transitionStep: accountProcedure
    .input(
      z.object({
        sessionId: z.string(),
        step: z.enum(CHAT_STEP_VALUES),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const s = await ensureSessionOwned(
        ctx.prisma,
        input.sessionId,
        ctx.accountId,
        ctx.userId,
      );
      await ctx.prisma.agentRun.update({
        where: { id: s.id },
        data: { currentStep: input.step },
      });
      const idx = await getNextStepIndex(ctx.prisma, s.id);
      await ctx.prisma.agentStep.create({
        data: {
          runId: s.id,
          index: idx,
          type: 'step_change',
          output: { step: input.step },
        },
      });
      return { ok: true as const };
    }),

  /** 改 session.meta.contentForm + 同步 Post.contentForm
   *  2026-05-19 v8 · 合并 short_video/long_video 为 video · legacy 值仍接受(老前端兼容) */
  setSessionMeta: accountProcedure
    .input(
      z.object({
        sessionId: z.string(),
        contentForm: z.enum([
          'text',
          'image_cards',
          'image_ai',
          'video',
          // legacy(老前端可能还传过来 · 后端兼容)
          'short_video',
          'long_video',
        ]),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const s = await ensureSessionOwned(
        ctx.prisma,
        input.sessionId,
        ctx.accountId,
        ctx.userId,
      );
      const run = await ctx.prisma.agentRun.findUnique({ where: { id: s.id } });
      const meta = (run?.meta as Record<string, unknown> | null) ?? {};
      const next = { ...meta, contentForm: input.contentForm };
      await ctx.prisma.agentRun.update({
        where: { id: s.id },
        data: { meta: next },
      });
      if (s.postId) {
        await ctx.prisma.post.update({
          where: { id: s.postId },
          data: { contentForm: input.contentForm },
        });
      }
      return { ok: true as const, meta: next };
    }),

  /** 删除会话(默认保留 Post,SetNull) */
  deleteSession: accountProcedure
    .input(z.object({ id: z.string(), keepPost: z.boolean().default(true) }))
    .mutation(async ({ ctx, input }) => {
      const s = await ensureSessionOwned(
        ctx.prisma,
        input.id,
        ctx.accountId,
        ctx.userId,
      );
      await ctx.prisma.agentRun.delete({ where: { id: s.id } });
      if (!input.keepPost && s.postId) {
        await ctx.prisma.post.delete({ where: { id: s.postId } }).catch(() => undefined);
      }
      return { ok: true as const };
    }),

  // ============================================
  // Stage B · image_ai 路径 UI 直调入口
  // ScenePlanner 组件直接调这两个,不走 agent loop
  // ============================================

  /** ScenePlanner UI 直接生成单张图(不经过 agent,~55s) */
  generateImage2Scene: accountProcedure
    .input(
      z.object({
        postId: z.string(),
        sceneId: z.string(),
        size: z.enum(['1024x1024', '1024x1536', '1536x1024']).default('1024x1024'),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const { runImage2SceneGenerate } = await import('@/src/server/lib/image2-scene-helper');
      return runImage2SceneGenerate({
        prisma: ctx.prisma,
        accountId: ctx.accountId,
        postId: input.postId,
        sceneId: input.sceneId,
        size: input.size,
        mode: 'generate',
      });
    }),

  // ============================================
  // 质量加固大改 · BodyQualityPanel 用的 2 个 tRPC 入口
  // ============================================

  /**
   * 给 BodyQualityPanel 一次性拿:违禁词命中 + critic 建议
   * 并行跑(detectBanned 同步 + criticDiagnose 异步 LLM 调用)
   */
  getBodyQualityHits: accountProcedure
    .input(z.object({ postId: z.string() }))
    .query(async ({ ctx, input }) => {
      const post = await ctx.prisma.post.findFirst({
        where: { id: input.postId, accountId: ctx.accountId },
        select: { id: true, title: true, body: true, tags: true, critic: true },
      });
      if (!post) throw new TRPCError({ code: 'NOT_FOUND', message: 'post 不存在' });

      // 2026-05-16 v1:给 critic 多样性维度提供近 5 篇 published 历史开头
      // 不阻塞 — 即便查失败也继续(critic 自己会因 recentOpenings 空 → 跳过多样性维度)
      const recentForUiCritic = await ctx.prisma.post
        .findMany({
          where: {
            accountId: ctx.accountId,
            status: 'published',
            id: { not: input.postId },
          },
          orderBy: { publishedAt: 'desc' },
          take: 5,
          select: { body: true },
        })
        .catch(() => [] as { body: string }[]);
      const recentOpeningsForUi = recentForUiCritic
        .map((p) => (p.body ?? '').slice(0, 150))
        .filter((s) => s.length > 0);

      // 并行跑两个检查
      const [dict, criticResult] = await Promise.all([
        getBannedDict(),
        criticDiagnose({
          title: post.title,
          body: post.body,
          tags: post.tags,
          recentOpenings: recentOpeningsForUi,
        }).catch((e) => {
          // critic 失败不阻塞 banned 检查
          console.error('[getBodyQualityHits] critic failed:', e);
          return { totalScore: 0, diffSuggestions: [] };
        }),
      ]);

      // 算违禁词命中(title + body)
      const titleHits = detectBanned(post.title || '', dict).map((h) => ({
        ...h,
        anchor: 'title' as const,
      }));
      const bodyHits = detectBanned(post.body || '', dict).map((h) => ({
        ...h,
        anchor: 'body' as const,
      }));
      const allHits = [...titleHits, ...bodyHits];

      // LLM 出替换建议(命中数 > 0 才调)
      const suggestions =
        allHits.length > 0
          ? await suggestBannedReplacements(
              allHits.map((h) => h.word),
              post.title,
              post.body,
            )
          : {};

      // 给每条命中 + critic diff 生成稳定 id(便于 UI checkbox)
      const bannedHits = allHits.map((h, i) => ({
        id: `banned-${i}`,
        word: h.word,
        severity: h.severity,
        anchor: h.anchor,
        category: h.category,
        index: h.index,
        suggestedReplacement: suggestions[h.word] || '',
      }));

      const criticDiffs = (criticResult.diffSuggestions ?? []).map((d, i) => ({
        id: `critic-${i}`,
        anchor: (d.anchor as 'title' | 'body') ?? 'body',
        before: d.before ?? '',
        after: d.after ?? '',
        severity: (d.severity as 'high' | 'medium' | 'low') ?? 'medium',
        reason: d.reason ?? '',
      }));

      return {
        postId: post.id,
        totalScore: criticResult.totalScore,
        bannedHits,
        criticDiffs,
        summary: {
          blockCount: bannedHits.filter((h) => h.severity === 'block').length,
          warnCount: bannedHits.filter((h) => h.severity === 'warn').length,
          criticHighCount: criticDiffs.filter((d) => d.severity === 'high').length,
        },
      };
    }),

  /**
   * 把用户在 BodyQualityPanel 勾选要应用的 hits + diffs 注入成一条 user message,
   * 触发 agent 继续(agent 看到消息后会循环调 applyBannedReplace + applyCriticDiff)
   */
  requestApplyHits: accountProcedure
    .input(
      z.object({
        sessionId: z.string(),
        bannedHits: z
          .array(
            z.object({
              anchor: z.enum(['title', 'body']),
              before: z.string(),
              after: z.string(),
            }),
          )
          .default([]),
        criticDiffs: z
          .array(
            z.object({
              anchor: z.enum(['title', 'body']),
              before: z.string(),
              after: z.string(),
            }),
          )
          .default([]),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await ensureSessionOwned(
        ctx.prisma,
        input.sessionId,
        ctx.accountId,
        ctx.userId,
      );

      if (input.bannedHits.length === 0 && input.criticDiffs.length === 0) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: '至少要勾选一条建议',
        });
      }

      // 把勾选项组装成人类可读的指令(也是 agent 看得懂的)
      const lines: string[] = ['请应用以下质检建议(逐条调对应 tool,改完再 askUserToConfirm):'];
      if (input.bannedHits.length > 0) {
        lines.push('');
        lines.push(`【违禁词替换】(${input.bannedHits.length} 条 · 调 applyBannedReplace)`);
        input.bannedHits.forEach((h, i) => {
          lines.push(
            `  ${i + 1}. anchor=${h.anchor} · "${h.before}" → "${h.after}"`,
          );
        });
      }
      if (input.criticDiffs.length > 0) {
        lines.push('');
        lines.push(`【去 AI 味改写】(${input.criticDiffs.length} 条 · 调 applyCriticDiff)`);
        input.criticDiffs.forEach((d, i) => {
          lines.push(
            `  ${i + 1}. anchor=${d.anchor} · "${d.before.slice(0, 50)}" → "${d.after.slice(0, 50)}"`,
          );
        });
      }
      lines.push('');
      lines.push('全部改完后,请再跑一次 detectBannedInPost 确认没残留 block 违禁词,然后 askUserToConfirm(confirm_body) 让我看新版本。');
      const userMessage = lines.join('\n');

      // 2026-05-30 · run 级锁:同 sendMessage,防「一键应用建议」被连点双发
      await claimRunOrThrow(ctx.prisma, input.sessionId);

      // 拉历史 step + 序列化(跟 sendMessage 同套路)
      const priorSteps = await ctx.prisma.agentStep.findMany({
        where: { runId: input.sessionId },
        orderBy: { index: 'asc' },
        take: 200,
        select: {
          type: true,
          toolName: true,
          input: true,
          output: true,
          errorMsg: true,
        },
      });
      const priorMessages = serializeStepsToMessages(priorSteps);

      const nextIndex = await getNextStepIndex(ctx.prisma, input.sessionId);
      const userStep = await ctx.prisma.agentStep.create({
        data: {
          runId: input.sessionId,
          index: nextIndex,
          type: 'user_input',
          output: {
            text: userMessage,
            source: 'body_quality_panel_apply', // 标记是 panel 注入,不是用户手写
          },
        },
      });

      // status 已在上面 run 级锁里原子置为 running(不再重复 update)

      let stepCounter = nextIndex + 1;
      const agentCtx: AgentCtx = {
        prisma: ctx.prisma,
        userId: ctx.userId,
        accountId: ctx.accountId,
        runId: input.sessionId,
        currentStepIndex: () => stepCounter++,
      };
      void runAgent({
        ctx: agentCtx,
        systemPrompt: ORCHESTRATOR_SYSTEM_PROMPT,
        priorMessages,
        userMessage,
      }).catch((e) => {
        console.error('[agentChat.requestApplyHits] runAgent failed:', e);
      });

      return {
        ok: true as const,
        stepId: userStep.id,
        injectedMessage: userMessage.slice(0, 200) + '…',
        bannedCount: input.bannedHits.length,
        criticCount: input.criticDiffs.length,
      };
    }),

  // ============================================
  // Stage B · image_ai 路径 UI 直调入口(原有)
  // ============================================

  /** ScenePlanner UI 直接重生某张图(可改 prompt) */
  regenerateImage2: accountProcedure
    .input(
      z.object({
        postId: z.string(),
        sceneId: z.string(),
        newPromptZh: z.string().min(10).max(600).optional(),
        size: z.enum(['1024x1024', '1024x1536', '1536x1024']).default('1024x1024'),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const { runImage2SceneGenerate } = await import('@/src/server/lib/image2-scene-helper');
      return runImage2SceneGenerate({
        prisma: ctx.prisma,
        accountId: ctx.accountId,
        postId: input.postId,
        sceneId: input.sceneId,
        size: input.size,
        mode: 'regenerate',
        newPromptZh: input.newPromptZh,
      });
    }),

  // ============================================
  // 小红书热点 v2 · 按需触发抓取 + UI 列表查询(2026-05-14)
  // ============================================

  /** 用户点 ChatPreview「🔄 一键扫最新热点」按钮调用
   * 2026-05-17 v3 · 核心逻辑抽到 lib/external-search/xhs-trends-refresh.ts(cron + mutation 共用)
   * 步骤:expandQueriesFromNiches → 并发 Tavily → 合并去重 → 写一条 XhsTrendSnapshot */
  triggerXhsTrendSync: accountProcedure
    .input(
      z.object({
        seedKeyword: z.string().max(40).optional(),
        maxQueries: z.number().int().min(3).max(8).default(6),
        /** 2026-05-17 v3 · 默认 0(严格 niches)· UI 可选 1 探索邻近方向 */
        broadenLevel: z.union([z.literal(0), z.literal(1), z.literal(2)]).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const { refreshXhsTrendsForAccount, refreshGlobalDailyXhsTrends } = await import(
        '@/lib/external-search/xhs-trends-refresh'
      );
      // 2026-05-30 hotfix Y · niches 为空不再抛红错 · 退化成刷新「全局每日 Top 20」
      //   (无需 niches · 跟 cron 同源 · 人人可用)· 有 niches 时维持 per-account Tavily
      const account = await ctx.prisma.account.findUnique({
        where: { id: ctx.accountId },
        select: { niches: true },
      });
      const hasNiches = (account?.niches?.length ?? 0) > 0;
      if (!hasNiches) {
        const g = await refreshGlobalDailyXhsTrends(ctx.prisma, { topN: 20 });
        return {
          ok: g.ok,
          scope: 'global' as const,
          titleCount: g.titleCount,
          queriesUsed: ['全局每日 Top 20'],
          message: g.message,
        };
      }
      const result = await refreshXhsTrendsForAccount(ctx.prisma, {
        accountId: ctx.accountId,
        seedKeyword: input.seedKeyword,
        maxQueries: input.maxQueries,
        broadenLevel: input.broadenLevel ?? 0,
      });
      if (!result.ok && result.message.includes('派生子词失败')) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: result.message,
        });
      }
      return { ...result, scope: 'account' as const };
    }),

  /** 2026-05-17 v3 · 拿后台 cron 状态(UI 面板显示「⏰ 下次自动刷新于 X」) */
  getXhsTrendCronInfo: accountProcedure.query(() => {
    const expr = process.env.XHS_TREND_REFRESH_CRON || '0 9 * * *';
    const enabled = process.env.XHS_TREND_REFRESH_ENABLED !== 'false';
    // 简单解析:估算下次 cron 触发时间(node-cron 表达式 m h d M w)
    // 仅支持 plan 默认 '0 9 */2 * *' / '0 9 * * *' / '0 H1,H2 * * *' 这几类常见模式
    const nextRunAt = computeNextCronRun(expr);
    return {
      cronExpr: expr,
      enabled,
      nextRunAt: nextRunAt?.toISOString() ?? null,
    };
  }),

  /** ChatPreview 顶部 XhsTrendsMiniPanel 用 · 拉最近 N 天的 snapshot */
  listXhsTrendSnapshotsForUI: accountProcedure
    .input(
      z.object({
        days: z.number().int().min(1).max(90).default(7),
        limit: z.number().int().min(1).max(20).default(3),
      }),
    )
    .query(async ({ ctx, input }) => {
      const since = new Date(Date.now() - input.days * 24 * 3600 * 1000);
      // 2026-05-30 hotfix Y · 读「本账号私有」+「全局每日 daily_global」两路(照搬 agent tool listXhsTrendSnapshots)
      //   之前只 where accountId=ctx.accountId,把 accountId=null 的全局每日快照漏掉 → 面板永远空
      const snaps = await ctx.prisma.xhsTrendSnapshot.findMany({
        where: {
          capturedAt: { gte: since },
          OR: [
            { accountId: ctx.accountId },
            { accountId: null, source: 'daily_global' },
          ],
        },
        orderBy: { capturedAt: 'desc' },
        take: input.limit,
        select: {
          id: true,
          accountId: true,
          source: true,
          titles: true,
          query: true,
          capturedAt: true,
        },
      });
      const allTitles = Array.from(new Set(snaps.flatMap((s) => s.titles)));
      return {
        snapshotCount: snaps.length,
        totalTitles: allTitles.length,
        windowDays: input.days,
        snapshots: snaps.map((s) => ({
          id: s.id,
          scope: s.accountId === null ? ('global' as const) : ('account' as const),
          source: s.source,
          query: s.query,
          capturedAt: s.capturedAt.toISOString(),
          titleCount: s.titles.length,
          // UI 只展示前 10 个 title(避免 payload 爆)
          titles: s.titles.slice(0, 10),
        })),
      };
    }),

  // ============================================================
  // 2026-05-25 v3 Phase B 件套 ② · Trace Viewer 接口
  // ============================================================
  // 4 个新 procedure 给 /my/runs 和 /admin/runs 用:
  //   listMyRuns / getRunDetail        → protectedProcedure, 跨账号查当前用户
  //   listAllRuns / getRunDetailAdmin  → isAdminProcedure, admin 查全表
  // 现有 listSessions/getSession/listSteps 保留(accountProcedure 绑 currentAccountId)
  // 给 /chat/[id] 用,不要动免回归

  /** 列当前用户全部 AgentRun(跨 account · trace viewer 用) */
  listMyRuns: protectedProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(100).default(30),
        cursor: z.string().optional(), // run id 作为游标
        statusFilter: z.string().optional(), // 'running' | 'completed' | 'failed' | ...
        sourceFilter: z.string().optional(), // 'chat' | 'admin_debug' | 'api'
      }).optional().default({ limit: 30 }),
    )
    .query(async ({ ctx, input }) => {
      const where: Prisma.AgentRunWhereInput = { userId: ctx.userId };
      if (input.statusFilter) where.status = input.statusFilter;
      if (input.sourceFilter) where.source = input.sourceFilter;
      const runs = await ctx.prisma.agentRun.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: input.limit + 1,
        ...(input.cursor ? { cursor: { id: input.cursor }, skip: 1 } : {}),
        select: {
          id: true,
          title: true,
          goal: true,
          status: true,
          source: true,
          currentStep: true,
          kind: true,
          accountId: true,
          totalTokens: true,
          totalMs: true,
          totalCostUsd: true,
          errorMsg: true,
          createdAt: true,
          endedAt: true,
          post: { select: { id: true, title: true, contentForm: true, status: true } },
        },
      });
      const hasMore = runs.length > input.limit;
      const items = hasMore ? runs.slice(0, input.limit) : runs;
      return { items, nextCursor: hasMore ? items[items.length - 1].id : null };
    }),

  /** 单 run 全 step + run meta · 校验 userId · 用户自己看 */
  getRunDetail: protectedProcedure
    .input(z.object({ runId: z.string() }))
    .query(async ({ ctx, input }) => {
      const run = await ctx.prisma.agentRun.findUnique({
        where: { id: input.runId },
        include: {
          post: { select: { id: true, title: true, contentForm: true, status: true } },
          user: { select: { id: true, username: true, displayName: true } },
        },
      });
      if (!run) throw new TRPCError({ code: 'NOT_FOUND', message: 'run 不存在' });
      if (run.userId !== ctx.userId) {
        // 不暴露存在性,直接 NOT_FOUND
        throw new TRPCError({ code: 'NOT_FOUND', message: 'run 不存在' });
      }
      // 拿全部 step(asc 顺序,前端按时间线渲染)
      const steps = await ctx.prisma.agentStep.findMany({
        where: { runId: input.runId },
        orderBy: { index: 'asc' },
        take: 1000, // 单个 run 极限 1000 step 足够
      });
      return { run, steps };
    }),

  /** admin 列全部 run(支持各种过滤) */
  listAllRuns: isAdminProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(100).default(30),
        cursor: z.string().optional(),
        userIdFilter: z.string().optional(),
        accountIdFilter: z.string().optional(),
        statusFilter: z.string().optional(),
        sourceFilter: z.string().optional(),
        // 日期范围 ISO string,可选
        startDate: z.string().datetime().optional(),
        endDate: z.string().datetime().optional(),
      }).optional().default({ limit: 30 }),
    )
    .query(async ({ ctx, input }) => {
      const where: Prisma.AgentRunWhereInput = {};
      if (input.userIdFilter) where.userId = input.userIdFilter;
      if (input.accountIdFilter) where.accountId = input.accountIdFilter;
      if (input.statusFilter) where.status = input.statusFilter;
      if (input.sourceFilter) where.source = input.sourceFilter;
      if (input.startDate || input.endDate) {
        where.createdAt = {
          ...(input.startDate ? { gte: new Date(input.startDate) } : {}),
          ...(input.endDate ? { lte: new Date(input.endDate) } : {}),
        };
      }
      const runs = await ctx.prisma.agentRun.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: input.limit + 1,
        ...(input.cursor ? { cursor: { id: input.cursor }, skip: 1 } : {}),
        select: {
          id: true,
          title: true,
          goal: true,
          status: true,
          source: true,
          currentStep: true,
          kind: true,
          accountId: true,
          totalTokens: true,
          totalMs: true,
          totalCostUsd: true,
          errorMsg: true,
          createdAt: true,
          endedAt: true,
          user: { select: { id: true, username: true, displayName: true } },
          post: { select: { id: true, title: true, contentForm: true, status: true } },
        },
      });
      const hasMore = runs.length > input.limit;
      const items = hasMore ? runs.slice(0, input.limit) : runs;
      return { items, nextCursor: hasMore ? items[items.length - 1].id : null };
    }),

  /** admin 看任意 run 详情(不校验 userId) */
  getRunDetailAdmin: isAdminProcedure
    .input(z.object({ runId: z.string() }))
    .query(async ({ ctx, input }) => {
      const run = await ctx.prisma.agentRun.findUnique({
        where: { id: input.runId },
        include: {
          post: { select: { id: true, title: true, contentForm: true, status: true } },
          user: { select: { id: true, username: true, displayName: true } },
        },
      });
      if (!run) throw new TRPCError({ code: 'NOT_FOUND', message: 'run 不存在' });
      const steps = await ctx.prisma.agentStep.findMany({
        where: { runId: input.runId },
        orderBy: { index: 'asc' },
        take: 1000,
      });
      return { run, steps };
    }),

  /** admin 列所有 user(给 admin run 列表 + agent-debug 用户下拉用) */
  adminListUsers: isAdminProcedure.query(async ({ ctx }) => {
    return ctx.prisma.user.findMany({
      orderBy: { createdAt: 'asc' },
      select: { id: true, username: true, displayName: true, createdAt: true },
    });
  }),
});
