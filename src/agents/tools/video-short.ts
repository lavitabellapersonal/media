// Agent tools: classic_text_overlay 视频路径(2026-05-19 v8 · 重命名自 short_video)
//
// 工作流(给 LLM 走的):
//   1) generateShortScript({ postId })  → LLM 出脚本(frames[])
//      • 适用主题: 笔记主旨能用 2-6 张大字标语 + 简短旁白讲清的
//      • 2026-05-19 v8:对应 contentForm=video + videoType=classic_text_overlay
//   2) renderShortVideoHyperframes({ postId })  → 跑 hyperframes CLI 渲染
//      • 慢(60s-3min) 同步等返回
//      • 写回 Post.videoUrl / videoDurationSec / videoRenderStatus
//
// 2026-05-19 v8 · 同时 export alias: generateClassicVideoScript / renderClassicVideo

import { tool } from 'ai';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import type { AgentCtx } from '../types';
import { ToolError } from '../types';
import { chatJSON } from '@/lib/llm-chat';
import {
  renderShortVideo,
  type ShortVideoScript,
  type ShortVideoContentType,
} from '@/lib/video/hyperframes';
import { getVideoBackgroundByTheme } from '@/lib/templates';
import { textToSpeech, MinimaxAPIError } from '@/lib/minimax';
import {
  generateImage2,
  Image2APIError,
  Image2NotConfiguredError,
} from '@/lib/image2/gigacoder';
import { promises as fs } from 'fs';
import path from 'path';
import { isVideoContentForm, inferVideoType } from '@/lib/content-form-helpers';

/**
 * 2026-05-19 v8 · 判断 post 是否走 classic_text_overlay(或 screen_demo · 共用 Hyperframes 引擎)pipeline
 * 兼容:
 *   - contentForm='video' + videoType='classic_text_overlay' / 'screen_demo'
 *   - contentForm='short_video' (legacy · 老 post)
 */
function isHyperframesVideoPost(post: { contentForm: string; videoType?: string | null }): boolean {
  if (!isVideoContentForm(post.contentForm)) return false;
  const vt = inferVideoType(post.contentForm, post.videoType as never);
  return vt === 'classic_text_overlay' || vt === 'screen_demo' || vt === null /* 还没选 · 默认 classic */;
}

