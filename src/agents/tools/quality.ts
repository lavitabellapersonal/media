// 2026-05-20 v9 P0.6 · 发布前 9 维度评分器
//
// 调用时机:用户 confirm_body 通过 → agent 调本 tool → 看分数
//   - 总分 < 70:在 confirm_publish 提示**黄牌警告 + 9 维明细 + 改写建议**(软阈值)
//   - 总分 ≥ 70:正常进发布流程
//
// 评分逻辑:一次 LLM call 出 9 项分数 + 总分 + 扣分原因 + 修改建议
// 数据落 post.qualityScore JSON 字段(给 ChatPreview / publish 流程读)

import { tool } from 'ai';
import { z } from 'zod';
import { Prisma, type PrismaClient } from '@prisma/client';
import type { AgentCtx } from '../types';
import { ToolError } from '../types';
import { chatJSON } from '@/lib/llm-chat';

/** 9 维度权重(来自调研文件 2 · 总分 100) */
const QUALITY_DIMENSIONS = [
  { key: 'topic_need',    weight: 15, label: '选题需求',   desc: '痛点强度 / 目标人群清晰度 / 场景具体度' },
  { key: 'title_click',   weight: 15, label: '标题点击',   desc: '利益点 / 反差 / 对象 / 具体性 / 一致性 · 9-15 字 + 含数字或反差词' },
  { key: 'cover_first',   weight: 10, label: '封面首屏',   desc: '主体清晰 / 文字可读 / 信息压缩 / 视觉停顿(看 cover 卡 / coverImageUrl)' },
  { key: 'body_struct',   weight: 15, label: '正文结构',   desc: '开头钩子 / 结论前置 / 分点清晰 / 节奏 / 套 4 骨架之一' },
  { key: 'save_value',    weight: 15, label: '收藏价值',   desc: '清单 / 步骤 / 参数 / 路线 / 对比 / 避坑 / 可复制模板' },
  { key: 'evidence',      weight: 10, label: '可信证据',   desc: '真实经历 / 过程细节 / 适用边界 / 来源 / 5 锚点(时间/数字/品牌/翻车/口语)' },
  { key: 'interaction',   weight:  8, label: '互动设计',   desc: '自然评论问题 / 分歧点 / 补充空间 / 结尾 4 类钩子(收藏/评论/转发/关注)' },
  { key: 'keyword',       weight:  7, label: '关键词标签', desc: '搜索词布局 / 标签相关性 / 长尾覆盖 · 4-6 个标签' },
  { key: 'compliance',    weight:  5, label: '合规安全',   desc: '无极限词 / 无诱导 / 无虚假 / 无敏感 / 已勾 AIGC' },
] as const;

type DimensionKey = (typeof QUALITY_DIMENSIONS)[number]['key'];

interface DimensionScore {
  score: number;       // 该维度满分内的分数(如 title_click 权重 15,最高 15)
  reasons: string[];   // 扣分原因
}

interface QualityScoreResult {
  total: number;                              // 0-100
  dimensions: Record<DimensionKey, DimensionScore>;
  topIssues: string[];                        // 最大 3-5 个扣分点
  topSuggestions: string[];                   // 可执行修改建议
  scoredAt: string;                           // ISO 时间戳
  grade: 'A' | 'B' | 'C' | 'D' | 'F';        // A ≥ 85 / B 70-85 / C 60-70 / D 50-60 / F < 50
}

function grade(total: number): QualityScoreResult['grade'] {
  if (total >= 85) return 'A';
  if (total >= 70) return 'B';
  if (total >= 60) return 'C';
  if (total >= 50) return 'D';
  return 'F';
}

/**
 * 2026-05-22 v11 P0.C · 内部评分函数(从 scorePostForPublish.execute 抽出来)
 *
 * 给 generatePost 内嵌调用 · markPublished 兜底调用 · 不走 tool wrap
 *
 * 返回 QualityScoreResult + 写库 post.qualityScore JSON
 */
