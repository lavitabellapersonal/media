// 账号 niche 语义关键词集 · LLM 一次性算 · 30 天 cache
//
// 2026-05-17 v3 选题升级 · 解决「NICHE_KW 静态字典只 13 项,用户 niches 不在字典里就误判荒着」问题。
//
// 用户反馈原文:
//   "能不能不要写死,而且定的比较宽泛一些,现在就是太死了。即 AI+职场这个方向都行"
//
// 设计:
//   - 每个 niche 算 10-20 个宽泛语义关键词(场景词、动作词、相邻概念)
//   - 关键词宽得多,匹配松,避免"明明发过这类 post 但 niche keyword 没命中就误判 0 篇"
//   - 30 天 TTL · 用户可去 UI 「🔄 重算」主动刷新
//
// 复用方:
//   - src/agents/tools/query.ts:listNicheCoverage (替换原 NICHE_KW 硬字典)

import type { PrismaClient } from '@prisma/client';
import { chatJSON } from '@/lib/llm-chat';

const TTL_DAYS = 30;
const TTL_MS = TTL_DAYS * 86_400_000;

const SYSTEM_PROMPT = `你是小红书运营的 niche 语义专家。
任务:给账号每个 niche(运营方向)产出一套宽泛的语义关键词,涵盖该 niche 的场景词、动作词、工具词、相邻概念。

要求:
1. 输出严格 JSON,key=niche 字符串,value=string 数组
2. 每个 niche 给 10-20 个关键词,**宽泛些**,不要太严格:
   - 直接相关词(如 niche=「AI 写周报」→ "周报", "汇报", "日报")
   - 场景词(如「上班", "职场", "打工"」)
   - 工具/品牌词(如「ChatGPT", "GPT", "AI 工具"」)
   - 相邻概念(如「总结", "复盘", "工作记录"」)
3. 关键词 2-8 字 · 不带空格 / 不带 emoji / 不带括号
4. 不要重复词
5. 每个 niche 至少 1 个英文词(如 "AI" / "GPT" / "Excel"),便于 post.body 含英文时匹配

【示例】niche="AI 写周报":
  ["AI", "ChatGPT", "GPT", "周报", "日报", "月报", "汇报", "总结", "复盘",
   "工作记录", "上班", "职场", "打工", "同事", "提效", "AI 写作", "AI 助手"]

【示例】niche="AI+职场"(用户的宽泛方向):
  ["AI", "ChatGPT", "GPT", "Claude", "职场", "上班", "打工", "同事", "工作",
   "办公", "提效", "效率", "AI 工具", "AI 助手", "AI 写作", "周报", "汇报", "邮件"]

输出格式:{"niche A": ["kw1", "kw2", ...], "niche B": [...]}`;

export interface NicheKeywordsMap {
  [niche: string]: string[];
}

export interface NicheKeywordsResult {
  keywords: NicheKeywordsMap;
  source: 'cache' | 'llm' | 'fallback';
  ageMs?: number;
  computedAt?: Date;
}

/**
 * 拿账号的 niche 关键词集 · 30 天 cache · 过期/不存在 LLM 现算
 *
 * 失败兜底:用 niche 本身 + 简单 sanitize 当唯一关键词(跟原 NICHE_KW 兜底一致)
 */
export async function getOrComputeNicheKeywords(
  prisma: PrismaClient,
  accountId: string,
): Promise<NicheKeywordsResult> {
  const account = await prisma.account.findUnique({
    where: { id: accountId },
    select: { niches: true, nicheKeywords: true, nicheKeywordsUpdatedAt: true },
  });
  if (!account) {
    return { keywords: {}, source: 'fallback' };
  }
  if (account.niches.length === 0) {
    return { keywords: {}, source: 'fallback' };
  }

  // 1. cache hit · < 30 天 · 且 niches 没变(关键词 key 覆盖所有 niches)
  if (
    account.nicheKeywords &&
    account.nicheKeywordsUpdatedAt &&
    Date.now() - account.nicheKeywordsUpdatedAt.getTime() < TTL_MS
  ) {
    const cached = account.nicheKeywords as unknown as NicheKeywordsMap;
    const cachedKeys = new Set(Object.keys(cached));
    const allCovered = account.niches.every((n) => cachedKeys.has(n));
    if (allCovered) {
      return {
        keywords: cached,
        source: 'cache',
        ageMs: Date.now() - account.nicheKeywordsUpdatedAt.getTime(),
        computedAt: account.nicheKeywordsUpdatedAt,
      };
    }
    // niches 改了 · 重算
  }

  // 2. LLM 算
  return recomputeNicheKeywords(prisma, accountId, account.niches);
}

