// 2026-05-19 v8 · screen_demo 视频 agent tool(Hyperframes 扩展)
//
// 工作流:
//   1) generateScreenDemoScript({ postId })  → LLM 出 frames[] · 每帧 layout='screen_demo' + windowChrome + actions
//   2) renderShortVideoHyperframes({ postId }) → 复用现有 Hyperframes 渲染管线(已扩展支持 layout='screen_demo')

import { tool } from 'ai';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import type { AgentCtx } from '../types';
import { ToolError } from '../types';
import { chatJSON } from '@/lib/llm-chat';
import type { ShortVideoScript, ShortVideoFrame } from '@/lib/video/hyperframes';
import { isVideoContentForm, inferVideoType } from '@/lib/content-form-helpers';

/** 判断 post 是否走 screen_demo pipeline */
function isScreenDemoPost(post: { contentForm: string; videoType?: string | null }): boolean {
  if (!isVideoContentForm(post.contentForm)) return false;
  const vt = inferVideoType(post.contentForm, post.videoType as never);
  return vt === 'screen_demo';
}

export function buildScreenDemoTools(ctx: AgentCtx) {
  return {
    /**
     * 出系统演示风视频脚本
     * - LLM 选 windowChrome + 设计 actions 时序 + 出 narration
     * - 渲染走现有 renderShortVideoHyperframes
     */
    generateScreenDemoScript: tool({
      description:
        '【2026-05-19 v8 新】screen_demo 视频路径:让 LLM 出系统演示脚本(模拟界面操作)。\n' +
        '前置:post.contentForm=video + videoType=screen_demo + brief/body 已生成。\n' +
        '4 种 chrome:mac_browser / mac_ide / mac_terminal / mac_chat / iphone_app\n' +
        'LLM 出 frames[] · 每帧含 windowChrome + screenContent + actions(操作时序)+ overlay + narration。\n' +
        '后续:askUserToConfirm(confirm_visual_script, artifactType=screenDemo)→ generateVoiceForVideo → renderShortVideoHyperframes(复用现有渲染管线)。',
      inputSchema: z.object({
        postId: z.string(),
        targetDurationSec: z
          .number()
          .int()
          .min(30)
          .max(120)
          .optional()
          .describe('目标总时长(秒)· 不传则 LLM 自定(60-90s 常见)'),
        primaryChrome: z
          .enum(['mac_browser', 'mac_ide', 'mac_terminal', 'mac_chat', 'iphone_app'])
          .optional()
          .describe('主 chrome 类型 · 不传则 LLM 看题材自动选'),
        frameCount: z
          .number()
          .int()
          .min(3)
          .max(8)
          .optional()
          .describe('帧数 · 不传则 LLM 自定(4-6 常见)'),
      }),
      execute: async ({ postId, targetDurationSec, primaryChrome, frameCount }) => {
        const post = await ctx.prisma.post.findFirst({
          where: { id: postId, accountId: ctx.accountId },
        });
        if (!post) throw new ToolError('post 不存在或不属于当前账号');
        if (!isScreenDemoPost(post)) {
          throw new ToolError(
            `post.contentForm=${post.contentForm} / videoType=${post.videoType ?? 'null'} · ` +
              `本 tool 仅用于 contentForm=video+videoType=screen_demo`,
          );
        }
        if (!post.body || post.body.length < 80) {
          throw new ToolError('post.body 还没生成或太短(< 80 字),先 generatePost');
        }

        const acc = await ctx.prisma.account.findUnique({ where: { id: post.accountId } });
        const targetDur = targetDurationSec ?? 75;
        const targetFrames = frameCount ?? 5;
        const brief = post.brief as Record<string, unknown> | null;
        const briefJson = brief ? JSON.stringify(brief).slice(0, 800) : '{}';

        const llmPrompt = `你是小红书系统演示短视频脚本编导,要把笔记转成"模拟界面操作"的演示视频。

【账号】${acc?.name ?? '内容运营助理'}
【调性】${acc?.voice ?? ''}

【笔记】
标题: ${post.title}
brief: ${briefJson}
正文(前 1500 字): ${(post.body ?? '').slice(0, 1500)}

【本次目标】
totalDurationSec: ${targetDur} 秒
frameCount: ${targetFrames} 帧
primaryChrome: ${primaryChrome ?? '由你看题材定'}

═══════════════════════════════════════════════════════
💻 5 种 windowChrome(选 1-2 种组合):

- mac_browser  · 浏览器演示 · 用 ChatGPT / Notion / 工具网页 · 含 url / tabs / pageHtml
- mac_ide      · 代码编辑器演示 · Cursor/VSCode · 含 sidebar(文件树)/ code / codeLanguage
- mac_terminal · 命令行演示 · ffmpeg / git / npm 命令 · 含 promptPrefix / outputHistory
- mac_chat     · 聊天演示 · iMessage / 微信 · pageHtml 含 <div class="chat-bubble">
- iphone_app   · 手机 App 演示 · appName / appBody

═══════════════════════════════════════════════════════
⚙️ 7 种 action 类型(按 startSec 顺序触发):

- move_cursor · 鼠标移到 {cursorTo:[x,y]} · 单位 px(1080 宽 / 720 高 mac_window 内,左上角=[60,640])
- click       · 点击 {clickAt:[x,y]} · 自动伴随涟漪
- type        · 在 {typeTarget} 写 {typeText} · target 用 CSS selector(常用:#sd-url-{N} / #sd-cmd-{N} / #sd-editor-{N})
- scroll      · 向下滚 {scrollDelta} px · target 是 #sd-page-{N}
- switch_tab  · 切换浏览器 tab(整体闪烁效果)
- show        · 让 {showTarget} 淡入
- hide        · 让 {showTarget} 淡出
- wait        · 占位无动画(让用户消化)

═══════════════════════════════════════════════════════
🔥 系统演示风 7 大节奏(必照搬):

1. 移动鼠标 duration 0.5-1.0s(不要瞬移)
2. 打字 duration = 字符数 × 0.12s(中文)/ × 0.08s(英文)
3. 点击后立即触发后续效果(loading / 弹窗)· 间隔 0.2-0.3s
4. 重要步骤后 wait 1-2s 让用户消化
5. 配音说"看这里"时 actions 同步触发(narration 跟 actions 顺序对应)
6. 每 1.5-2s 一个动作 · 留呼吸感
7. 单帧 8-15s · 配音字数 ≈ duration × 4.5

═══════════════════════════════════════════════════════
💎 浮动 overlay callout(小红书爆款关键!):
每帧 1-2 个 overlay · 让"演示视频"变"小红书 style 教程视频":
- '看这里 ↓' / '记住!' / '关键!' / '粘进去就行' / 'AI 就这么写了'
- pos: top-right / center-right(常用)
- showAtSec / durationSec 跟 actions 配合

═══════════════════════════════════════════════════════
输出严格 JSON(不要 markdown 包裹):

{
  "videoType": "screen_demo",
  "title": "视频标题",
  "coverImagePrompt": "中文 100-200 字 · 小红书 3:4 竖向海报封面 prompt · 顶部 1/3 留白(给标题 overlay)· 不要画大字 · 写实/半写实职场场景 · 配色简洁有冲击力(红黑 / 黄黑 / 蓝白)· 体现笔记主题",
  "frames": [
    {
      "duration": 8,
      "layout": "screen_demo",
      "bigText": "看 AI 怎么帮你写",
      "smallText": "",
      "windowChrome": {
        "type": "mac_browser",
        "url": "chat.openai.com",
        "tabs": [{"name": "ChatGPT"}],
        "activeTab": 0,
        "title": "ChatGPT"
      },
      "screenContent": {
        "pageHtml": "<div id='sd-input-1' style='padding:20px;border:2px solid #ccc;border-radius:8px;'></div><div id='sd-resp-1' style='margin-top:20px;opacity:0'>AI 回复</div>"
      },
      "actions": [
        {"type": "move_cursor", "startSec": 0.5, "durationSec": 0.8, "cursorTo": [500, 1100]},
        {"type": "click",       "startSec": 1.3, "durationSec": 0.3, "clickAt": [500, 1100]},
        {"type": "type",        "startSec": 2.0, "durationSec": 3.0, "typeTarget": "#sd-input-1", "typeText": "帮我写一段..."},
        {"type": "wait",        "startSec": 5.0, "durationSec": 0.8},
        {"type": "show",        "startSec": 5.8, "durationSec": 0.4, "showTarget": "#sd-resp-1"}
      ],
      "overlay": [
        {"text": "看这里 ↓", "pos": "top-right", "style": "callout", "showAtSec": 0.5, "durationSec": 3.5}
      ],
      "narration": "看 AI 怎么帮我写小红书文案 · 把需求粘进去 · 等它回答"
    },
    ...
  ]
}

写作 8 条原则(逐条遵守):
1. 第 1 帧 bigText 用反差/否定/数字/提问钩子(同 short_video 规则)
2. 每帧选 1 个 windowChrome 类型,内容跟笔记主题相关
3. actions 时序合理(鼠标先移到位再点 · 打字时间够长 · wait 让用户消化)
4. action 的 cursorTo / clickAt 坐标在 mac_window 内(左上角 ≈ [60, 640] · 右下 ≈ [1020, 1320])
5. 至少 50% 的帧加 overlay callout("看这里" "记住" 等小红书风)
6. 每帧 narration 跟 actions 顺序对应 · 字数 ≈ duration × 4.5
7. 总时长 ≈ ${targetDur} ± 10% · 帧数 = ${targetFrames}
8. typeTarget / showTarget 必须用 #sd-{xxx}-{frameIdx} 格式(模板预留的 id)`;

        type LLMScript = { title?: string; coverImagePrompt?: string; frames: ShortVideoFrame[] };
        const raw = await chatJSON<LLMScript>({
          system: '你是小红书系统演示风短视频脚本编导。只输出严格 JSON,不要 markdown 包裹。',
          user: llmPrompt,
        });
        if (!raw || !Array.isArray(raw.frames) || raw.frames.length === 0) {
          throw new ToolError('LLM 没给出有效 frames 列表');
        }
        // 2026-05-21 · 提 coverImagePrompt 写库(让 generateVideoImages 能给 screen_demo 生封面)
        const coverImagePrompt = raw.coverImagePrompt
          ? String(raw.coverImagePrompt).slice(0, 500).trim()
          : null;

        // 校验 + 等比缩放
        const frames = raw.frames.map((f) => ({ ...f, layout: 'screen_demo' as const }));
        const totalLLM = frames.reduce((s, f) => s + (f.duration ?? 8), 0);
        let scaledFrames = frames;
        if (Math.abs(totalLLM - targetDur) > targetDur * 0.15) {
          const scale = targetDur / totalLLM;
          scaledFrames = frames.map((f) => ({
            ...f,
            duration: Math.max(5, Math.min(15, Math.round((f.duration ?? 8) * scale))),
          }));
        }
        const finalTotal = scaledFrames.reduce((s, f) => s + f.duration, 0);

        const script: ShortVideoScript = {
          title: raw.title ?? post.title,
          frames: scaledFrames,
          accountName: acc?.name ?? '内容运营助理',
          totalDurationSec: finalTotal,
          videoType: 'screen_demo',
        };

        const updateData: Prisma.PostUpdateInput = {
          videoProps: { shortScript: script } as unknown as Prisma.InputJsonValue,
          videoDurationSec: finalTotal,
        };
        if (post.contentForm === 'video' && !post.videoType) {
          updateData.videoType = 'screen_demo';
        }
        // 2026-05-21 · 写 coverImagePrompt(给 generateVideoImages 生封面用)
        if (coverImagePrompt) {
          updateData.coverImagePrompt = coverImagePrompt;
        }
        await ctx.prisma.post.update({ where: { id: postId }, data: updateData });

        const chromeTypes = Array.from(
          new Set(scaledFrames.map((f) => f.windowChrome?.type).filter(Boolean)),
        );
        const actionCount = scaledFrames.reduce(
          (s, f) => s + (f.actions?.length ?? 0),
          0,
        );
        const overlayCount = scaledFrames.reduce(
          (s, f) => s + (f.overlay?.length ?? 0),
          0,
        );

        return {
          ok: true as const,
          postId,
          totalDurationSec: finalTotal,
          frameCount: scaledFrames.length,
          chromeTypes,
          actionCount,
          overlayCount,
          framesPreview: scaledFrames.map((f, i) => ({
            frameIndex: i,
            duration: f.duration,
            chrome: f.windowChrome?.type,
            actionCount: f.actions?.length ?? 0,
            overlayCount: f.overlay?.length ?? 0,
            bigText: f.bigText,
            narrationChars: f.narration?.length ?? 0,
          })),
          note:
            '接下来 askUserToConfirm(confirm_visual_script, artifactType=screenDemo) · ' +
            '保持后调 generateVoiceForVideo,最后 renderShortVideoHyperframes(复用 classic 渲染管线)。',
        };
      },
    }),
  };
}
