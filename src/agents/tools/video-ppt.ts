// 2026-05-19 v8 · ppt_diagram 视频 agent tools(Remotion)
//
// 工作流:
//   1) generatePPTScript({ postId })  → LLM 出 PPTScript(slides + 5 种 diagram)
//   2) renderPPTVideo({ postId })     → Remotion 渲染 MP4
//
// 渲染管线复用 lib/video/remotion-render.ts:startRender(传 compositionId='PPTVideo')

import { tool } from 'ai';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import type { AgentCtx } from '../types';
import { ToolError } from '../types';
import { chatJSON } from '@/lib/llm-chat';
import { startRender } from '@/lib/video/remotion-render';
import { calcPPTDurationInFrames, PPT_TEMPLATES, type PPTScript } from '@/remotion/ppt/types';
import { isVideoContentForm, inferVideoType } from '@/lib/content-form-helpers';

/** 判断 post 是否走 ppt_diagram pipeline */
function isPPTVideoPost(post: { contentForm: string; videoType?: string | null }): boolean {
  if (!isVideoContentForm(post.contentForm)) return false;
  const vt = inferVideoType(post.contentForm, post.videoType as never);
  return vt === 'ppt_diagram';
}

export function buildPPTVideoTools(ctx: AgentCtx) {
  return {
    /**
     * 出 PPT 图解风视频脚本
     * - LLM 两步法:第 1 步选 layout+diagram(meta planning)· 第 2 步填数据
     * - 5 种 diagram 模型:flow/matrix/pyramid/funnel/callout
     * - 3 套视觉模板:minimal/colorful/tech
     */
    generatePPTScript: tool({
      description:
        '【2026-05-19 v8 新】ppt_diagram 视频路径第 1 步:让 LLM 出 PPT 图解脚本(slides + 5 种 diagram)。\n' +
        '前置:post.contentForm=video + videoType=ppt_diagram + brief/body 已生成。\n' +
        'LLM 选 layout(cover/diagram/bullets/quote/end)+ diagram(flow/matrix/pyramid/funnel/callout)+ 填数据 + 出 narration。\n' +
        '后续:askUserToConfirm(confirm_visual_script, artifactType=pptScript)→ generateVoiceForVideo → renderPPTVideo。',
      inputSchema: z.object({
        postId: z.string(),
        targetDurationSec: z
          .number()
          .int()
          .min(45)
          .max(180)
          .optional()
          .describe('目标总时长(秒)· 不传则 LLM 自定(60-120s 常见)'),
        slideCount: z
          .number()
          .int()
          .min(3)
          .max(12)
          .optional()
          .describe('slide 数 · 不传则 LLM 自定(5-8 常见)'),
        template: z
          .enum(['minimal', 'colorful', 'tech'])
          .optional()
          .describe('视觉模板 · 不传则 LLM 看题材自动选'),
      }),
      execute: async ({ postId, targetDurationSec, slideCount, template }) => {
        const post = await ctx.prisma.post.findFirst({
          where: { id: postId, accountId: ctx.accountId },
        });
        if (!post) throw new ToolError('post 不存在或不属于当前账号');
        if (!isPPTVideoPost(post)) {
          throw new ToolError(
            `post.contentForm=${post.contentForm} / videoType=${post.videoType ?? 'null'} · ` +
              `本 tool 仅用于 contentForm=video+videoType=ppt_diagram`,
          );
        }
        if (!post.body || post.body.length < 80) {
          throw new ToolError('post.body 还没生成或太短(< 80 字),先 generatePost');
        }

        const acc = await ctx.prisma.account.findUnique({ where: { id: post.accountId } });

        const targetDur = targetDurationSec ?? 90;
        const targetSlides = slideCount ?? 6;
        const tpl = template ?? 'minimal';
        const brief = post.brief as Record<string, unknown> | null;
        const briefJson = brief ? JSON.stringify(brief).slice(0, 800) : '{}';

        // LLM prompt: PPT 风脚本编导(两步法 + 5 diagram 选型规则)
        const llmPrompt = `你是 PPT 图解短视频脚本编导,要把笔记转成 PPT 风讲解视频。

【账号】${acc?.name ?? '内容运营助理'} · ${acc?.slogan ?? ''}
【调性】${acc?.voice ?? ''}

【笔记】
标题: ${post.title}
brief: ${briefJson}  ← 含 skeleton/angle
正文(前 1500 字): ${(post.body ?? '').slice(0, 1500)}

【本次目标】
totalDurationSec: ${targetDur} 秒
slideCount: ${targetSlides} slide
template: ${tpl}

═══════════════════════════════════════════════════════
📊 5 种 slide layout:
- cover  · 封面(大标题 + 副标题) · 1 个(开场 5s)
- diagram · 图解(主力 · 占 50-70%) · 1-3 个(每 10-15s)
- bullets · 列点(标题 + 3-5 要点 stagger 飞入) · 0-2 个(每 8-12s)
- quote   · 大引用(转折/升华) · 0-1 个(每 6-8s)
- end     · 结尾 CTA · 1 个(收尾 5-8s)

═══════════════════════════════════════════════════════
🎯 5 种 diagram 选型规则(看你要讲清的概念):
- flow    · N 个步骤/流程("先...然后...最后"/方法 1/2/3)
  data: { steps: [{label, sublabel?, icon?}, ...], direction: 'horizontal'|'vertical' }
- matrix  · 2 维度选择(重要 vs 紧急/2×2 象限/四种类型)
  data: { xAxis: {left, right}, yAxis: {top, bottom}, quadrants: [{label, items[]}, ×4] }
- pyramid · 层级/优先级(金字塔/马斯洛/黄金圈)
  data: { layers: [{label, sublabel?, color?}, ...], bottomToTop?: boolean }
- funnel  · 漏斗/转化(AARRR/从看到买/从 100% 到 5%)
  data: { stages: [{label, value}, ...] }  ← value 用百分比 or 数字
- callout · 大数字突出(85%/3 倍/N 个)
  data: { number: '85', unit?: '%', subtitle?: '的人都做错了' }

═══════════════════════════════════════════════════════
🔥 PPT 风爆款节奏(必照搬):

1. 第 1 slide cover · 大标题钩子 4 选 1(同 short_video 8 节奏):
   ✅ 数字反差「我 +3 倍」「6 个月赚 50w」
   ✅ 否定句「别再 X 了」「不要...」
   ✅ 提问「你试过 X 吗?」
   ✅ 反差词「差点」「居然」「没想到」
   ❌ 禁「今天给大家分享」「大家好」「让我们来看看」

2. 中间 slide 75% 是 diagram(图解)· 不要全是 bullets 文字

3. 每个 diagram 跟一段 narration:配音读到第 N 个节点时,diagram 第 N 元素已经入场
   (后端帧驱动自动同步 · LLM 只需要保证 narration 按节点顺序读)

4. 最后 slide end · CTA 具体:「关注+收藏 不迷路」「评论你的版本」

5. 配音语速 4-5 字/秒 · 每 slide narration 字数 ≈ durationSec × 4.5

6. slide durationSec 5-15s · 平均 10s · 总 ${targetDur}s ÷ ${targetSlides} ≈ ${Math.round(
          targetDur / targetSlides,
        )}s/slide

═══════════════════════════════════════════════════════
输出严格 JSON(不要 markdown 包裹):

{
  "videoType": "ppt_diagram",
  "template": "${tpl}",
  "primaryColor": "${PPT_TEMPLATES[tpl].primary}",
  "accentColor": "${PPT_TEMPLATES[tpl].accent}",
  "title": "...(视频标题)",
  "accountName": "${acc?.name ?? '内容运营助理'}",
  "totalDurationSec": ${targetDur},
  "coverImagePrompt": "中文 100-200 字 · 小红书 3:4 竖向海报封面 prompt · 顶部 1/3 留白(给标题 overlay)· 不要画大字 · 简洁 PPT 风海报感 · 配色跟 ${tpl} 模板呼应 · 体现笔记核心概念",
  "slides": [
    {
      "slideIndex": 0,
      "layout": "cover",
      "title": "PPT 大标题 · 钩子 4 选 1",
      "durationSec": 5,
      "narration": "配音文本 · 约 22 字"
    },
    {
      "slideIndex": 1,
      "layout": "diagram",
      "title": "段落小标题",
      "diagram": { "type": "flow", "direction": "horizontal", "steps": [{"label":"调研","icon":"🔍"},{"label":"原型","icon":"✏️"},{"label":"测试","icon":"🧪"}] },
      "durationSec": 12,
      "narration": "配音 · 跟 diagram 节点顺序对应 · 约 54 字"
    },
    ...
    {
      "slideIndex": N-1,
      "layout": "end",
      "title": "关注 + 收藏",
      "durationSec": 6,
      "narration": "评论你的版本 · 不迷路"
    }
  ]
}

写作 7 条原则(逐条遵守):
1. 第 1 slide(cover)必须用反差/否定/数字/提问钩子,不能空话
2. 中间至少 60% slide 用 diagram(不要全是 bullets 文字)
3. 选 diagram type 时严格按规则:N 步骤→flow / 2 维度→matrix / 层级→pyramid / 漏斗→funnel / 突出数字→callout
4. 每 slide narration 字数 ≈ durationSec × 4.5(普通话 4.5 字/秒)
5. narration 跟 diagram 节点顺序对应(讲第 1 步 → flow 第 1 个 box 入场,讲第 2 步 → 第 2 个,以此类推)
6. 最后 slide end CTA 具体,禁空泛"喜欢请关注"
7. slides 总 durationSec 求和 ≈ ${targetDur}(允许 ±10% 偏差)`;

        // 调 LLM 出脚本
        type LLMScript = Omit<PPTScript, 'totalDurationSec'> & {
          totalDurationSec?: number;
          coverImagePrompt?: string;
          slides: PPTScript['slides'];
        };
        const raw = await chatJSON<LLMScript>({
          system: '你是小红书 PPT 图解风短视频脚本编导。只输出严格 JSON,不要 markdown 包裹。',
          user: llmPrompt,
        });
        if (!raw || !Array.isArray(raw.slides) || raw.slides.length === 0) {
          throw new ToolError('LLM 没给出有效 slides 列表');
        }
        // 2026-05-21 · 提 coverImagePrompt 让 generateVideoImages 能生封面
        const coverImagePrompt = raw.coverImagePrompt
          ? String(raw.coverImagePrompt).slice(0, 500).trim()
          : null;

        // 校验 + 等比缩放 durationSec 到 targetDur ± 10%
        const totalLLM = raw.slides.reduce((s, sl) => s + (sl.durationSec ?? 8), 0);
        let slides = raw.slides;
        if (Math.abs(totalLLM - targetDur) > targetDur * 0.1) {
          const scale = targetDur / totalLLM;
          slides = slides.map((sl) => ({
            ...sl,
            durationSec: Math.max(4, Math.min(15, Math.round((sl.durationSec ?? 8) * scale))),
          }));
        }
        const finalTotal = slides.reduce((s, sl) => s + sl.durationSec, 0);

        const pptScript: PPTScript = {
          videoType: 'ppt_diagram',
          template: tpl,
          primaryColor: raw.primaryColor || PPT_TEMPLATES[tpl].primary,
          accentColor: raw.accentColor || PPT_TEMPLATES[tpl].accent,
          title: raw.title || post.title,
          accountName: raw.accountName || acc?.name || '内容运营助理',
          totalDurationSec: finalTotal,
          slides,
        };

        // 写库 · post.videoProps.pptScript + videoType + videoDurationSec
        const updateData: Prisma.PostUpdateInput = {
          videoProps: { pptScript } as unknown as Prisma.InputJsonValue,
          videoDurationSec: finalTotal,
        };
        if (post.contentForm === 'video' && !post.videoType) {
          updateData.videoType = 'ppt_diagram';
        }
        // 2026-05-21 · 写 coverImagePrompt 给 generateVideoImages 生封面用
        if (coverImagePrompt) {
          updateData.coverImagePrompt = coverImagePrompt;
        }
        await ctx.prisma.post.update({ where: { id: postId }, data: updateData });

        const diagramTypes = slides
          .filter((s) => s.layout === 'diagram' && s.diagram)
          .map((s) => s.diagram!.type);
        const totalNarrationChars = slides.reduce((s, sl) => s + (sl.narration?.length ?? 0), 0);

        return {
          ok: true as const,
          postId,
          totalDurationSec: finalTotal,
          slideCount: slides.length,
          template: tpl,
          diagramTypes,
          totalNarrationChars,
          expectedNarrationChars: Math.round(finalTotal * 4.5),
          slidesPreview: slides.map((sl) => ({
            slideIndex: sl.slideIndex,
            layout: sl.layout,
            title: sl.title,
            duration: sl.durationSec,
            diagramType: sl.diagram?.type,
            bulletCount: sl.bullets?.length ?? 0,
            narrationChars: sl.narration?.length ?? 0,
          })),
          note:
            '接下来 askUserToConfirm(confirm_visual_script, artifactType=pptScript) · ' +
            '保持后调 generateVoiceForVideo,最后 renderPPTVideo。',
        };
      },
    }),

    /**
     * 跑 Remotion 渲染 PPT 视频
     */
    renderPPTVideo: tool({
      description:
        '【2026-05-19 v8 新】ppt_diagram 视频路径第 2 步:用 Remotion 渲染 PPTVideo Composition。\n' +
        '前置:generatePPTScript 已跑过(post.videoProps.pptScript 存在)+ generateVoiceForVideo(可选 · 配音)\n' +
        '渲染 60-120s · 失败时降级提示用户。',
      inputSchema: z.object({ postId: z.string() }),
      execute: async ({ postId }) => {
        const post = await ctx.prisma.post.findFirst({
          where: { id: postId, accountId: ctx.accountId },
        });
        if (!post) throw new ToolError('post 不存在或不属于当前账号');
        if (!isPPTVideoPost(post)) {
          throw new ToolError(
            `post.contentForm=${post.contentForm} / videoType=${post.videoType ?? 'null'} · ` +
              `本 tool 仅渲染 ppt_diagram 视频`,
          );
        }

        const props = post.videoProps as { pptScript?: PPTScript } | null;
        const pptScript = props?.pptScript;
        if (!pptScript || !pptScript.slides || pptScript.slides.length === 0) {
          throw new ToolError(
            'post.videoProps.pptScript 不存在或无效 · 先调 generatePPTScript',
          );
        }

        const durationInFrames = calcPPTDurationInFrames(pptScript, 30);

        try {
          const outPath = await startRender(
            postId,
            pptScript as unknown as Record<string, unknown>,
            { compositionId: 'PPTVideo', durationInFrames },
          );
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
              'PPT 视频渲染完成 · MP4 已落 data/video-renders/{postId}.mp4 · ' +
              '接下来 askUserToConfirm(confirm_content) 让用户看成品。',
          };
        } catch (e) {
          const msg = e instanceof Error ? e.message : String(e);
          return {
            ok: false as const,
            postId,
            errorMessage: `PPT 视频渲染失败: ${msg.slice(0, 300)}`,
            hint:
              '可能原因:\n' +
              '1. Remotion bundle 失败(看 webpack 错)\n' +
              '2. Chrome Headless Shell 下载失败(设 PUPPETEER_EXECUTABLE_PATH)\n' +
              '3. PPTSlide / diagram 组件抛错(看 React error stack)\n' +
              '降级:告诉用户"PPT 渲染失败 · 看是不是某个 diagram 数据有问题"',
          };
        }
      },
    }),
  };
}