export function buildShortVideoTools(ctx: AgentCtx) {
  return {
    /**
     * Stage C 第 1 步 · 2026-05-19 v3 升级:分类时长档 + 小红书爆款打法 + 配音脚本
     *
     * 3 档内容类型(自动判断 / 用户可指定):
     *   - news(20s/4 帧):资讯快讯 / 单一信息点 · 配音 ~90 字
     *   - guide(75s/10 帧):干货清单 / N 招 / 工具盘点 · 配音 ~340 字
     *   - story(90s/7 帧):第一人称 / 复盘 / 教训 / 反转 · 配音 ~405 字
     *
     * 判断逻辑:
     *   brief.skeleton=case-study/anti-tutorial → story
     *   brief.skeleton=list → guide
     *   brief.skeleton=hpss-i + 含「第一人称/我/差点/教训」 → story
     *   brief.skeleton=hpss-i + 含「N招/工具/清单」 → guide
     *   brief 短(< 200 字) → news
     *   其他 → guide(兜底中间档)
     *
     * 输出含每帧 narration(配音脚本)· generateVoiceForVideo 拼接成总配音
     */
    generateShortScript: tool({
      description:
        '【Stage C v3 升级 · 2026-05-19】short_video 路径第 1 步:让 LLM 出短视频脚本。\n' +
        '⚠️ v3 重大改动:从「2-6 帧固定 10-45s」升级到「3 档分类」:\n' +
        '   - news (资讯 20s/4 帧):工具速递 / 单一信息点\n' +
        '   - guide (干货 75s/10 帧):N 招 / 清单 / 方法论\n' +
        '   - story (故事 90s/7 帧):第一人称 / 复盘 / 教训\n' +
        '不传 contentType 时 LLM 看 brief.skeleton + 关键词自动判断。\n' +
        '每帧出 bigText + smallText + imagePrompt + **narration(配音脚本)** · 总配音字数 ≈ 总时长 × 4.5。\n' +
        '后端等比缩放校验 frames.duration 总和 = targetDurationSec(±15% 偏差自动校准)。\n' +
        '调用前提:post.contentForm=short_video 且 brief / body 已生成。\n' +
        '完成后用户在 confirm_visual_script 可换档(见 system prompt 3.D Step 4)。',
      inputSchema: z.object({
        postId: z.string(),
        contentType: z
          .enum(['news', 'guide', 'story'])
          .optional()
          .describe(
            '短视频类型 · 不传则 LLM 看 post.brief.skeleton + 关键词自动判断 · news(20s)/guide(75s)/story(90s)',
          ),
        targetDurationSec: z
          .number()
          .int()
          .min(15)
          .max(120)
          .optional()
          .describe(
            '目标总时长(秒)· 不传则按 contentType 默认 news=20/guide=75/story=90',
          ),
        frameCount: z
          .number()
          .int()
          .min(3)
          .max(15)
          .optional()
          .describe(
            '帧数 · 不传则按 contentType 默认 news=4/guide=10/story=7',
          ),
      }),
      execute: async ({
        postId,
        contentType: ctInput,
        targetDurationSec: durInput,
        frameCount: fcInput,
      }) => {
        const post = await ctx.prisma.post.findFirst({
          where: { id: postId, accountId: ctx.accountId },
        });
        if (!post) throw new ToolError('post 不存在或不属于当前账号');
        if (!isHyperframesVideoPost(post)) {
          throw new ToolError(
            `post.contentForm=${post.contentForm} / videoType=${post.videoType ?? 'null'} · ` +
            `本 tool 仅用于 contentForm=video+videoType=classic_text_overlay(或 legacy short_video)`,
          );
        }
        if (!post.body || post.body.length < 50) {
          throw new ToolError('post.body 还没生成或太短,先 generatePost');
        }

        // 拉账号信息让 LLM 知道账号 voice
        const acc = await ctx.prisma.account.findFirst({
          where: { id: ctx.accountId },
          select: { name: true, voice: true, slogan: true },
        });

        const briefJson = JSON.stringify(post.brief ?? {}).slice(0, 600);

        // ====== 2026-05-19 v3 · 决定 contentType + 时长 + 帧数 ======
        const TYPE_DEFAULTS: Record<
          ShortVideoContentType,
          { duration: number; frameCount: number; narrationChars: string }
        > = {
          news: { duration: 20, frameCount: 4, narrationChars: '80-100' },
          guide: { duration: 75, frameCount: 10, narrationChars: '300-380' },
          story: { duration: 90, frameCount: 7, narrationChars: '360-450' },
        };

        let ct: ShortVideoContentType;
        if (ctInput) {
          ct = ctInput;
        } else {
          // 自动判断
          const brief = (post.brief ?? {}) as {
            skeleton?: string;
            angle?: string;
          };
          const skeleton = brief.skeleton ?? '';
          const bodyForCheck = `${post.title} ${post.body.slice(0, 600)} ${brief.angle ?? ''}`;
          const isStoryKw =
            /第一人称|我差点|差点|教训|没想到|居然|发现|后悔|踩坑|翻车|经历/.test(
              bodyForCheck,
            );
          const isGuideKw =
            /N\s*招|\d+\s*招|\d+\s*个工具|清单|盘点|模板|方法论|系统|步骤/.test(
              bodyForCheck,
            );

          if (skeleton === 'case-study' || skeleton === 'anti-tutorial') {
            ct = 'story';
          } else if (skeleton === 'list') {
            ct = 'guide';
          } else if (skeleton === 'hpss-i') {
            ct = isStoryKw ? 'story' : isGuideKw ? 'guide' : 'guide';
          } else if (post.body.length < 200) {
            ct = 'news';
          } else if (isStoryKw) {
            ct = 'story';
          } else {
            ct = 'guide'; // 兜底中间档
          }
        }

        const defaults = TYPE_DEFAULTS[ct];
        const targetDur = durInput ?? defaults.duration;
        const targetFrames = fcInput ?? defaults.frameCount;
        const expectedNarrationChars = Math.round(targetDur * 4.5);

        // ====== LLM prompt 重写 · 加 3 档 + 小红书爆款 8 节奏 ======
        const llmPrompt = `你是小红书爆款短视频脚本编导,要把笔记转成「留人观看 + 互动转化」的视频脚本。

【账号】${acc?.name ?? '内容运营助理'} · ${acc?.slogan ?? ''}
【调性】${acc?.voice ?? '同事感口语化'}

【笔记】
标题: ${post.title}
brief: ${briefJson}
正文(前 1500 字): ${post.body.slice(0, 1500)}

【本次目标】
- contentType: ${ct}
- targetDurationSec: ${targetDur} 秒
- frameCount: ${targetFrames} 帧
- 配音总字数 ≈ ${expectedNarrationChars} 字(${targetDur} × 4.5 字/秒)

═══════════════════════════════════════════════════════
📺 3 种内容类型(本次走 ${ct}):

📰 资讯型 news (20s/4 帧):工具速递 / 单一信息点 / 新闻
   节奏:钩子 5s → 主信息 6s → 数据/例子 5s → CTA 4s
   配音 80-100 字

💎 干货型 guide (75s/10 帧):N 招清单 / 工具盘点 / 方法论
   节奏:钩子 5s → 痛点 8s → 第 1-N 招 各 ~6s → 总结 5s → CTA 5s
   配音 300-380 字

📖 故事型 story (90s/7 帧):第一人称 / 复盘 / 教训 / 反转
   节奏:钩子 5s → 起因 13s → 冲突 15s → 反思 13s → 教训 15s → 建议 13s → CTA 16s
   配音 360-450 字

═══════════════════════════════════════════════════════
🔥 小红书爆款 8 大节奏(必照搬 · 违反 = 重写):

1. **第 1 帧钩子(0-3s)4 选 1**:
   ✅ 数字反差「我 +3 倍」「6 个月赚 50w」
   ✅ 否定句「别再 X 了」「不要...」
   ✅ 提问「你试过 X 吗?」
   ✅ 反差词「差点」「居然」「没想到」「翻车」
   ❌ 禁:「今天给大家分享」「大家好」「让我们来看看」

2. **4-12s 痛点共鸣** · 用具体场景(不抽象),第一人称代入

3. **中间帧每 10s 一个 micro-payoff** · 不让用户等太久才有收获

4. **最后帧 CTA 具体**:「关注+收藏 不迷路」「评论你的版本」「点头像看更多」
   ❌ 禁:空泛「喜欢请关注」

5. **配音语速 4-5 字/秒**:总字数 ≈ ${expectedNarrationChars} 字(${defaults.narrationChars})

6. **帧 duration 5-12s** · < 3s 看不清 / > 12s 信息密度低

7. **bigText 5-15 字** · 短而抓人 · 标语化

8. **smallText 10-30 字** · 可选 · 补充/数字/例子

═══════════════════════════════════════════════════════
输出严格 JSON(不要 markdown 包裹):

{
  "contentType": "${ct}",
  "totalDurationSec": ${targetDur},
  "coverImagePrompt": "中文 100-200 字 · 小红书 3:4 竖向海报感 · 顶部 1/3 留白",
  "frames": [
    {
      "duration": 5,                              // 单帧 5-12s
      "bigText": "字数 5-15 · 标语化",              // 第 1 帧钩子必须 4 选 1
      "smallText": "字数 10-30 · 可选",
      "animation": "fade_scale",                  // fade_scale / slide_up / pop
      "imagePrompt": "中文 80-180 字 · 中部留白",  // gpt-image-2 prompt
      "narration": "字数 ≈ duration × 4.5"        // 配音脚本(要"念出来"的)
    },
    ...共 ${targetFrames} 帧
  ]
}

═══════════════════════════════════════════════════════
🎯 ${ct === 'story' ? '故事型' : ct === 'guide' ? '干货型' : '资讯型'} 弧线模板(逐帧主题对应):

${
  ct === 'story'
    ? `第 1 帧 钩子:用「差点 / 居然 / 没想到」反差词开场,bigText 5-12 字暴击
第 2 帧 起因:「最开始我...」铺垫场景,具体不抽象
第 3 帧 冲突:「但是...」转折点,卡住主角的关键节点
第 4 帧 反思:「我才发现...」第一人称顿悟
第 5 帧 教训:「原来 X 才是关键」具体可复用的洞察
第 6 帧 建议:「下次如果你也...」给观众的行动方法
第 7 帧 CTA:「关注+收藏 看更多 X 教训」`
    : ct === 'guide'
      ? `第 1 帧 钩子:「N 个 X 必看」/「别再 Y 了」打开惊讶感
第 2 帧 痛点:「你是不是也 Z」用户场景代入
第 3-9 帧 第 1-7 招:每帧 1 个独立工具/技巧 · bigText = 招式名 · narration = 怎么用
第 10 帧 总结+CTA:「这 N 招都收藏了再走 · 关注我看更多」`
      : `第 1 帧 钩子:「最新 X 发布 / X 出了」反差或新闻感
第 2 帧 主信息:具体是什么 · 关键参数/特性
第 3 帧 数据/例子:1 个具体数字或案例支撑
第 4 帧 CTA:「点关注追更 X 资讯」`
}

═══════════════════════════════════════════════════════
✅ 7 条铁律(逐条遵守 · 违反任一 = 重写):

1. 第 1 帧 bigText 必须是「反差/否定/数字/提问」4 选 1
2. 每帧 narration 是要「念出来」的配音 · 字数 ≈ duration × 4.5(中间用「·」自然过渡)
3. 每帧 bigText 跟 narration 主题对应 · bigText 更标语化更抓眼
4. 所有 imagePrompt 加「画面中部留白给文字 overlay」
5. 7 帧/10 帧/4 帧严格按 ${ct} 模板,不能少帧不能多帧
6. 总配音字数 ${expectedNarrationChars} 字 ±15%(超了用户没耐心听完,短了画面没声音)
7. 不要在 imagePrompt 里写文字水印(文字由模板 overlay)

输出严格 JSON,不要 markdown 包裹。`;

        const result = await chatJSON<{
          contentType?: string;
          totalDurationSec?: number;
          frames: ShortVideoScript['frames'];
          coverImagePrompt?: string;
        }>({
          system:
            '你是小红书爆款短视频脚本编导,熟悉小红书算法 + AI 生图 + TTS 配音节奏。输出严格 JSON,不要 markdown 代码块。',
          user: llmPrompt,
          maxTokens: 4500,
        });

        // 按 targetFrames 上限(slice 防止 LLM 多输出)
        const rawFrames = (result.frames ?? []).slice(0, targetFrames);
        if (rawFrames.length < 2) {
          throw new ToolError('LLM 没给出 >=2 帧,无法生成短视频');
        }

        const frames = rawFrames.map((f) => {
          const fr = f as ShortVideoScript['frames'][number] & {
            imagePrompt?: string;
            caption?: string;
            narration?: string;
          };
          return {
            duration: Math.min(12, Math.max(3, Number(fr.duration) || 5)), // 2026-05-19 cap 12s
            bigText: String(fr.bigText ?? '').slice(0, 30) || '内容运营助理',
            smallText: fr.smallText
              ? String(fr.smallText).slice(0, 60)
              : undefined,
            animation: (['fade_scale', 'slide_up', 'pop'].includes(
              fr.animation as string,
            )
              ? fr.animation
              : 'fade_scale') as 'fade_scale' | 'slide_up' | 'pop',
            imagePrompt: fr.imagePrompt
              ? String(fr.imagePrompt).slice(0, 400)
              : undefined,
            // 2026-05-29 rev2.4 · caption 缺省回退 narration 前 30 字做字幕
            // (小红书大量静音刷屏场景 · 配音"念了但屏幕不显示"信息归零 · 字幕兜底)
            caption: fr.caption
              ? String(fr.caption).slice(0, 60)
              : fr.narration
                ? String(fr.narration).slice(0, 30)
                : undefined,
            narration: fr.narration
              ? String(fr.narration).slice(0, 300)
              : undefined,
          };
        });

        // ====== 等比缩放校验 · frames 总时长应 ≈ targetDur ±15% ======
        const actualDur = frames.reduce((s, f) => s + f.duration, 0);
        const drift = Math.abs(actualDur - targetDur) / targetDur;
        if (drift > 0.15 && actualDur > 0) {
          const scale = targetDur / actualDur;
          frames.forEach((f) => {
            f.duration = Math.max(
              3,
              Math.min(12, Math.round(f.duration * scale)),
            );
          });
        }

        const coverImagePrompt = result.coverImagePrompt
          ? String(result.coverImagePrompt).slice(0, 500)
          : undefined;

        // 2026-05-16 v1 · 从 post.theme 派生颜色(默认 ins-clean 浅灰)
        const colors = getVideoBackgroundByTheme(post.theme);
        const finalTotalDur = frames.reduce((s, f) => s + f.duration, 0);
        const script: ShortVideoScript = {
          title: post.title,
          frames,
          bgColor: colors.bgColor,
          textColor: colors.textColor,
          accentColor: colors.accentColor,
          accountName: acc?.name ?? '内容运营助理',
          contentType: ct,
          totalDurationSec: finalTotalDur,
          videoType: 'classic_text_overlay',  // 2026-05-19 v8 · 冗余字段 · 跟 post.videoType 一致
        };

        // 写入 post.videoProps.shortScript + coverImagePrompt + videoDurationSec
        // 2026-05-19 v8 · 兼容老 post(contentForm=short_video)· 用 isVideoContentForm 判断
        const updateData: Prisma.PostUpdateInput = {
          videoProps: { shortScript: script } as unknown as Prisma.InputJsonValue,
          coverImagePrompt: coverImagePrompt ?? null,
          videoDurationSec: finalTotalDur,
        };
        // 如果是新 contentForm=video 但 videoType 没填(用户跳过 confirm_video_type),
        // 默认给 classic_text_overlay(走 v6 行为兼容)
        if (post.contentForm === 'video' && !post.videoType) {
          updateData.videoType = 'classic_text_overlay';
        }
        await ctx.prisma.post.update({
          where: { id: postId },
          data: updateData,
        });

        const framesWithPromptCount = frames.filter(
          (f) => f.imagePrompt,
        ).length;
        const framesWithNarrationCount = frames.filter(
          (f) => f.narration,
        ).length;
        const totalNarrationChars = frames.reduce(
          (s, f) => s + (f.narration?.length ?? 0),
          0,
        );

        return {
          ok: true as const,
          postId,
          contentType: ct,
          frameCount: frames.length,
          totalDurationSec: finalTotalDur,
          targetDurationSec: targetDur,
          narrationStats: {
            framesWithNarration: framesWithNarrationCount,
            totalChars: totalNarrationChars,
            expectedChars: expectedNarrationChars,
            ratio: totalNarrationChars / expectedNarrationChars,
          },
          framesPreview: frames.map((f, i) => ({
            idx: i + 1,
            duration: f.duration,
            bigText: f.bigText,
            animation: f.animation,
            hasImagePrompt: !!f.imagePrompt,
            hasNarration: !!f.narration,
            narrationLen: f.narration?.length ?? 0,
          })),
          imagePromptStats: {
            framesWithPrompt: framesWithPromptCount,
            hasCoverPrompt: !!coverImagePrompt,
          },
          nextStep:
            `已生成【${ct}】型 ${frames.length} 帧 ${finalTotalDur}s 脚本(配音 ${totalNarrationChars} 字)· ` +
            '接下来 askUserToConfirm(confirm_visual_script · 让用户调档或保持),' +
            '保持后调 generateVideoImages 生图(90-150s),最后 generateVoiceForVideo 配音 + render。',
        };
      },
    }),

    /**
     * Stage C 第 1.5 步 · 2026-05-17 v2 新增
     * 用 gpt-image-2 给「封面 + 每帧」并发生图。前置:generateShortScript 已跑过。
     * 2 张/批限并发避免 gigacoder rate-limit;单张失败留 null,后续 hyperframes 退化纯色。
     */
    generateVideoImages: tool({
      description:
        '【Stage C+ · 2026-05-17 v2 / 2026-05-21 v10.1 放宽】视频图生成 · 用 gpt-image-2 给封面 + 每帧并发生图。\n' +
        '前置:post.coverImagePrompt 已填(发布封面 · 所有 videoType 都用)· 可选 post.videoProps.shortScript.frames[i].imagePrompt(帧背景 · 仅 classic/screen_demo)。\n' +
        '产出:cover.png(所有 videoType)+ frame-*.png(仅 classic/screen_demo · 有 shortScript.frames 时)。\n' +
        '耗时:仅封面 30-60s · 封面+4 帧并发约 90-150s。\n' +
        '调用时机:generateShortScript/generateScreenDemoScript/generatePPTScript/generateLongScript 任一完成后 → askUserToConfirm(confirm_visual_script)→ **本 tool**\n' +
        'XHS_API_KEY 没配/失效 → ok:false + 引导 .env 配 GigaCoder key,降级跳本步走纯色版。',
      inputSchema: z.object({
        postId: z.string(),
        batchSize: z
          .number()
          .int()
          .min(1)
          .max(5)
          .default(2)
          .describe('并发批次大小 · 默认 2 张/批 · gigacoder rate-limit 时可降到 1'),
      }),
      execute: async ({ postId, batchSize }) => {
        const post = await ctx.prisma.post.findFirst({
          where: { id: postId, accountId: ctx.accountId },
        });
        if (!post) throw new ToolError('post 不存在或不属于当前账号');
        // 2026-05-21 v10.1 放宽:所有 video 类型都能调(都需要发布封面)
        // classic / screen_demo 同时生封面 + 帧背景 · ppt / tools_list 只生封面
        if (!isVideoContentForm(post.contentForm)) {
          throw new ToolError(
            `post.contentForm=${post.contentForm} · 本 tool 仅用于 video 类型 post`,
          );
        }
        // 2026-05-21 v10.1 放宽:shortScript 可选(ppt_diagram / tools_list 没 shortScript · 只生封面)
        const props = post.videoProps as { shortScript?: ShortVideoScript } | null;
        const script = props?.shortScript;

        // 拼任务表:封面 + 每帧(frames 仅 classic / screen_demo 有)
        type Task = {
          kind: 'cover' | 'frame';
          idx: number; // cover idx=0;frame idx=帧下标
          prompt: string;
          label: string; // 显示用
        };
        const tasks: Task[] = [];
        if (post.coverImagePrompt) {
          tasks.push({
            kind: 'cover',
            idx: 0,
            prompt: post.coverImagePrompt,
            label: '封面',
          });
        }
        if (script?.frames) {
          script.frames.forEach((f, i) => {
            if (f.imagePrompt) {
              tasks.push({
                kind: 'frame',
                idx: i,
                prompt: f.imagePrompt,
                label: `第${i + 1}帧`,
              });
            }
          });
        }
        if (tasks.length === 0) {
          return {
            ok: false as const,
            postId,
            errorKind: 'NO_PROMPTS' as const,
            message:
              'post.coverImagePrompt 为空 · 且 shortScript.frames[].imagePrompt 也无 · ' +
              '先调 generateShortScript / generateScreenDemoScript / generatePPTScript / generateLongScript 让 LLM 出 prompt',
          };
        }

        const outDir = path.join(process.cwd(), 'public', 'video', postId);
        await fs.mkdir(outDir, { recursive: true });

        type SuccessEntry = {
          idx: number;
          kind: 'cover' | 'frame';
          frameIdx: number;
          filename: string;
          revisedPrompt: string;
          ms: number;
        };
        type FailEntry = {
          idx: number;
          kind: 'cover' | 'frame';
          frameIdx: number;
          err: string;
          isConfigError: boolean;
        };
        const successes: SuccessEntry[] = [];
        const failures: FailEntry[] = [];
        const startMs = Date.now();

        // 分批并发
        for (let off = 0; off < tasks.length; off += batchSize) {
          const slice = tasks.slice(off, off + batchSize);
          const settled = await Promise.allSettled(
            slice.map((t) =>
              generateImage2({
                prompt: t.prompt,
                size: '1024x1536', // 2:3 ≈ 9:16 · object-fit cover 拉伸填满 1080×1920
                timeoutMs: 180_000,
              }),
            ),
          );
          for (let j = 0; j < slice.length; j++) {
            const t = slice[j];
            const r = settled[j];
            if (r.status === 'rejected') {
              const reason = r.reason as unknown;
              const isConfigError = reason instanceof Image2NotConfiguredError;
              const errMsg =
                reason instanceof Error ? reason.message : String(reason);
              failures.push({
                idx: off + j,
                kind: t.kind,
                frameIdx: t.idx,
                err: errMsg.slice(0, 200),
                isConfigError,
              });
              continue;
            }
            const filename =
              t.kind === 'cover' ? 'cover.png' : `frame-${t.idx + 1}.png`;
            // 2026-05-24 v13 P0.1 · 走 storage adapter
            const key = `video/${postId}/${filename}`;
            const { getStorage: _getStorage } = await import('@/lib/storage');
            await _getStorage().upload(
              key,
              Buffer.from(r.value.base64, 'base64'),
              { contentType: 'image/png' },
            );
            // DB 字段保留前导 / 兼容老数据(resolveAssetUrl 两种格式都吞)
            const relUrl = `/${key}`;
            // 2026-05-21 v10.1 · script 可选(ppt/tools_list 没 shortScript)· cover 走 post.coverImageUrl
            if (t.kind === 'cover') {
              if (script) script.coverImageUrl = relUrl;
              // 同步 cover 到 post.coverImageUrl(下面 prisma.update 用)
            } else if (script) {
              script.frames[t.idx].imageUrl = relUrl;
            }
            successes.push({
              idx: off + j,
              kind: t.kind,
              frameIdx: t.idx,
              filename,
              revisedPrompt: r.value.revisedPrompt ?? '',
              ms: r.value.ms,
            });
          }
        }

        // 持久化 — coverImageUrl + script(含帧 imageUrl)
        // 2026-05-21 v10.1 · cover 优先从 successes 找(适配 ppt/tools_list 没 script 的情况)
        const coverSuccess = successes.find((s) => s.kind === 'cover');
        const coverImageUrl = coverSuccess
          ? `/video/${postId}/${coverSuccess.filename}`
          : (script?.coverImageUrl ?? null);
        const updateData: Prisma.PostUpdateInput = {
          coverImageUrl,
        };
        // 仅 script 存在时才写回 videoProps(避免覆盖 ppt/tools_list 的 pptScript/VideoProps)
        if (script) {
          updateData.videoProps = {
            ...((post.videoProps as object | null) ?? {}),
            shortScript: script,
          } as unknown as Prisma.InputJsonValue;
        }
        await ctx.prisma.post.update({
          where: { id: postId },
          data: updateData,
        });

        const totalMs = Date.now() - startMs;
        const allFailed = successes.length === 0;
        const hasGigacoderConfigError = failures.some((f) => f.isConfigError);

        if (allFailed && hasGigacoderConfigError) {
          return {
            ok: false as const,
            postId,
            errorKind: 'NOT_CONFIGURED' as const,
            generated: 0,
            failed: failures.length,
            totalMs,
            message:
              'gpt-image-2 未配置:.env 缺 XHS_API_KEY(GigaCoder API key)· 配好后重跑;暂时跳本步,后续 hyperframes 退化纯色背景',
          };
        }
        if (allFailed) {
          return {
            ok: false as const,
            postId,
            errorKind: 'ALL_FAILED' as const,
            generated: 0,
            failed: failures.length,
            failures,
            totalMs,
            message: `所有 ${tasks.length} 张图生成失败(${totalMs}ms)· 看 failures 排查 · 暂时跳本步,后续 hyperframes 退化纯色`,
          };
        }

        // 2026-05-21 v10.1 · script 可能 undefined(ppt_diagram / tools_list)· safe access
        const finalCoverUrl = coverImageUrl;
        const framesWithImage = script?.frames
          ? script.frames
              .map((f, i) => (f.imageUrl ? i + 1 : null))
              .filter((x): x is number => x !== null)
          : [];
        return {
          ok: true as const,
          postId,
          generated: successes.length,
          failed: failures.length,
          totalMs,
          coverUrl: finalCoverUrl,
          framesWithImage,
          failures: failures.length > 0 ? failures : undefined,
          message:
            `✅ gpt-image-2 生成 ${successes.length}/${tasks.length} 张(耗时 ${Math.round(totalMs / 1000)}s)` +
            (failures.length > 0
              ? ` · ${failures.length} 张失败将退化纯色背景`
              : '') +
            (finalCoverUrl ? ' · 封面已就绪' : ' · 无封面图'),
          nextStep: script
            ? '接下来调 generateVoiceForVideo 出配音,然后 renderShortVideoHyperframes 渲染最终 MP4'
            : '封面已就绪 · 接下来按 videoType 调对应渲染 tool(ppt_diagram→renderPPTVideo / tools_list→renderLongVideoRemotion)',
        };
      },
    }),

    /**
     * Stage C 第 2 步 · 跑 hyperframes 渲染 MP4
     */
    renderShortVideoHyperframes: tool({
      description:
        '【Stage C 新工具】short_video 路径第 2 步:把 post.videoProps.shortScript 渲染成 MP4。\n' +
        '调用前必须先 generateShortScript。\n' +
        '内部调 hyperframes CLI · 慢任务 1-3 分钟 · tool 同步等返回。\n' +
        '完成后写 post.videoUrl + videoRenderStatus=done + videoDurationSec,UI 自动显示 MP4。\n' +
        '失败(ffmpeg 缺失/CLI 超时)→ videoRenderStatus=failed + videoRenderError + 抛错,降级提示用户。',
      inputSchema: z.object({
        postId: z.string(),
      }),
      execute: async ({ postId }) => {
        const post = await ctx.prisma.post.findFirst({
          where: { id: postId, accountId: ctx.accountId },
        });
        if (!post) throw new ToolError('post 不存在或不属于当前账号');
        if (!isHyperframesVideoPost(post)) {
          throw new ToolError(
            `post.contentForm=${post.contentForm} / videoType=${post.videoType ?? 'null'} · ` +
            `本 tool 仅渲染 Hyperframes 视频(classic_text_overlay / screen_demo)`,
          );
        }

        const props = post.videoProps as { shortScript?: ShortVideoScript } | null;
        const script = props?.shortScript;
        if (!script || !script.frames) {
          throw new ToolError('post.videoProps.shortScript 不存在,先调 generateShortScript');
        }

        // 标记 rendering
        await ctx.prisma.post.update({
          where: { id: postId },
          data: {
            videoRenderStatus: 'rendering',
            videoRenderError: null,
          },
        });

        try {
          // 2026-05-16 v1:如果 post 有 voiceNarrationUrl,渲染时 ffmpeg 合成 MP4+MP3
          // 否则跑无音 MP4(老行为兼容)
          const audioPathAbs = post.voiceNarrationUrl
            ? path.join(process.cwd(), 'public', post.voiceNarrationUrl.replace(/^\//, ''))
            : undefined;
          const r = await renderShortVideo(postId, script, audioPathAbs);
          await ctx.prisma.post.update({
            where: { id: postId },
            data: {
              videoUrl: r.videoUrl,
              videoDurationSec: r.durationSec,
              videoRenderStatus: 'done',
              videoRenderedAt: new Date(),
              status: 'draft',
            },
          });
          return {
            ok: true as const,
            postId,
            videoUrl: r.videoUrl,
            durationSec: r.durationSec,
            sizeBytes: r.sizeBytes,
            ms: r.ms,
          };
        } catch (e) {
          const msg = e instanceof Error ? e.message : String(e);
          await ctx.prisma.post.update({
            where: { id: postId },
            data: {
              videoRenderStatus: 'failed',
              videoRenderError: msg.slice(0, 1000),
            },
          });
          // return-not-throw(避免 LLM hallucinate)
          return {
            ok: false as const,
            postId,
            errorMessage: `短视频渲染失败: ${msg.slice(0, 200)}`,
            hint:
              '可能 ffmpeg 没装(brew install ffmpeg) / hyperframes 网络下载 chrome 失败 / 模板有 bug。' +
              '降级:告诉用户"短视频路径暂时不可用,先用图文出"。',
          };
        }
      },
    }),

    /**
     * Stage C+ · 2026-05-16 v1 短视频升级 · Minimax TTS 生成配音
     *
     * 用账号 minimaxVoiceId(从 /settings/accounts 配置) + post.body 前 1500 字
     * → 落 public/audio/{postId}/narration.mp3 + Post.voiceNarrationUrl
     *
     * 调用时机:在 generateShortScript / generateLongScript 之后,renderShortVideoHyperframes / renderLongVideoRemotion 之前
     * 适用:short_video / long_video 两路径都用
     * 前置:账号必须先在 /settings/accounts 「🎙️ 声音克隆」配 voiceId · 否则报错引导
     */
    generateVoiceForVideo: tool({
      description:
        '【Stage C+/D+ · 2026-05-19 v3 升级】用账号克隆的 Minimax 声音给短/长视频生成配音 mp3。\n' +
        '调用时机:short_video 或 long_video 路径,已经跑完 generateScript + 用户 confirm_visual_script 后。\n' +
        '前置:账号最好已克隆声音(没的话自动 fallback 预置音色)。\n' +
        '配音文本优先级(2026-05-19 v3 改):\n' +
        '  1. 用户传 text 参数\n' +
        '  2. **从 post.videoProps.shortScript.frames[].narration 拼接**(LLM 生脚本时已对齐时长)\n' +
        '  3. **fallback 用 post.body 截到 totalDurationSec × 4.5 字**(老 post 兼容)\n' +
        '失败时(无 voiceId / Minimax 错误)返回 ok:false + 明确指引;不抛错阻塞流程。\n' +
        '生成后写 post.voiceNarrationUrl,render 自动 detect 合成带配音 MP4。',
      inputSchema: z.object({
        postId: z.string(),
        text: z
          .string()
          .max(2000)
          .optional()
          .describe(
            '要配音的文本 · 不传则优先用 shortScript.frames[].narration 拼接,fallback post.body 截到 totalDurationSec × 4.5 字',
          ),
        model: z
          .enum(['speech-2.8-hd', 'speech-2.8-turbo'])
          .default('speech-2.8-hd')
          .describe('speech-2.8-hd 默认(高保真) · 2.8-turbo 快(< 2s)但质量略差'),
      }),
      execute: async ({ postId, text, model }) => {
        const post = await ctx.prisma.post.findUnique({ where: { id: postId } });
        if (!post) throw new ToolError('post 不存在');

        const account = await ctx.prisma.account.findUnique({
          where: { id: ctx.accountId },
          select: { minimaxVoiceId: true, minimaxVoiceLabel: true },
        });
        // 2026-05-16 v1.1 修:没克隆音不再阻塞,自动 fallback 到 env MINIMAX_VOICE_ID 预置音色
        const useClonedVoice = !!account?.minimaxVoiceId;
        const voiceIdToUse = account?.minimaxVoiceId ?? null;
        const voiceLabel = useClonedVoice
          ? (account?.minimaxVoiceLabel ?? account?.minimaxVoiceId ?? '克隆音')
          : `预置音色(${process.env.MINIMAX_VOICE_ID ?? 'male-qn-jingying'})`;

        // 2026-05-19 v3 · 优先用 frames[].narration 拼配音脚本
        const props = post.videoProps as
          | { shortScript?: ShortVideoScript }
          | null;
        const script = props?.shortScript;
        const narrationFromFrames = script?.frames
          ?.map((f) => f.narration?.trim())
          .filter((n): n is string => !!n && n.length > 0)
          .join(' · ');
        const totalDurationSec = script?.totalDurationSec ?? 30;
        const expectedChars = Math.round(totalDurationSec * 4.5);

        let useText: string;
        let textSource: 'user' | 'narration' | 'body_fallback';
        if (text) {
          useText = text.slice(0, 2000).trim();
          textSource = 'user';
        } else if (narrationFromFrames && narrationFromFrames.length >= 5) {
          useText = narrationFromFrames;
          textSource = 'narration';
        } else {
          // 老 post(没 narration)· 按 totalDurationSec × 4.5 截 post.body(替代以前的硬截 1500 字)
          useText = (post.body ?? '').slice(0, expectedChars).trim();
          textSource = 'body_fallback';
        }

        if (useText.length < 5) {
          return {
            ok: false as const,
            errorKind: 'TEXT_TOO_SHORT',
            postId,
            message: `配音文本太短(${useText.length} 字)· 需要至少 5 字。先调 generateShortScript / generatePostText 出脚本`,
          };
        }

        try {
          console.time(`[generateVoiceForVideo] post=${postId}`);
          const result = await textToSpeech({
            text: useText,
            voiceId: voiceIdToUse,  // null 时 lib 内部 fallback env MINIMAX_VOICE_ID
            model,
          });
          console.timeEnd(`[generateVoiceForVideo] post=${postId}`);

          // 2026-05-24 v13 P0.1 · 走 storage adapter
          const audioKey = `audio/${postId}/narration.mp3`;
          const { getStorage: _getStorage } = await import('@/lib/storage');
          await _getStorage().upload(
            audioKey,
            Buffer.from(result.audioBase64, 'base64'),
            { contentType: 'audio/mpeg' },
          );
          const relUrl = `/${audioKey}`;
          await ctx.prisma.post.update({
            where: { id: postId },
            data: {
              voiceNarrationUrl: relUrl,
              voiceNarrationLen: result.durationMs,
              voiceNarrationGeneratedAt: new Date(),
            },
          });

          // 2026-05-19 v3 · 加 textSource 字段 + 字数对齐校验,让 LLM 知道用了哪种来源
          const actualDurSec = result.durationMs / 1000;
          const videoDurSec = totalDurationSec;
          const drift = videoDurSec
            ? Math.abs(actualDurSec - videoDurSec) / videoDurSec
            : 0;

          return {
            ok: true as const,
            postId,
            voiceNarrationUrl: relUrl,
            durationSec: actualDurSec,
            videoDurationSec: videoDurSec,
            durationDriftPct: Math.round(drift * 100),
            textLen: useText.length,
            expectedTextLen: expectedChars,
            textSource, // 'user' | 'narration' | 'body_fallback'
            voiceLabel,
            useClonedVoice,
            message:
              `✅ Minimax TTS 已生成 ${actualDurSec.toFixed(1)}s 配音 ` +
              `(${useClonedVoice ? '克隆音' : '预置音'}「${voiceLabel}」, ${useText.length} 字 · 来源:${textSource === 'narration' ? 'shortScript.narration' : textSource === 'user' ? '用户传入' : 'post.body 兜底'})` +
              (videoDurSec
                ? ` · 视频时长 ${videoDurSec}s · 偏差 ${Math.round(drift * 100)}%`
                : '') +
              '。接下来调 renderShortVideoHyperframes 或 renderLongVideoRemotion 合成 MP4+音轨' +
              (useClonedVoice ? '' : ' · 想用你自己的声音去 /settings/accounts 录一段'),
          };
        } catch (e) {
          if (e instanceof MinimaxAPIError) {
            return {
              ok: false as const,
              errorKind: 'MINIMAX_ERROR',
              postId,
              errorMessage: e.message,
              message:
                `Minimax TTS 失败: ${e.message}。` +
                '检查 .env 的 MINIMAX_API_KEY 是否有效 · 或文本太长(> 5000 字)?',
            };
          }
          throw e;
        }
      },
    }),
  };
}
