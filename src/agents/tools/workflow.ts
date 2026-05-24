// Agent tools: 工作流控制(2 个)
// 复刻 v2 chat 的 6 步工作流自动推进 + mediaType / imageMode 切换。
// 这是 v3 之前缺的关键能力——没有它 agent 永远停在 brief step,
// 用户在 step bar 看不到推进信号,sidebar 也无法显示当前作品类型。
import { tool } from 'ai';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import type { AgentCtx } from '../types';

const CHAT_STEPS = [
  'brief',
  'mediaType',
  'generate',
  'media',
  'publish',
  'review',
] as const;

const STEP_LABEL: Record<string, string> = {
  brief: '选题',
  mediaType: '类型',
  generate: '生成',
  media: '媒体',
  publish: '发布',
  review: '复盘',
};

export function buildWorkflowTools(ctx: AgentCtx) {
  return {
    transitionStep: tool({
      description:
        '推进到下一个 6 步工作流步骤(brief→mediaType→generate→media→publish→review)。' +
        '**必须**在每个 step 的工作完成、用户确认后主动调,让 UI step bar 跟着推进。' +
        '示例时机:用户确认选题 → transitionStep("mediaType");用户确认走图文/视频 → transitionStep("generate")。' +
        '不要等到全部做完才一次推进,每个阶段完成都要调。',
      inputSchema: z.object({
        step: z
          .enum(CHAT_STEPS)
          .describe('目标 step,通常是当前 step 的下一步'),
        reason: z
          .string()
          .max(200)
          .optional()
          .describe('为什么推进到这一步(简短一句话,会显示在 trace 里)'),
      }),
      execute: async ({ step, reason }) => {
        await ctx.prisma.agentRun.update({
          where: { id: ctx.runId },
          data: { currentStep: step },
        });
        return {
          ok: true as const,
          currentStep: step,
          stepLabel: STEP_LABEL[step] ?? step,
          reason: reason ?? null,
        };
      },
    }),

    setSessionMeta: tool({
      description:
        '设置会话级 contentForm(4 种自媒体形式 · 2026-05-19 v8 合并短/长视频后)。在 confirm_content_form 用户确认形式后调。\n' +
        '4 种形式:\n' +
        '  - text         · 纯文字文章(只生 LLM 文字,无图无视频)\n' +
        '  - image_cards  · 正文 + 图卡模板渲染(默认,小红书标准图文)\n' +
        '  - image_ai     · 正文 + AI 演示图(gpt-image-2 出"使用前/后对比"或"产物效果"图)\n' +
        '  - video        · 视频 · 选完后必须再调 setVideoType 选 4 种 videoType 之一\n' +
        '会同步更新 Post.contentForm,让 sidebar/preview 显示作品类型 + 4 chip 选中态。\n' +
        '⚠️ legacy 值 short_video/long_video 仅作老数据兼容 · 新 post 不应再使用',
      inputSchema: z.object({
        contentForm: z
          .enum(['text', 'image_cards', 'image_ai', 'video'])
          .describe('4 种自媒体形式之一(选 video 后需再调 setVideoType)'),
      }),
      execute: async ({ contentForm }) => {
        const run = await ctx.prisma.agentRun.findUnique({
          where: { id: ctx.runId },
          select: { meta: true, postId: true },
        });
        const meta = (run?.meta as Record<string, unknown> | null) ?? {};
        const next = { ...meta, contentForm };
        await ctx.prisma.agentRun.update({
          where: { id: ctx.runId },
          data: { meta: next as Prisma.InputJsonValue },
        });
        // 同步 Post.contentForm,让 ChatPreview 4 种预览分支正确选中
        if (run?.postId) {
          await ctx.prisma.post.update({
            where: { id: run.postId },
            data: { contentForm },
          });
        }
        return {
          ok: true as const,
          contentForm,
        };
      },
    }),

    /** 2026-05-19 v8 · 在 confirm_video_type 用户回答后调 · 写 post.videoType + session.meta.videoType
     *  必须先 setSessionMeta({contentForm:'video'}) 之后才能调本 tool */
    setVideoType: tool({
      description:
        '【2026-05-19 v8 新】在 confirm_video_type 用户选完风格后调 · 写 post.videoType + session.meta.videoType。\n' +
        '4 种 videoType:\n' +
        '  - classic_text_overlay · 经典背景图+大字(Hyperframes · 故事/资讯/干货 · v6 三档)\n' +
        '  - ppt_diagram          · PPT 图解(Remotion · 干货/方法论 · 5 种 diagram 模板)\n' +
        '  - screen_demo          · 系统演示(Hyperframes · 教程/工具上手 · 4 种 chrome)\n' +
        '  - tools_list           · 工具盘点(Remotion · N 个工具/方法 · 多卡片清单)\n' +
        '前置:必须先 setSessionMeta({contentForm:"video"}) · 否则报错\n' +
        '后续:LLM 看 videoType 调对应 generateXxxScript:\n' +
        '  classic_text_overlay → generateShortScript(v6 三档 news/guide/story)\n' +
        '  ppt_diagram          → generatePPTScript(Stage 4 新增)\n' +
        '  screen_demo          → generateScreenDemoScript(Stage 5 新增)\n' +
        '  tools_list           → generateLongScript(原 long_video 工具盘点)',
      inputSchema: z.object({
        videoType: z
          .enum(['classic_text_overlay', 'ppt_diagram', 'screen_demo', 'tools_list'])
          .describe('4 种视频风格之一'),
      }),
      execute: async ({ videoType }) => {
        const run = await ctx.prisma.agentRun.findUnique({
          where: { id: ctx.runId },
          select: { meta: true, postId: true },
        });
        if (!run?.postId) {
          throw new Error('agentRun 没有 postId · 先 startNewPost');
        }
        const post = await ctx.prisma.post.findUnique({
          where: { id: run.postId },
          select: { contentForm: true },
        });
        if (!post) throw new Error('post 不存在');
        // 必须 contentForm=video(老 legacy short_video/long_video 也允许 · 但建议先 setSessionMeta)
        if (
          post.contentForm !== 'video' &&
          post.contentForm !== 'short_video' &&
          post.contentForm !== 'long_video'
        ) {
          throw new Error(
            `post.contentForm=${post.contentForm} · setVideoType 仅适用于 contentForm=video,先 setSessionMeta({contentForm:'video'})`,
          );
        }
        // 同步写 session.meta.videoType + post.videoType
        const meta = (run.meta as Record<string, unknown> | null) ?? {};
        const next = { ...meta, videoType };
        await ctx.prisma.agentRun.update({
          where: { id: ctx.runId },
          data: { meta: next as Prisma.InputJsonValue },
        });
        await ctx.prisma.post.update({
          where: { id: run.postId },
          data: {
            // 兜底:如果还是 legacy contentForm,顺手归一到 video
            contentForm: post.contentForm === 'video' ? undefined : 'video',
            videoType,
          },
        });
        return {
          ok: true as const,
          videoType,
          engine:
            videoType === 'classic_text_overlay' || videoType === 'screen_demo'
              ? 'hyperframes'
              : 'remotion',
          nextTool:
            videoType === 'classic_text_overlay' ? 'generateShortScript'
              : videoType === 'ppt_diagram'      ? 'generatePPTScript'
              : videoType === 'screen_demo'      ? 'generateScreenDemoScript'
              : 'generateLongScript',
        };
      },
    }),
  };
}