export async function runQualityScore(opts: {
  prisma: PrismaClient;
  accountId: string;
  postId: string;
}): Promise<QualityScoreResult> {
  const { prisma, accountId, postId } = opts;
  const post = await prisma.post.findFirst({
    where: { id: postId, accountId },
  });
  if (!post) throw new ToolError('post 不存在或不属于当前账号');
  if (!post.body || post.body.length < 50) {
    throw new ToolError('post.body 还没生成或太短 · 先 generatePost');
  }

  const sc = post.selfCheck as Record<string, unknown> | null;
  const cr = post.critic as Record<string, unknown> | null;
  const cards = Array.isArray(post.cards) ? post.cards : [];
  const coverCard = cards.find(
    (c) => c && typeof c === 'object' && (c as { type?: string }).type === 'cover',
  ) as { data?: Record<string, unknown> } | undefined;

  const dimSpec = QUALITY_DIMENSIONS.map(
    (d) => `  - ${d.key}(${d.label}, 满分 ${d.weight}):${d.desc}`,
  ).join('\n');

  const llmPrompt = `你是小红书内容质量评审,要给一篇笔记做发布前 9 维度评分(0-100 分)。

【笔记】
标题: ${post.title}
contentForm: ${post.contentForm} · videoType: ${post.videoType ?? '-'}
brief: ${JSON.stringify(post.brief).slice(0, 400)}
skeleton: ${post.skeleton ?? '-'}
正文(前 1500 字):
${(post.body ?? '').slice(0, 1500)}

tags: ${post.tags.join(' / ')}
cover 卡: ${coverCard ? JSON.stringify(coverCard.data).slice(0, 200) : '(无)'}
coverImageUrl: ${post.coverImageUrl ?? '(无)'}
selfCheck(5 锚点 + 结尾钩子): ${sc ? JSON.stringify(sc).slice(0, 300) : '(无)'}
critic 之前评分: ${cr ? JSON.stringify(cr).slice(0, 200) : '(无)'}
aigcLabeled: ${post.aigcLabeled}

【评分 9 维度(权重)】
${dimSpec}

【评分规则】
- 每维度按权重给分(0 到 weight · 不能超 weight)
- 总分 = 9 维度分数之和(理论 0-100)
- 严格 + 可解释 · 每维度扣分必须给具体原因(原文片段或缺失项)
- 总分 < 70:笔记发布命中率低 · 应该改

【输出严格 JSON(不要 markdown 包裹)】
{
  "dimensions": {
    "topic_need":    { "score": 12, "reasons": ["..."] },
    "title_click":   { "score": 13, "reasons": ["..."] },
    "cover_first":   { "score":  8, "reasons": ["..."] },
    "body_struct":   { "score": 14, "reasons": ["..."] },
    "save_value":    { "score": 11, "reasons": ["..."] },
    "evidence":      { "score":  9, "reasons": ["..."] },
    "interaction":   { "score":  6, "reasons": ["..."] },
    "keyword":       { "score":  5, "reasons": ["..."] },
    "compliance":    { "score":  5, "reasons": ["..."] }
  },
  "topIssues": ["扣分最重的 3-5 个问题"],
  "topSuggestions": ["可执行修改建议 3-5 条"]
}

⚠️ score 必须 ≤ 对应维度的 weight`;

  const llmResult = await chatJSON<{
    dimensions: Record<DimensionKey, DimensionScore>;
    topIssues: string[];
    topSuggestions: string[];
  }>({
    system:
      '你是小红书内容质量评审,严格按 9 维度评分。输出严格 JSON,不要 markdown 代码块。' +
      '评分要严 · 0 分罚到位 · 不要拍脑袋打高分。',
    user: llmPrompt,
    maxTokens: 2500,
  });

  // 校验 + clamp
  const dimensions: Record<string, DimensionScore> = {};
  let total = 0;
  for (const d of QUALITY_DIMENSIONS) {
    const raw = llmResult.dimensions?.[d.key as DimensionKey];
    const score = Math.max(0, Math.min(d.weight, Math.round(raw?.score ?? 0)));
    const reasons = Array.isArray(raw?.reasons)
      ? raw.reasons.filter((r) => typeof r === 'string').slice(0, 5)
      : [];
    dimensions[d.key] = { score, reasons };
    total += score;
  }
  total = Math.max(0, Math.min(100, total));

  const topIssues = (llmResult.topIssues ?? []).filter((s) => typeof s === 'string').slice(0, 5);
  const topSuggestions = (llmResult.topSuggestions ?? [])
    .filter((s) => typeof s === 'string')
    .slice(0, 5);
  const result: QualityScoreResult = {
    total,
    dimensions: dimensions as Record<DimensionKey, DimensionScore>,
    topIssues,
    topSuggestions,
    scoredAt: new Date().toISOString(),
    grade: grade(total),
  };

  await prisma.post.update({
    where: { id: postId },
    data: { qualityScore: result as unknown as Prisma.InputJsonValue },
  });

  // eslint-disable-next-line no-console
  console.log(
    `[qualityScore] post=${postId} · total=${total}/100 · grade=${result.grade} · topIssue="${topIssues[0] ?? '-'}"`,
  );

  return result;
}

