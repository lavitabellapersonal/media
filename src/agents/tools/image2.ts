// Agent tools: image_ai 路径(Stage B 重做版,4 个 tool)
//
// 2026-05-11 大重做关键洞察:
//   v2 配图方向(看正文配场景图,如"白领办公室")完全不对,
//   实际有效的是「演示图」:使用前后对比 / 产物效果 / 操作截图。
//
// 新工作流:
//   1) planVisualScenes(postId)          → 让 LLM 出 3-5 个 scene plan(type+purpose+prompt_zh)
//   2) askUserToConfirm(scenes 确认)    → 用户在 ScenePlanner UI 改 prompt / 删/加
//   3) generateImage2Scene(postId, id)  → 单张生成,把 imageUrl 写回 scenePlan[i]
//   4) regenerateImage2(postId, id, ?prompt) → 用户对某张不满意时,改 prompt 单张重生

import { tool } from 'ai';
import { z } from 'zod';
import { promises as fs } from 'fs';
import path from 'path';
import { Prisma } from '@prisma/client';
import type { AgentCtx } from '../types';
import { ToolError } from '../types';
import { generateImage2 } from '@/lib/image2/gigacoder';
import type { ScenePlanItem, SceneType } from '@/lib/image2/scene-prompts';
import {
  PROMPT_TEMPLATE_DESCRIPTION,
  SCENE_SELECTION_GUIDE,
  REALISM_PREFIX,
  REALISM_SUFFIX,
  FORBIDDEN_INFOGRAPHIC_TRIGGERS,
} from '@/lib/image2/scene-prompts';
import { chatJSON } from '@/lib/llm-chat';

const SCENE_TYPE_VALUES = ['before_after', 'output_showcase', 'product_demo', 'scene'] as const;
const SIZE_VALUES = ['1024x1024', '1024x1536', '1536x1024'] as const;

/** 把 scenePlan JSON 字段安全 parse 成 array */
function readScenePlan(post: { scenePlan: unknown }): ScenePlanItem[] {
  const raw = post.scenePlan;
  if (!raw || !Array.isArray(raw)) return [];
  return raw as ScenePlanItem[];
}

/**
 * 真实感包裹 · 2026-05-13 强化策略
 *
 * gpt-image-2 实测:
 *   - 中文 token 末尾追加 = 弱(可能被忽略)
 *   - 英文 + 开头加 prefix = 强(LLM 看到风格定调)
 *   - 双端包裹 + 反向词列表(NOT cartoon etc) = 最强
 *
 * 同时检测 prompt 里有没有"infographic 触发词"(气泡 / 图标 / 卡片 / 分屏对比 ...)
 * — 这些词会让 gpt-image-2 强行偏向信息图风格 → 出卡通插画
 * 检测到就在 prefix 加额外警告(但不删用户原文,只是强化风格约束)
 */
function wrapPromptForRealism(prompt: string): string {
  // 如果已经包裹过(开头有 Photorealistic),不重复
  if (prompt.trimStart().startsWith('Photorealistic')) return prompt;

  // 检测 infographic 触发词
  const triggered = FORBIDDEN_INFOGRAPHIC_TRIGGERS.filter((kw) =>
    prompt.includes(kw),
  );
  const triggerWarning =
    triggered.length > 0
      ? `\n\n⚠️ DETECTED INFOGRAPHIC TRIGGERS in user prompt: ${triggered.join(', ')}. ` +
        `OVERRIDE these: render as REAL PHOTO of real physical objects, not as flat icons / cards / bubbles / arrows. ` +
        `Replace abstract icons with real-world counterparts (real sticky notes / real paper documents / real laptop screens).`
      : '';

  return REALISM_PREFIX + prompt + REALISM_SUFFIX + triggerWarning;
}

