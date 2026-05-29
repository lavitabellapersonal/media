// Agent Runner — Vercel AI SDK 的 streamText 主循环
//
// 核心责任：
//   1. 包 streamText({tools, stopWhen, system, messages})
//   2. onStepFinish: 每步落库 AgentStep（trace 数据源）
//   3. onFinish: 更新 AgentRun.totalTokens / totalMs / status
//   4. 异常处理：PausedForUser / HighRiskAction / ToolError 分别处理
//
// 不在这里做的事：
//   - 不实例化新 AgentRun（外部已经建好传 runId 进来）
//   - 不调 user UI 等待（PausedForUser 抛出去，UI 那边轮询 AgentRun.status）
import {
  streamText,
  stepCountIs,
  type StreamTextResult,
  type ModelMessage,
} from 'ai';
import { getDefaultModel } from './llm-provider';
import { buildToolRegistry, type ToolRegistry } from './tool-registry';
import {
  DEFAULT_MODEL_CONFIG,
  type AgentCtx,
  type ModelConfig,
} from './types';
import { PausedForUser } from './tools/interaction';
import { messagePartsToModelContent, type MessagePart } from './message-parts';

export interface RunAgentOptions {
  ctx: AgentCtx;
  systemPrompt: string;
  /// 之前轮次的对话（resume 时带上）
  priorMessages?: ModelMessage[];
  /// 这次新加的 user message（首次 run 时用 · 纯文本）
  userMessage?: string;
  /// 2026-05-25 v3 Phase B 件套 ① · multimodal user input (text/image/file)
  /// userParts 存在时优先, userMessage 忽略
  userParts?: MessagePart[];
  modelConfig?: Partial<ModelConfig>;
  /// 让外部能拿流来推到 UI（SSE / Server-Sent Events）
  onProgress?: (event: AgentProgressEvent) => void;
}

export type AgentProgressEvent =
  | { type: 'step_start'; index: number }
  | { type: 'thought'; text: string }
  | { type: 'tool_call'; toolName: string; args: unknown }
  | { type: 'tool_result'; toolName: string; result: unknown }
  | { type: 'tool_error'; toolName: string; error: string }
  | { type: 'text_delta'; text: string }
  | { type: 'done'; finishReason: string }
  | { type: 'paused_for_user'; question: unknown }
  | { type: 'error'; error: string };