export function buildQualityTools(ctx: AgentCtx) {
  return {
    /**
     * 发布前 9 维度评分器(软阈值)
     * - 用户 confirm_body 通过后 + confirm_publish 之前调
     * - < 70 不阻断,只在 confirm_publish 给黄牌警告
     */
    scorePostForPublish: tool({
      description:
        '【2026-05-20 v9 P0.6 新】发布前 9 维度评分器(0-100 分软阈值)。\n' +
        '9 维度(权重):选题需求 15 / 标题点击 15 / 封面首屏 10 / 正文结构 15 / 收藏价值 15 / 可信证据 10 / 互动设计 8 / 关键词标签 7 / 合规安全 5。\n' +
        '调用时机:用户 confirm_body 通过后 + confirm_publish 之前。\n' +
        '【软阈值】< 70 不阻断 markPublished · 但 agent 应在 confirm_publish 时**先讲清扣分原因 + 改写建议** · 让用户决定是发还是改。\n' +
        '总分 / 9 维度明细 / 扣分原因 / 修改建议都会写到 post.qualityScore(给 UI 显黄牌用)。',
      inputSchema: z.object({
        postId: z.string(),
      }),
      execute: async ({ postId }) => {
        // 2026-05-22 v11 P0.C · 委托给 runQualityScore 内部函数
        const result = await runQualityScore({
          prisma: ctx.prisma,
          accountId: ctx.accountId,
          postId,
        });
        return {
          ok: true as const,
          postId,
          total: result.total,
          grade: result.grade,
          dimensions: Object.fromEntries(
            Object.entries(result.dimensions).map(([k, v]) => [k, v.score]),
          ),
          topIssues: result.topIssues,
          topSuggestions: result.topSuggestions,
          // 给 agent 决策用
          recommendation:
            result.total < 60
              ? `🚫 总分 ${result.total} < 60 · markPublished 会被阻断 · 必须先 critic-diagnose 改写`
              : result.total < 70
                ? `⚠️ 总分 ${result.total} · C 级 · 黄牌警告 · 讲清「${result.topIssues[0] ?? '主要扣分点'}」给用户 · 让用户决定改 or 发`
                : result.total < 85
                  ? `✅ 总分 ${result.total} · B 级 · 可以发 · 有 ${result.topIssues.length} 项小问题供参考`
                  : `✨ 总分 ${result.total} · A 级 · 高质量 · 可直接发`,
        };
      },
    }),
  };
}
