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

  // 给 stopWhen 用：检测到 askUserToConfirm 调用就停
  let pauseTriggered = false;
  let pauseQuestionFromTool: unknown = undefined;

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
      ],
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

        if (totalTokens > config.maxTokens) {
          throw new Error(`token limit exceeded: ${totalTokens} > ${config.maxTokens}`);
        }
        if (Date.now() - t0 > config.maxMs) {
          throw new Error(`time limit exceeded: ${Date.now() - t0}ms > ${config.maxMs}ms`);
        }
      },
    });

    finalText = await result.text;
    const finishReason = await result.finishReason;

    // 「空回复黑洞」fallback:LLM 没说话 + 没暂停 + 没报错 → 用户体感 agent 死了。
    // 写一条 assistant_text step + 兜底文案,确保 finalAnswer 不为空。
    // 触发条件:三个全部满足才注入(避免误触)。
    if (!pauseTriggered && (!finalText || finalText.trim().length === 0)) {
      finalText =
        '我没完全理解你的请求。常见操作:\n' +
        '• 想看历史发布数据 → 跟我说"查最近笔记表现"\n' +
        '• 想上传新数据 → 点页面顶部"📊 导入数据",或直接把小红书后台 CSV / 截图粘贴到对话框\n' +
        '• 想出新选题 → 告诉我账号方向、想做的话题,或近期的痛点';
      await persistStep(ctx, {
        index: stepIndex++,
        type: 'assistant_text',
        output: { text: finalText, isFallback: true },
        tokens: 0,
        ms: 0,
      });
      onProgress?.({ type: 'thought', text: finalText });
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