/**
 * 强制重新计算关键词集(覆盖 cache)· 用户改 niches / 点 UI 「🔄 重算」时调
 */
export async function recomputeNicheKeywords(
  prisma: PrismaClient,
  accountId: string,
  niches?: string[],
): Promise<NicheKeywordsResult> {
  if (!niches) {
    const account = await prisma.account.findUnique({
      where: { id: accountId },
      select: { niches: true },
    });
    if (!account || account.niches.length === 0) {
      return { keywords: {}, source: 'fallback' };
    }
    niches = account.niches;
  }
  if (niches.length === 0) {
    return { keywords: {}, source: 'fallback' };
  }

  const userPrompt = [
    `账号 niches:`,
    ...niches.map((n, i) => `${i + 1}. ${n}`),
    `\n请给每个 niche 列 10-20 个宽泛的语义关键词,JSON 格式输出。`,
  ].join('\n');

  try {
    const parsed = await chatJSON<Record<string, unknown>>({
      system: SYSTEM_PROMPT,
      user: userPrompt,
      maxTokens: 2000,
      temperature: 0.3,
    });

    // 校验 + 清理
    const cleaned: NicheKeywordsMap = {};
    for (const niche of niches) {
      const rawArr = parsed[niche];
      const kws: string[] = [];
      const seen = new Set<string>();
      // 永远包含 niche 字面前部分(分裂括号前)+ niche 字面全
      const baseTokens = [niche.split(/[（(]/, 1)[0].trim(), niche.trim()];
      for (const t of baseTokens) {
        if (t.length >= 2 && t.length <= 30 && !seen.has(t)) {
          seen.add(t);
          kws.push(t);
        }
      }
      if (Array.isArray(rawArr)) {
        for (const item of rawArr) {
          if (typeof item !== 'string') continue;
          const k = item
            .trim()
            .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
            .replace(/[(（].*?[)）]/g, '')
            .trim();
          if (k.length < 2 || k.length > 20) continue;
          if (seen.has(k)) continue;
          seen.add(k);
          kws.push(k);
          if (kws.length >= 25) break;
        }
      }
      cleaned[niche] = kws;
    }

    // 至少有一个 niche 有 >= 3 个关键词才算成功
    const anyValid = Object.values(cleaned).some((arr) => arr.length >= 3);
    if (!anyValid) {
      return fallbackKeywords(niches);
    }

    // 持久化
    const now = new Date();
    await prisma.account.update({
      where: { id: accountId },
      data: {
        nicheKeywords: cleaned as unknown as object,
        nicheKeywordsUpdatedAt: now,
      },
    });

    return { keywords: cleaned, source: 'llm', ageMs: 0, computedAt: now };
  } catch (e) {
    // eslint-disable-next-line no-console
    console.warn(
      '[recomputeNicheKeywords] LLM failed:',
      e instanceof Error ? e.message : e,
    );
    return fallbackKeywords(niches);
  }
}

/**
 * LLM 失败兜底:用 niche 字面 + 去括号版当唯一关键词
 */
function fallbackKeywords(niches: string[]): NicheKeywordsResult {
  const map: NicheKeywordsMap = {};
  for (const n of niches) {
    const head = n.split(/[（(]/, 1)[0].trim();
    const full = n.trim();
    const set = new Set([head, full].filter((s) => s.length >= 2));
    map[n] = Array.from(set);
  }
  return { keywords: map, source: 'fallback' };
}
