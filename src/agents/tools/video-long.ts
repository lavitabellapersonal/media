// Agent tools: tools_list 视频路径(2026-05-19 v8 · 重命名自 long_video)
//
// 从 v2 平移过来的 Remotion 长视频管线 · 多工具卡片清单形式。
// 简化:Stage D 起步只渲染**无音频**版本(audioSrc 留空,XhsVideo 应自然 fallback)
//      TTS / BGM / 真人讲解后续 Phase 2 再补。
//
// 工作流(给 LLM 走的):
//   1) generateLongScript({ postId })  → LLM 出 VideoProps(封面 + 3-5 个工具卡片)
//      • 2026-05-19 v8:对应 contentForm=video + videoType=tools_list
//   2) renderLongVideoRemotion({ postId })  → 调 v2 的 startRender(后台异步)

import { tool } from 'ai';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import type { AgentCtx } from '../types';
import { ToolError } from '../types';
import { isVideoContentForm, inferVideoType } from '@/lib/content-form-helpers';

/**
 * 2026-05-19 v8 · 判断 post 是否走 tools_list pipeline
 * 兼容:
 *   - contentForm='video' + videoType='tools_list'
 *   - contentForm='long_video' (legacy)
 */
function isToolsListVideoPost(post: { contentForm: string; videoType?: string | null }): boolean {
  if (!isVideoContentForm(post.contentForm)) return false;
  const vt = inferVideoType(post.contentForm, post.videoType as never);
  return vt === 'tools_list';
}
import { chatJSON } from '@/lib/llm-chat';
import type { VideoProps } from '@/remotion/types';
import { startRender } from '@/lib/video/remotion-render';