export function buildImage2Tools(ctx: AgentCtx) {
  return {
    /**
     * 第 1 步 · 列分镜计划:LLM 读 brief + body,出 3-5 个 scene plan(不生图)
     * 用户在 UI 看到 plan 后,改 prompt 或加/减,再调 generateImage2Scene 逐张生
     */
    planVisualScenes: tool({
      description:
        '【Stage B 新工具】image_ai 路径的第 1 步:列 3-5 个**演示性**画面分镜计划(不生图)。\n' +
        '与 v2 旧 generateImage2Post 的区别:不直接生图,而是先让用户确认每张图的 type + prompt。\n' +
        '4 类画面(优先级降序,LLM 自己选):\n' +
        '  - before_after  · 前后对比(最强)\n' +
        '  - output_showcase · 产物效果\n' +
        '  - product_demo · 工具操作截图\n' +
        '  - scene · 场景图(降级,默认不要用)\n' +
        '调用前提:post.contentForm=image_ai 且 brief / body 已有内容(generatePost 跑过了)。\n' +
        '生成完写入 post.scenePlan,UI 会渲染 ScenePlanner 让用户改 / 确认。',
      inputSchema: z.object({
        postId: z.string(),
        sceneCount: z.number().int().min(3).max(5).default(4)
          .describe('要列几个分镜,默认 4 个'),
      }),
      execute: async ({ postId, sceneCount }) => {
        const post = await ctx.prisma.post.findFirst({
          where: { id: postId, accountId: ctx.accountId },
        });
        if (!post) throw new ToolError('post 不存在或不属于当前账号');
        if (post.contentForm !== 'image_ai') {
          throw new ToolError(
            `post.contentForm=${post.contentForm},不是 image_ai。先 setSessionMeta({contentForm:'image_ai'})`,
          );
        }
        if (!post.body || post.body.length < 50) {
          throw new ToolError(
            'post.body 还没生成或太短,先 generatePost 把正文写出来再 planVisualScenes',
          );
        }

        const brief = post.brief as Record<string, unknown> | null;
        const briefText = brief
          ? JSON.stringify(brief).slice(0, 800)
          : '(无 brief)';

        // 让 LLM 出 scene plan
        const llmPrompt = `你是小红书内容运营助理的视觉规划师,帮职业账号选**演示性**配图(不是装饰性场景图)。

当前笔记信息:
标题: ${post.title}
正文(前 800 字): ${post.body.slice(0, 800)}
brief: ${briefText}

任务:输出 ${sceneCount} 个画面分镜计划(JSON 数组),每个画面要演示笔记里的具体内容。

${SCENE_SELECTION_GUIDE}

每个 type 的 prompt_zh 写法:

${PROMPT_TEMPLATE_DESCRIPTION.before_after}

${PROMPT_TEMPLATE_DESCRIPTION.output_showcase}

${PROMPT_TEMPLATE_DESCRIPTION.product_demo}

${PROMPT_TEMPLATE_DESCRIPTION.scene}

⚠️ 关键规则:
1. **不要**默认全用 scene 类型(场景图) —— 这是 v2 旧方式,用户明确说"不好用"
2. **优先**用 before_after / output_showcase / product_demo
3. prompt_zh 必须**具体内容描述**,不能抽象("AI 提效" / "高效工作" 这种都不行)
4. 不同 scene 之间用不同 type,不要 4 个都同 type

🆕 🚨 风格强制(2026-05-13 第 2 版 · 用户反馈"还是卡通,要真实感"):

server 端会**自动包裹** photoreal prefix + suffix(英文风格 token),你不用手动拼。
但是**你写的 prompt_zh 内容本身**会决定 gpt-image-2 的输出风格。

🚨🚨🚨 **绝对不要**在 prompt_zh 里写这些词(infographic 触发词,会让 gpt-image-2 强行出卡通信息图):
  ❌ "分屏对比" "分屏画面" "左右分栏标题" "上下分栏标题"
  ❌ "气泡" "对话气泡" "思考气泡" "用户气泡"
  ❌ "红色警示符号" "感叹号符号" "绿色对勾" "红色叉号"
  ❌ "图标" "矢量图标" "插画" "卡通" "扁平"
  ❌ "流程箭头" "清晰流程箭头"
  ❌ "4 个任务卡片" "步骤卡片" "信息卡片"
  ❌ icon / infographic / illustration / cartoon / flat design

✅ 改写策略:把抽象 infographic 元素换成**真实物理物件**
   - "分屏对比" → "两台并排放在木桌上的 MacBook,屏幕显示不同界面"
   - "气泡 + 警示符号" → "电脑边贴着一张红色 sticky note 便利贴,上面手写 '依据是什么?'"
   - "4 个步骤卡片" → "办公桌上摆 4 个文件夹 / 4 张打印好的文档 / 4 本笔记本"
   - "✓ 对勾 / ✗ 叉号" → "笔在纸上画的真实勾号 / 红笔画的叉"

✅ 必须强调:**真实场景 + 真实物件 + 真实光线**。
   场景是"办公桌上拍的照片",不是"用 Figma 画的信息图"。

输出 JSON 格式(严格遵守):
{
  "scenes": [
    { "id": "scene-1", "type": "before_after", "purpose": "...", "prompt_zh": "<纯场景描述,不要加 REALISM 风格 token,server 会自动包裹>" },
    { "id": "scene-2", "type": "output_showcase", "purpose": "...", "prompt_zh": "..." },
    ...
  ]
}`;

        const result = await chatJSON<{ scenes: ScenePlanItem[] }>({
          system: '你是经验丰富的小红书视觉编导。输出严格 JSON,不要 markdown 代码块。',
          user: llmPrompt,
          maxTokens: 3000,
        });

        // 校验 + 清洗
        const scenes: ScenePlanItem[] = (result.scenes ?? [])
          .filter((s) => s && typeof s === 'object')
          .slice(0, 5)
          .map((s, i) => ({
            id: typeof s.id === 'string' && s.id ? s.id : `scene-${i + 1}`,
            type: (SCENE_TYPE_VALUES.includes(s.type as SceneType)
              ? s.type
              : 'scene') as SceneType,
            purpose: String(s.purpose ?? '').slice(0, 100),
            prompt_zh: String(s.prompt_zh ?? '').slice(0, 600),
          }));

        if (scenes.length === 0) {
          throw new ToolError('LLM 没给出有效 scenes,可能 brief/body 太短');
        }

        await ctx.prisma.post.update({
          where: { id: postId },
          data: {
            scenePlan: scenes as unknown as Prisma.InputJsonValue,
          },
        });

        return {
          ok: true as const,
          postId,
          sceneCount: scenes.length,
          scenes: scenes.map((s) => ({
            id: s.id,
            type: s.type,
            purpose: s.purpose,
            promptPreview: s.prompt_zh.slice(0, 80) + (s.prompt_zh.length > 80 ? '…' : ''),
          })),
        };
      },
    }),

    /**
     * 第 2 步 · 单张生成:按 sceneId 生 1 张图,回填 scenePlan[i].imageUrl
     * 用户可以串行调多次,每次生 1 张,中间可看效果再决定下一张
     */
    generateImage2Scene: tool({
      description:
        '【Stage B 新工具】image_ai 路径的第 2 步:按 sceneId 生成**单张** AI 图(~55s)。\n' +
        '调用前提:post.scenePlan 里有这个 sceneId(先 planVisualScenes)。\n' +
        '生成完写回 scenePlan[i].imageUrl 和 generatedAt。\n' +
        '⚠️ 串行调:一次只生 1 张,不要并发(rate limit + 也避免 4 张同时 55s 用户等不及)。\n' +
        '推荐流程:planVisualScenes → 用户确认 → 循环调本工具 N 次(每次传一个 sceneId)。',
      inputSchema: z.object({
        postId: z.string(),
        sceneId: z.string().describe('要生成的 scene 的 id,如 "scene-1"'),
        size: z.enum(SIZE_VALUES).default('1024x1536'), // 2026-05-29 rev2.5 · 默认竖图贴近小红书
      }),
      execute: async ({ postId, sceneId, size }) => {
        const post = await ctx.prisma.post.findFirst({
          where: { id: postId, accountId: ctx.accountId },
        });
        if (!post) throw new ToolError('post 不存在或不属于当前账号');
        if (post.contentForm !== 'image_ai') {
          throw new ToolError(`post.contentForm=${post.contentForm},不是 image_ai`);
        }

        const scenes = readScenePlan(post);
        const idx = scenes.findIndex((s) => s.id === sceneId);
        if (idx < 0) {
          throw new ToolError(
            `scenePlan 里找不到 sceneId=${sceneId}(现有: ${scenes.map((s) => s.id).join(',') || '(空)'})`,
          );
        }

        const scene = scenes[idx];
        if (!scene.prompt_zh) {
          throw new ToolError(`scene ${sceneId} 没有 prompt_zh`);
        }

        // 兜底:如果 LLM 写 prompt_zh 时漏了真实感 token,server 端强制拼上
        // (用户反馈"现在像卡通,要真实感",这是最后一道防线)
        const ensuredPrompt = wrapPromptForRealism(scene.prompt_zh);

        const r = await generateImage2({
          prompt: ensuredPrompt,
          size,
        });

        // 2026-05-24 v13 P0.1 · 走 storage adapter(本地 → public/ · 云上 → OSS)
        const filename = `${sceneId}.png`;
        const key = `image2/${postId}/${filename}`;
        const { getStorage } = await import('@/lib/storage');
        await getStorage().upload(key, Buffer.from(r.base64, 'base64'), { contentType: 'image/png' });
        const imageUrl = key;

        // 更新该 scene 的 imageUrl + generatedAt + ms
        const updatedScenes = [...scenes];
        updatedScenes[idx] = {
          ...scene,
          imageUrl,
          generatedAt: new Date().toISOString(),
          ms: r.ms,
        };

        // imageUrls 字段也同步(方便老 UI 兼容显示)
        const newImageUrls = updatedScenes
          .map((s) => s.imageUrl)
          .filter((u): u is string => !!u);

        await ctx.prisma.post.update({
          where: { id: postId },
          data: {
            scenePlan: updatedScenes as unknown as Prisma.InputJsonValue,
            imageUrls: newImageUrls,
            status: 'draft',
          },
        });

        return {
          ok: true as const,
          postId,
          sceneId,
          type: scene.type,
          imageUrl,
          ms: r.ms,
          revisedPrompt: r.revisedPrompt,
        };
      },
    }),

    /**
     * 改 prompt 重生某张图(用户对某张不满意时调) — 按 sceneId 操作
     */
    regenerateImage2: tool({
      description:
        '【Stage B 重做】按 sceneId 重生某张 AI 图(用户对某张不满意时调)。\n' +
        '可改 prompt(新 prompt_zh)或保持原 prompt 重生(seed 不同会出新结果)。\n' +
        '改了 prompt 后会更新 scenePlan[i].prompt_zh 然后重生。',
      inputSchema: z.object({
        postId: z.string(),
        sceneId: z.string().describe('要重生的 scene 的 id,如 "scene-1"'),
        newPromptZh: z
          .string()
          .min(10)
          .max(600)
          .optional()
          .describe('新的中文 prompt(不传则用原 prompt 重生)'),
        size: z.enum(SIZE_VALUES).default('1024x1536'), // 2026-05-29 rev2.5 · 默认竖图贴近小红书
      }),
      execute: async ({ postId, sceneId, newPromptZh, size }) => {
        const post = await ctx.prisma.post.findFirst({
          where: { id: postId, accountId: ctx.accountId },
        });
        if (!post) throw new ToolError('post 不存在或不属于当前账号');

        const scenes = readScenePlan(post);
        const idx = scenes.findIndex((s) => s.id === sceneId);
        if (idx < 0) {
          throw new ToolError(`scenePlan 里找不到 sceneId=${sceneId}`);
        }

        const scene = scenes[idx];
        const usePrompt = newPromptZh ?? scene.prompt_zh;
        if (!usePrompt) throw new ToolError('既没传 newPromptZh,原 prompt 也没');

        // 兜底真实感 token(同 generateImage2Scene)
        const ensuredPrompt = wrapPromptForRealism(usePrompt);

        const r = await generateImage2({ prompt: ensuredPrompt, size });
        // 2026-05-24 v13 P0.1 · 走 storage adapter
        const filename = `${sceneId}.png`;
        const key = `image2/${postId}/${filename}`;
        const { getStorage } = await import('@/lib/storage');
        await getStorage().upload(key, Buffer.from(r.base64, 'base64'), { contentType: 'image/png' });
        const imageUrl = key;

        const updatedScenes = [...scenes];
        updatedScenes[idx] = {
          ...scene,
          prompt_zh: usePrompt, // 如果改过 prompt,保存新的
          imageUrl,
          generatedAt: new Date().toISOString(),
          ms: r.ms,
        };
        const newImageUrls = updatedScenes
          .map((s) => s.imageUrl)
          .filter((u): u is string => !!u);

        await ctx.prisma.post.update({
          where: { id: postId },
          data: {
            scenePlan: updatedScenes as unknown as Prisma.InputJsonValue,
            imageUrls: newImageUrls,
          },
        });

        return {
          ok: true as const,
          postId,
          sceneId,
          imageUrl,
          ms: r.ms,
          revisedPrompt: r.revisedPrompt,
          promptChanged: !!newPromptZh,
        };
      },
    }),
  };
}
