// 2026-05-20 v10 P0.1 · 真实样本库 helper
//
// 用途:每次 generatePost 时按 vertical 路由 · 挑 2-3 篇拼到 prompt 最前面 few-shot
// 目标:让 LLM 学真实人写笔记的不规则节奏(而不是机械执行 v9 的硬清单)

import type { PrismaClient } from '@prisma/client';
import type { Vertical } from './vertical-module';

export interface HumanSampleLite {
  id: string;
  source: string;            // 'seed' | 'self_top' | 'manual'
  vertical: string;
  skeleton: string | null;
  openingStyle: string | null;
  title: string;
  body: string;
  ces: number | null;
}

/**
 * 挑 2-3 篇样本给 LLM few-shot
 *
 * 规则:
 *   1. WHERE manualVerified=true + enabled=true(自动反哺的未 verify 的不参与)
 *   2. 优先 vertical 匹配 · 跨 vertical 兜底用 generic 类
 *   3. 排除 excludeIds(最近 N 次 prompt 已注入过的样本 · 避免撞车)
 *   4. 按 ces desc + source='seed' 优先 排序
 *   5. 取 2-3 篇 · 混 skeleton + 混 openingStyle(尽量不同)
 */
export async function pickSamplesForPrompt(opts: {
  prisma: PrismaClient;
  accountId: string;
  vertical: Vertical;
  skeleton?: string;
  excludeIds?: string[];
  count?: number;
}): Promise<HumanSampleLite[]> {
  const { prisma, accountId, vertical, excludeIds = [], count = 2 } = opts;

  // 1. 优先匹配 vertical(全局共享 + 本账号专属)
  const primary = (await prisma.humanSample.findMany({
    where: {
      manualVerified: true,
      enabled: true,
      vertical,
      AND: [{ OR: [{ accountId: null }, { accountId }] }],
      NOT: { id: { in: excludeIds } },
    },
    take: 10,
    orderBy: [{ source: 'asc' /* seed 字典序在前 */ }, { ces: 'desc' }],
  })) as unknown as HumanSampleLite[];

  // 2. 不够就拿 generic 兜底
  let pool: HumanSampleLite[] = primary;
  if (pool.length < count) {
    const fallback = (await prisma.humanSample.findMany({
      where: {
        manualVerified: true,
        enabled: true,
        vertical: 'generic',
        AND: [{ OR: [{ accountId: null }, { accountId }] }],
        NOT: { id: { in: excludeIds } },
      },
      take: count - pool.length,
      orderBy: [{ ces: 'desc' }],
    })) as unknown as HumanSampleLite[];
    pool = [...pool, ...fallback];
  }

  // 2026-05-29 rev1 · 从 top 10 高 CES 池 Fisher-Yates 洗牌再挑 ·
  // 解决「每次注入同 2 篇 → 学节奏退化成学这两篇」(反同质化) · 无需 session.meta 状态追踪
  // 池都是 manualVerified + CES top 10,随机取 2 个质量都不差,且每次轮换不同
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  // 3. 多样化挑选 · 尽量混 skeleton + 混 openingStyle
  const picked: HumanSampleLite[] = [];
  const usedSkeletons = new Set<string>();
  const usedOpenings = new Set<string>();
  // 第一轮:挑 ces 最高的 · 各 skeleton/opening 各 1 个
  for (const s of pool) {
    if (picked.length >= count) break;
    const skel = s.skeleton ?? '';
    const open = s.openingStyle ?? '';
    if (usedSkeletons.has(skel) && usedOpenings.has(open)) continue;
    picked.push(s);
    if (skel) usedSkeletons.add(skel);
    if (open) usedOpenings.add(open);
  }
  // 第二轮:不够就硬填
  for (const s of pool) {
    if (picked.length >= count) break;
    if (picked.find((p) => p.id === s.id)) continue;
    picked.push(s);
  }
  // 2026-05-22 v11 P0.A · 命中跟踪 console.log(开发期诊断用)
  // eslint-disable-next-line no-console
  console.log(
    `[pickSamples] vertical=${vertical} · pool=${pool.length} · picked=${picked.length} · ` +
      `first="${picked[0]?.title ?? '(none)'}" · skeletons=[${picked.map((s) => s.skeleton).join(',')}]`,
  );
  return picked;
}

/**
 * 把样本拼成 markdown few-shot 段落(注入 LLM system prompt)
 *
 * 核心提示「学节奏不学主题」 · 防止 LLM 直接抄样本里的具体词组/品牌/设备名
 */
export function formatSamplesAsFewShot(samples: HumanSampleLite[]): string {
  if (samples.length === 0) return '';

  const blocks = samples.map((s, i) => {
    const meta = [s.vertical, s.skeleton, s.openingStyle].filter(Boolean).join(' / ');
    return `### 样本 ${i + 1} · ${meta}${s.ces ? ` · CES ${Math.round(s.ces)}` : ''}

**标题**: ${s.title}

**正文**:
${s.body.trim()}`;
  });

  return `## 真实爆款样本(${samples.length} 篇 · 学节奏不学主题)

下面是真实的小红书爆款笔记 · 仔细看它们的**节奏**:

${blocks.join('\n\n---\n\n')}

## 学习重点(看节奏 · 不抄具体)

观察样本里这些特征 · 自己生成时也要有:
- **段落长度剧烈波动**:同一篇里既有 10 字短段也有 200 字长段
- **句长混合**:感叹 3 字 + 短句 6-12 字 + 长叙述 20+ 字 自然混搭
- **情绪起伏**:后悔/自嘲/真香/破防 自然混存 · 不是统一正面教学式
- **极具体数字**:精确到「47 分钟」「¥39」「2 次」 · 不要「显著提升」
- **网络流行语自然穿插**:绝绝子/笑死/谁懂啊/绷不住/听劝/真香/服了 · 但每篇不超过 2-3 个 · 不堆砌
- **emoji 随机穿插**:情绪转折处 · 不是段首规律堆砌 · 一篇 ≤ 8 个
- **关键词无意识重复**:同一词出现 3-5 次自然 · 不刻意用同义词替换
- **缺点主动坦承**:「就是味道有点大,但忍了」 · 不要完美论
- **私人代入感**:「你那种感觉我懂」 · 不要「用户通常」

## 重要禁止

⚠️ **只学节奏 · 不要抄主题/具体词组/品牌名/设备名**

样本里的 ChatGPT/Cursor/Notion/老板/客户 等具体名词都是它们自己主题里的 · 你的笔记主题不同 · 不要硬塞这些词。

⚠️ **不要照搬开头/结尾句式** · 学的是「节奏波动」+ 「情绪真实感」 · 不是具体表达。
`;
}

/**
 * 把样本 id 列表写到 session.meta 里 · 给下次 generatePost 排除重复
 * (Stage 1 暂不实现 · v10 后期 cron 反哺时用)
 */
export function recentSampleIds(_session: unknown): string[] {
  return [];
}