export function buildLongVideoTools(ctx: AgentCtx) {
  return {
    /**
     * Stage D 第 1 步 · LLM 根据 brief + body 出长视频脚本(VideoProps 结构)
     */
    generateLongScript: tool({
      description:
        '【Stage D 新工具】long_video 路径第 1 步:让 LLM 出长视频脚本(VideoProps JSON)。\n' +
        '长视频结构(Remotion 自带 XhsVideo 模板):封面(3 秒)+ 3-5 个工具卡片(每个 4-6 秒)。\n' +
        '简化:首版**不带音频**(audioSrc 留空),静音视频 + 字幕。TTS 后续补。\n' +
        '调用前提:post.contentForm=long_video 且 brief / body 已生成。\n' +
        '生成完写入 post.videoProps,UI 显示脚本预览,然后 renderLongVideoRemotion 渲染 MP4。',
      inputSchema: z.object({
        postId: z.string(),
        toolCount: z
          .number()
          .int()
          .min(3)
          .max(5)
          .default(3)
          .describe('工具卡片数,默认 3(共约 15-21 秒视频)'),
      }),
      execute: async ({ postId, toolCount }) => {
        const post = await ctx.prisma.post.findFirst({
          where: { id: postId, accountId: ctx.accountId },
        });
        if (!post) throw new ToolError('post 不存在或不属于当前账号');
        if (!isToolsListVideoPost(post)) {
          throw new ToolError(
            `post.contentForm=${post.contentForm} / videoType=${post.videoType ?? 'null'} · ` +
            `本 tool 仅用于 contentForm=video+videoType=tools_list(或 legacy long_video)`,
          );
        }
        if (!post.body || post.body.length < 50) {
          throw new ToolError('post.body 还没生成或太短,先 generatePost');
        }

        const acc = await ctx.prisma.account.findFirst({
          where: { id: ctx.accountId },
          select: { name: true, voice: true },
        });

        const briefJson = JSON.stringify(post.brief ?? {}).slice(0, 600);

        const llmPrompt = `你是长视频脚本编导,把一篇小红书笔记转成 ${toolCount} 个工具/要点的盘点视频。

账号: ${acc?.name ?? '内容运营助理'}
账号调性: ${acc?.voice ?? '同事感口语化'}

笔记信息:
标题: ${post.title}
brief: ${briefJson}
正文(前 1500 字): ${post.body.slice(0, 1500)}

输出 JSON(严格按格式):
{
  "brand": "${acc?.name ?? '内容运营助理'}",
  "title": "视频主标题 4-14 字",
  "subtitle": "副标题 8-25 字,描述视频内容",
  "coverImagePrompt": "中文 100-200 字 · 小红书 3:4 竖向海报封面 prompt · 顶部 1/3 留白(给标题 overlay)· 不要画大字 · 写实/半写实场景 · 配色简洁有冲击力 · 体现工具盘点主题",
  "cover": {
    "durationInSeconds": 3,
    "captions": [
      { "text": "封面字幕第 1 句", "start": 0, "end": 1.5 },
      { "text": "封面字幕第 2 句", "start": 1.5, "end": 3 }
    ]
  },
  "tools": [
    {
      "name": "工具/要点 1 名字",
      "tagline": "一句话亮点(8-20 字)",
      "scene": "使用场景描述(20-40 字)",
      "durationInSeconds": 5,
      "captions": [
        { "text": "讲解字幕 1", "start": 0, "end": 2 },
        { "text": "讲解字幕 2", "start": 2, "end": 5 }
      ]
    },
    ...${toolCount} 个
  ]
}

写作原则:
1. title 必须勾人(数字 / 反差 / 疑问 / 痛点)
2. 每个 tool 必须**具体**(工具名 / 场景 / 怎么用),不能抽象
3. captions 是给视频底部显示的字幕,要短(8-20 字 / 句)
4. 总时长 cover.durationInSeconds + sum(tools[i].durationInSeconds) 应在 15-40 秒
5. captions 的 start/end 单位是秒,不要超过该 tool/cover 的 durationInSeconds

⚠️ 输出严格 JSON,不要 markdown 包裹。所有 audioSrc / bgm 字段不要写(由系统补空字符串)。`;

        const result = await chatJSON<{
          brand: string;
          title: string;
          subtitle: string;
          coverImagePrompt?: string;  // 2026-05-21 · 新加 · 给 generateVideoImages 生封面用
          cover: { durationInSeconds: number; captions: Array<{ text: string; start: number; end: number }> };
          tools: Array<{
            name: string;
            tagline: string;
            scene: string;
            durationInSeconds: number;
            captions: Array<{ text: string; start: number; end: number }>;
          }>;
        }>({
          system: '你是经验丰富的小红书长视频脚本编导。输出严格 JSON,不要 markdown 代码块。',
          user: llmPrompt,
          maxTokens: 3500,
        });
        // 2026-05-21 · 提 coverImagePrompt
        const coverImagePrompt = result.coverImagePrompt
          ? String(result.coverImagePrompt).slice(0, 500).trim()
          : null;

        // 校验 + 填充缺失字段
        // 2026-05-16 v1:如果 post 有 voiceNarrationUrl(Minimax TTS 配音生成的),
        // 自动填 cover.audioSrc · Remotion <Audio src={...}/> 原生支持播放
        const narrationUrl = post.voiceNarrationUrl ?? '';
        const videoProps: VideoProps = {
          brand: String(result.brand ?? acc?.name ?? '内容运营助理').slice(0, 30),
          title: String(result.title ?? post.title).slice(0, 30),
          subtitle: String(result.subtitle ?? '').slice(0, 60),
          bgm: '',
          cover: {
            // 如果有 TTS 配音 URL,封面承担整段播放(简化:整支视频一份配音放 cover 里)
            audioSrc: narrationUrl,
            durationInSeconds: Math.min(6, Math.max(2, Number(result.cover?.durationInSeconds) || 3)),
            captions: (result.cover?.captions ?? [])
              .slice(0, 6)
              .map((c) => ({
                text: String(c.text ?? '').slice(0, 30),
                start: Number(c.start) || 0,
                end: Number(c.end) || 0,
              })),
          },
          tools: (result.tools ?? [])
            .slice(0, 5)
            .map((t) => ({
              name: String(t.name ?? '').slice(0, 20) || '未命名',
              tagline: String(t.tagline ?? '').slice(0, 40),
              scene: String(t.scene ?? '').slice(0, 80),
              audioSrc: '',
              durationInSeconds: Math.min(10, Math.max(2, Number(t.durationInSeconds) || 5)),
              captions: (t.captions ?? [])
                .slice(0, 8)
                .map((c) => ({
                  text: String(c.text ?? '').slice(0, 30),
                  start: Number(c.start) || 0,
                  end: Number(c.end) || 0,
                })),
            })),
        };

        if (videoProps.tools.length === 0) {
          throw new ToolError('LLM 没给出有效 tools 列表');
        }

        // 写入 post.videoProps · 2026-05-19 v8 新 post(contentForm=video)默认 videoType=tools_list
        const updateData: Prisma.PostUpdateInput = {
          videoProps: videoProps as unknown as Prisma.InputJsonValue,
        };
        if (post.contentForm === 'video' && !post.videoType) {
          updateData.videoType = 'tools_list';
        }
        // 2026-05-21 · 写 coverImagePrompt(给 generateVideoImages 生封面用)
        if (coverImagePrompt) {
          updateData.coverImagePrompt = coverImagePrompt;
        }
        await ctx.prisma.post.update({
          where: { id: postId },
          data: updateData,
        });

        const totalSec = videoProps.cover.durationInSeconds +
          videoProps.tools.reduce((s, t) => s + t.durationInSeconds, 0);

        return {
          ok: true as const,
          postId,
          toolCount: videoProps.tools.length,
          totalDuration: totalSec,
          title: videoProps.title,
          subtitle: videoProps.subtitle,
          toolsPreview: videoProps.tools.map((t, i) => ({
            idx: i + 1,
            name: t.name,
            tagline: t.tagline,
            durationSec: t.durationInSeconds,
          })),
        };
      },
    }),

    /**
     * Stage D 第 2 步 · 调 startRender 跑 Remotion 渲染(慢任务 1-3 分钟)
     */
    renderLongVideoRemotion: tool({
      description:
        '【Stage D 新工具】long_video 路径第 2 步:用 Remotion 渲染 MP4。\n' +
        '调用前必须先 generateLongScript(把 videoProps 写入 post)。\n' +
        '内部调 @remotion/renderer · 首次会下载 Chrome Headless Shell(~150MB,可走 PUPPETEER_EXECUTABLE_PATH 复用)。\n' +
        '⚠️ Stage D 起步:**不带音频**(audioSrc 空),静音视频 + 字幕。TTS 后续 Phase 2 加。\n' +
        '⚠️ 慢任务 60-180 秒,tool 同步等返回。失败常因 Remotion 跟 Next 16 + Turbopack 兼容性,需用户手动调试。',
      inputSchema: z.object({
        postId: z.string(),
      }),
      execute: async ({ postId }) => {
        const post = await ctx.prisma.post.findFirst({
          where: { id: postId, accountId: ctx.accountId },
        });
        if (!post) throw new ToolError('post 不存在或不属于当前账号');
        if (!isToolsListVideoPost(post)) {
          throw new ToolError(
            `post.contentForm=${post.contentForm} / videoType=${post.videoType ?? 'null'} · ` +
            `本 tool 仅渲染 contentForm=video+videoType=tools_list(或 legacy long_video)`,
          );
        }

        const videoProps = post.videoProps as unknown as VideoProps | null;
        if (!videoProps || !videoProps.tools || videoProps.tools.length === 0) {
          throw new ToolError('post.videoProps 不存在或无效,先调 generateLongScript');
        }

        try {
          // startRender 内部会写 status=rendering + 异步落 done/failed
          // 这里 tool 同步等返回(用户等渲染完再继续)
          // 2026-05-19 v8 · startRender 第 2 arg 改成 Record<string, unknown> · cast 兼容
          const outPath = await startRender(
            postId,
            videoProps as unknown as Record<string, unknown>,
          );
          // 重新读 post 看 startRender 写的状态
          const updated = await ctx.prisma.post.findUnique({
            where: { id: postId },
            select: { videoUrl: true, videoDurationSec: true, videoRenderStatus: true },
          });
          return {
            ok: true as const,
            postId,
            videoUrl: updated?.videoUrl,
            durationSec: updated?.videoDurationSec,
            outPath,
            note:
              'Remotion 渲染完成。Stage D 起步版无音频;后续 Phase 2 加 TTS。',
          };
        } catch (e) {
          const msg = e instanceof Error ? e.message : String(e);
          return {
            ok: false as const,
            postId,
            errorMessage: `长视频渲染失败: ${msg.slice(0, 300)}`,
            hint:
              '可能原因:\n' +
              '1. Remotion 跟 Next 16 + Turbopack 兼容问题 — 看错误堆栈\n' +
              '2. Chrome Headless Shell 下载失败 — 设 PUPPETEER_EXECUTABLE_PATH 复用现有 Chrome\n' +
              '3. webpack bundle remotion/ 目录失败 — 看 webpack 错\n' +
              '降级:告诉用户"长视频路径暂时不稳定,先用短视频(short_video)或图文出"',
          };
        }
      },
    }),
  };
}
