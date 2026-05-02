// Agent tools: 用户交互（关键停顿点）
// askUserToConfirm 是 walking skeleton 的关键 — agent 在选题/内容/发布 3 个节点必须停下问用户
import { tool } from 'ai';
import { z } from 'zod';
import type { AgentCtx } from '../types';

/**
 * 关键设计：askUserToConfirm 不是 LLM 等用户回复的"同步"工具
 * 它的实现：
 *   1. 把当前 question 写到 AgentRun.pausedQuestion
 *   2. 把 AgentRun.status 设为 'paused_for_user'
 *   3. 抛 PausedForUser 异常让 runner 退出
 *   4. UI 看到 status=paused_for_user → 渲染问题 + 选项
 *   5. 用户回 → 写 AgentStep(type='user_input') + 把 status 改回 running → 重新 streamText（带历史）
 */
export class PausedForUser extends Error {
  constructor(public question: ConfirmQuestion) {
    super('agent paused for user input');
    this.name = 'PausedForUser';
  }
}

export interface ConfirmQuestion {
  kind: 'confirm_brief' | 'confirm_content' | 'confirm_publish' | 'free_form';
  question: string;
  options?: string[];
  /** agent 给出的工件预览（卡片在 UI 渲染）*/
  artifact?: {
    type: 'brief' | 'draft' | 'zip';
    data: unknown;
  };
}

export function buildInteractionTools(ctx: AgentCtx) {
  return {
    askUserToConfirm: tool({
      description: '⚠️ 在 3 个关键节点必须停下来问用户：(1) 选题确认 confirm_brief；(2) 内容/图卡确认 confirm_content；(3) 发布确认 confirm_publish。也可用于一般问询 free_form。**调用此 tool 后 agent run 会暂停**，等用户回应。',
      inputSchema: z.object({
        kind: z.enum(['confirm_brief', 'confirm_content', 'confirm_publish', 'free_form']),
        question: z.string().describe('问用户的具体问题'),
        options: z.array(z.string()).optional()
          .describe('给用户的可选答案，最多 4 个；不传则用户自由回复'),
        artifactType: z.enum(['brief', 'draft', 'zip']).optional()
          .describe('附带的工件类型，UI 会渲染为卡片'),
        // artifactData 用 stringified JSON 避开 zod unknown 类型推断坑
        artifactDataJson: z.string().optional()
          .describe('工件 JSON（stringified）：brief={topic,angle,points,...} / draft={title,body,tags} / zip={filename,outputDir}'),
      }),
      execute: async (input): Promise<{ paused: true; kind: string; question: string; options?: string[]; artifact?: { type: string; data: unknown } }> => {
        let parsedArtifactData: unknown = undefined;
        if (input.artifactDataJson) {
          try { parsedArtifactData = JSON.parse(input.artifactDataJson); }
          catch { parsedArtifactData = input.artifactDataJson; }
        }
        const question: ConfirmQuestion = {
          kind: input.kind,
          question: input.question,
          options: input.options,
          artifact: input.artifactType ? { type: input.artifactType, data: parsedArtifactData } : undefined,
        };
        // 写 AgentRun 状态。runner 的 onStepFinish 会看到这个 tool_result 然后中断 streamText
        await ctx.prisma.agentRun.update({
          where: { id: ctx.runId },
          data: {
            status: 'paused_for_user',
            pausedQuestion: question as unknown as object,
          },
        });
        return {
          paused: true,
          kind: input.kind,
          question: input.question,
          options: input.options,
          artifact: question.artifact,
        };
      },
    }),
  };
}
