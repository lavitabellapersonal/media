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
  kind:
    | 'confirm_brief'           // 1. 选题确认(选 5-6 个候选之一)
    | 'confirm_outline'         // 🆕 3. 提纲确认(brief 大纲 OK 吗,要不要改)
    | 'confirm_content_form'    // 🆕 2026-05-18 · brief 后必停 · 4 种 contentForm 选一(text/image_cards/image_ai/video · 2026-05-19 v8 合并短/长视频)
    | 'confirm_video_type'      // 🆕 2026-05-19 v8 · contentForm=video 后必停 · 4 种 videoType 选一(classic_text_overlay/ppt_diagram/screen_demo/tools_list)
    | 'confirm_body'            // 🆕 4. 正文+质检确认(配 BodyQualityPanel)
    | 'confirm_visual_script'   // 🆕 5. 视觉脚本确认(分镜/帧脚本/VideoProps · 渲染前最后一停)
    | 'confirm_content'         // 6. 视觉素材成品确认(图卡/AI 图/MP4 已渲染完)
    | 'confirm_publish'         // 7. 发布确认(打包完 zip)
    | 'free_form';              // 兜底:自由问答
  question: string;
  options?: string[];
  /** agent 给出的工件预览（卡片在 UI 渲染）*/
  artifact?: {
    type: 'brief' | 'draft' | 'zip' | 'scenes' | 'frames' | 'video_props' | 'pptScript' | 'screenDemo';
    data: unknown;
  };
}

export function buildInteractionTools(ctx: AgentCtx) {
  return {
    askUserToConfirm: tool({
      description:
        '⚠️ 在 9 个关键节点必须停下来问用户(2026-05-19 v8 加 confirm_video_type):\n' +
        '(1) confirm_brief    · 选题确认(5-6 候选)\n' +
        '(2) confirm_outline  🆕 · 提纲确认(brief 大纲 OK 吗)\n' +
        '(2.5) confirm_content_form 🆕(2026-05-18 · 2026-05-19 v8 改 4 选) · brief 后必停:\n' +
        '       options 固定 4 条(text/image_cards/image_ai/video),其中 1 条加 ✨ 推荐 前缀\n' +
        '       LLM 看 brief.skeleton/hookType + 账号 niche/历史 来推荐 · 详见 system prompt 第 2 段\n' +
        '(2.6) confirm_video_type 🆕(2026-05-19 v8) · 用户选 video 后必停 · 4 种视频风格选一:\n' +
        '       options 固定 4 条(classic_text_overlay/ppt_diagram/screen_demo/tools_list),其中 1 条加 ✨ 推荐 前缀\n' +
        '       - classic_text_overlay · 经典背景图+大字(Hyperframes · 故事/资讯/干货)\n' +
        '       - ppt_diagram          · PPT 图解(Remotion · 干货/方法论)\n' +
        '       - screen_demo          · 系统演示(Hyperframes · 教程/工具上手)\n' +
        '       - tools_list           · 工具盘点(Remotion · N 个工具/方法)\n' +
        '(3) confirm_body     🆕 · 正文+质检(UI 显示 BodyQualityPanel:违禁词+critic 建议)\n' +
        '(4) confirm_visual_script 🆕 · 视觉脚本确认(渲染前最后一停 · 按 videoType 分):\n' +
        '       - image_ai → scenes 卡片 / classic_text_overlay → frames / ppt_diagram → pptScript / screen_demo → screenDemo / tools_list → video_props\n' +
        '(5) confirm_content  · 视觉素材成品确认(图卡/AI 图/MP4 已渲染完)\n' +
        '(6) confirm_publish  · 发布前确认(zip 打包完)\n' +
        '(7) free_form        · 兜底自由问答\n' +
        '**调用此 tool 后 agent run 会暂停**,等用户回应。绝对不允许跳过暂停点直接调下一个 tool。',
      inputSchema: z.object({
        kind: z.enum([
          'confirm_brief',
          'confirm_outline',
          'confirm_content_form',
          'confirm_video_type',
          'confirm_body',
          'confirm_visual_script',
          'confirm_content',
          'confirm_publish',
          'free_form',
        ]),
        question: z.string().describe('问用户的具体问题(1-2 句,口语化)。**必须主动提及「右侧预览面板能看到 [相关字段]」让用户知道去哪看**,例:「选题骨架这样行吗?右侧能看到 主题/角度/受众/要点」或「正文写完了,右侧能看到 违禁词 + critic 建议」。不要说「大纲」(UI 标签叫「骨架」,会让用户找不到)'),
        options: z.array(z.string()).max(8).optional()
          .describe('给用户的可选答案,最多 8 个(选题阶段建议给 5-6 个让用户横向对比);不传则用户自由回复'),
        artifactType: z
          .enum(['brief', 'draft', 'zip', 'scenes', 'frames', 'video_props', 'pptScript', 'screenDemo'])
          .optional()
          .describe(
            '附带工件类型,UI 会渲染对应卡片:\n' +
            '  brief       → confirm_outline 用(显示 topic/angle/points/skeleton)\n' +
            '  draft       → confirm_body 用(显示 title/body/tags + BodyQualityPanel)\n' +
            '  scenes      → confirm_visual_script · image_ai 用(显示 ScenePlanner)\n' +
            '  frames      → confirm_visual_script · video.classic_text_overlay 用(显示帧列表)\n' +
            '  video_props → confirm_visual_script · video.tools_list 用(显示 VideoProps 预览)\n' +
            '  pptScript   → confirm_visual_script · video.ppt_diagram 用(显示 PPT slides 预览)\n' +
            '  screenDemo  → confirm_visual_script · video.screen_demo 用(显示 chrome+actions 预览)\n' +
            '  zip         → confirm_publish 用',
          ),
        // artifactData 用 stringified JSON 避开 zod unknown 类型推断坑
        artifactDataJson: z.string().optional()
          .describe('工件 JSON(stringified) · 通常不用传,UI 直接从 post.* 读最新状态'),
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