export async function runAgent(opts: RunAgentOptions): Promise<{
  finalText: string;
  status: 'completed' | 'paused_for_user' | 'failed';
  totalTokens: number;
  totalMs: number;
  pausedQuestion?: unknown;
  errorMsg?: string;
}> {
  const { ctx, systemPrompt, priorMessages = [], userMessage, userParts, onProgress } = opts;
  const config = { ...DEFAULT_MODEL_CONFIG, ...opts.modelConfig };

  const messages: ModelMessage[] = [...priorMessages];
  // 件套 ① · multimodal 优先 · 否则 fallback 旧 string 路径
  if (userParts && userParts.length > 0) {
    const content = messagePartsToModelContent(userParts);
    if (content.length > 0) {
      messages.push({ role: 'user', content });
    }
  } else if (userMessage) {
    messages.push({ role: 'user', content: userMessage });
  }

  const model = getDefaultModel();
  const tools = buildToolRegistry(ctx);

  const t0 = Date.now();
  let totalTokens = 0;
  let stepIndex = await getNextStepIndex(ctx);

  let pausedQuestion: unknown = undefined;
  let errorMsg: string | undefined;
  let finalText = '';
  // 2026-05-28 hotfix S · 捕获 streamText 内部 LLM 调用错(AI SDK 默认 onError 是 just-log,不抛)
  // 没这个变量, GigaCoder 503/usage_limit 时 finalText 会是空字符串 → 命中 fallback 误以为是用户表达不清
  // 用 object ref · 绕过 TS 对 closure-modified let 的 narrow 失效(否则 if (x) 内 x 被 narrow 为 never)
  const streamErrRef: { current: Error | null } = { current: null };

  // 给 stopWhen 用：检测到 askUserToConfirm 调用就停
  let pauseTriggered = false;
  let pauseQuestionFromTool: unknown = undefined;
  // 2026-05-29 rev1 · token/time 超限改 graceful(不 throw 丢工作):置 flag → stopWhen 收尾 → 保留已生成内容
  let limitHit = false;

  try {
    const result = streamText({
      model,
      system: systemPrompt,
      messages,
      tools: tools as ToolRegistry,
      stopWhen: [
        stepCountIs(config.maxSteps),
        // 自定义 stop: 检测到 paused signal 就停
        ({ steps }) => {
          const lastStep = steps[steps.length - 1];
          if (!lastStep?.toolResults) return false;
          for (const tr of lastStep.toolResults) {
            const out = (tr as { output?: { paused?: boolean } }).output;
            if (out && typeof out === 'object' && 'paused' in out && out.paused === true) {
              pauseTriggered = true;
              pauseQuestionFromTool = out;
              return true;
            }
          }
          return false;
        },
        // 2026-05-29 rev1 · token/time 超限 graceful 停(onStepFinish 置 limitHit 而非 throw)
        () => limitHit,
      ],
      // 2026-05-28 hotfix S · 捕获 GigaCoder 503 / usage_limit / timeout 等(AI SDK 5.x 默认 onError 是 just-log)
      // 没这个回调,失败的 streamText 会 silently return 空 text → 走 fallback 误以为是用户表达不清
      onError: ({ error }) => {
        const err = error instanceof Error ? error : new Error(String(error));
        streamErrRef.current = err;
        onProgress?.({ type: 'error', error: err.message });
      },
      onStepFinish: async ({ text, toolCalls, toolResults, usage }) => {
        const myIndex = stepIndex++;
        const ms = 0;

        // 注意:AI SDK 的 `text` 字段就是 LLM 给用户看的回复(不是内部思考链;
        // 思考链是单独的 `reasoning` 字段)。所以这里必须写 type=assistant_text,
        // 否则前端按 trace=OFF 过滤 thought 就把回复整条隐藏 → 用户感觉 agent 静默。
        // 2026-05-14 修:之前误写 'thought' 是"消息黑洞"根因。
        if (text && text.trim().length > 0) {
          await persistStep(ctx, {
            index: myIndex,
            type: 'assistant_text',
            output: { text: text.slice(0, 4000) },
            tokens: usage?.totalTokens ?? 0,
            ms,
          });
          onProgress?.({ type: 'thought', text });
        }

        for (const tc of toolCalls ?? []) {
          await persistStep(ctx, {
            index: stepIndex++,
            type: 'tool_call',
            toolName: tc.toolName,
            input: (tc as unknown as { input?: unknown }).input ?? null,
            tokens: 0,
            ms: 0,
          });
          onProgress?.({ type: 'tool_call', toolName: tc.toolName, args: (tc as { input?: unknown }).input });
        }
        for (const tr of toolResults ?? []) {
          await persistStep(ctx, {
            index: stepIndex++,
            type: 'tool_result',
            toolName: (tr as { toolName?: string }).toolName,
            output: (tr as { output?: unknown }).output ?? null,
            tokens: 0,
            ms: 0,
          });
          onProgress?.({
            type: 'tool_result',
            toolName: (tr as { toolName?: string }).toolName ?? '?',
            result: (tr as { output?: unknown }).output,
          });
        }

        if (usage?.totalTokens) totalTokens += usage.totalTokens;

        // 2026-05-29 rev1 · 超限改 graceful:置 flag(stopWhen 下一轮收尾),不 throw → 已生成的 brief/正文/图卡 全部保留
        if (totalTokens > config.maxTokens || Date.now() - t0 > config.maxMs) {
          limitHit = true;
        }
      },
    });

    finalText = await result.text;
    const finishReason = await result.finishReason;

    // 2026-05-28 hotfix S · fallback 按原因分 3 种(替换 H1 阶段「我没完全理解」一刀切)
    // 原老 fallback 让用户体感 agent 失忆 · 现在区分 3 种场景给精准提示
    if (!pauseTriggered && (!finalText || finalText.trim().length === 0)) {
      const ranAnyTool = stepIndex > 1;
      let fallbackKind: 'llm_error' | 'maxsteps_truncate' | 'silent';
      let fallbackText: string;
      const capturedErr = streamErrRef.current; // object property 访问保留 Error | null type
      if (capturedErr) {
        fallbackKind = 'llm_error';
        const errSummary = capturedErr.message.slice(0, 80);
        fallbackText = `⚠️ AI 服务暂时不稳定（${errSummary}）。等 30 秒点「重试上一条」或重新发一句。`;
      } else if (ranAnyTool && finishReason === 'stop') {
        fallbackKind = 'maxsteps_truncate';
        fallbackText = `右侧能看到 trace（tool 调用结果）。告诉我「继续」或具体改动方向，我接着往下走。`;
      } else {
        fallbackKind = 'silent';
        fallbackText = `这次 AI 没说话。你能再描述一下要做什么吗？例如「重新出标题」「正文改 X」「打包发布」「换图卡风格 Y」。`;
      }
      finalText = fallbackText;
      await persistStep(ctx, {
        index: stepIndex++,
        type: 'assistant_text',
        output: {
          text: finalText,
          isFallback: true,
          fallbackKind,
          originalError: capturedErr?.message ?? null,
        },
        tokens: 0,
        ms: 0,
      });
      onProgress?.({ type: 'thought', text: finalText });
    }

    // 2026-05-29 rev1 · graceful 超限:limitHit 停且未暂停时,确保用户看到「回复继续」引导(不丢已生成内容)
    // !includes('继续') 避免跟上面 maxsteps_truncate fallback 文案重复
    if (limitHit && !pauseTriggered && !finalText.includes('继续')) {
      const limitNote =
        '⏸️ 已达本轮处理上限（已生成的内容都保留在右侧预览）。回复「继续」我接着往下做。';
      await persistStep(ctx, {
        index: stepIndex++,
        type: 'assistant_text',
        output: { text: limitNote, isLimitNote: true },
        tokens: 0,
        ms: 0,
      });
      onProgress?.({ type: 'thought', text: limitNote });
      finalText = finalText ? `${finalText}\n\n${limitNote}` : limitNote;
    }

    if (pauseTriggered) {
      pausedQuestion = pauseQuestionFromTool;
      onProgress?.({ type: 'paused_for_user', question: pauseQuestionFromTool });
    } else {
      onProgress?.({ type: 'done', finishReason });
    }
  } catch (e) {
    if (e instanceof PausedForUser) {
      pausedQuestion = e.question;
      onProgress?.({ type: 'paused_for_user', question: e.question });
    } else {
      errorMsg = e instanceof Error ? e.message : String(e);
      onProgress?.({ type: 'error', error: errorMsg });
    }
  }

  const totalMs = Date.now() - t0;

  // 更新 AgentRun
  const status: 'completed' | 'paused_for_user' | 'failed' =
    pausedQuestion ? 'paused_for_user' :
    errorMsg ? 'failed' :
    'completed';

  await ctx.prisma.agentRun.update({
    where: { id: ctx.runId },
    data: {
      status,
      totalTokens,
      totalMs,
      finalAnswer: finalText ? { text: finalText } as unknown as object : undefined,
      errorMsg,
      endedAt: status === 'paused_for_user' ? null : new Date(),
    },
  });

  return {
    finalText,
    status,
    totalTokens,
    totalMs,
    pausedQuestion,
    errorMsg,
  };
}

async function getNextStepIndex(ctx: AgentCtx): Promise<number> {
  const last = await ctx.prisma.agentStep.findFirst({
    where: { runId: ctx.runId },
    orderBy: { index: 'desc' },
    select: { index: true },
  });
  return (last?.index ?? -1) + 1;
}

interface PersistStepInput {
  index: number;
  type: 'thought' | 'tool_call' | 'tool_result' | 'user_input' | 'assistant_text' | 'error';
  toolName?: string;
  input?: unknown;
  output?: unknown;
  tokens?: number;
  ms?: number;
  errorMsg?: string;
}

async function persistStep(ctx: AgentCtx, step: PersistStepInput): Promise<void> {
  await ctx.prisma.agentStep.create({
    data: {
      runId: ctx.runId,
      index: step.index,
      type: step.type,
      toolName: step.toolName ?? null,
      input: (step.input ?? undefined) as object | undefined,
      output: (step.output ?? undefined) as object | undefined,
      tokens: step.tokens ?? 0,
      ms: step.ms ?? 0,
      errorMsg: step.errorMsg ?? null,
    },
  });
}

export type { StreamTextResult };
