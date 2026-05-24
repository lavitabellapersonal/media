// 查询智能化 · 从 account.niches 派生具体子词
//
// 用途:agent 选题时 / 用户点 "🔄 一键扫" 时,要给 Tavily 搜小红书,
// 但 niches 是宽方向(如「AI 提效模板(邮件/周报/PPT)」),Tavily 直接搜会噪声多。
// 这里用 LLM 把宽方向拆成具体可搜的子词(如「AI 写周报模板」「AI PPT 一键生成」)。
//
// 复用方:
//   - src/agents/tools/import.ts:expandQueryFromNiches (agent tool)
//   - src/server/api/routers/agentChat.ts:triggerXhsTrendSync (用户主动按钮)

import { chatJSON } from '@/lib/llm-chat';

const SYSTEM_PROMPT = `你是小红书内容运营的查询拆解师。
任务:把账号的宽 niche(运营方向)拆成具体可搜索的小红书子话题词。

要求:
1. 输出严格 JSON,key=queries,value=string 数组
2. 每条 5-25 字,具体到「场景 + 动作 + 工具/对象」(如「AI 写周报模板」「Excel 函数 AI 助手」)
3. 不要用「热点」「趋势」「火」「最近」「2026」等空泛词
4. 不要用 emoji、括号嵌套、过长的描述
5. 用户给的 seedKeyword 优先派生(如 seed=「AI 简历」→ 派生「AI 改简历」「简历 AI 优化」「HR 怎么看 AI 简历」)
6. 没给 seed 就基于 niches 派生,**每个 niche 至少派 1 个**,均匀覆盖
7. 总数严格在 maxQueries 内

输出格式:{"queries": ["xxx", "yyy", ...]}`;

/**
 * 2026-05-17 v3 · broaden 加强版 prompt(level=1 邻近 / level=2 跨界)
 * 总词数中拨出 N 个给"邻近/跨界"方向 · 主轴保持(确保不偏离账号)
 */
const SYSTEM_PROMPT_BROADEN = `你是小红书内容运营的查询拆解师 · 多样性探索版。
任务:把账号的宽 niche 拆成可搜索的小红书子话题词,**同时探索邻近方向**避免选题套路化。

输出严格 JSON,key=queries,value=string 数组,共 maxQueries 个。

【主轴占位】总词数中,2/3 严格按 niches 派生(同基础版规则)
【邻近占位】总词数中,1/3 是 **邻近方向**——跟现有 niches 在场景/受众/工具相关但**没列在 niches 里**的方向。

邻近方向举例:
- niche=「AI 写周报」→ 邻近「AI PPT 一键生成」「AI 总结开会纪要」「AI 工作汇报」(同场景:职场文档)
- niche=「AI 改简历」→ 邻近「AI 面试问答」「AI 求职信」「AI 自我介绍」(同场景:求职)
- niche=「Excel AI 助手」→ 邻近「ChatGPT 写公式」「AI 数据透视」「AI 处理表格」(同工具)
- niche=「AI 副业」→ 邻近「AI 接私活」「AI 自媒体变现」「AI 教程付费」(同变现路径)

写词原则(主轴和邻近都遵守):
1. 每条 5-25 字,具体到「场景 + 动作 + 工具/对象」
2. 不要空泛词:热点/趋势/火/最近/2026/流行/新潮/话题
3. 不要 emoji、括号嵌套
4. 邻近方向词不要标"📌邻近"前缀(prompt 内部分类,输出统一)

注意:邻近不是无脑跨界,要跟账号现有方向"沾边"。如账号是职场 AI 类,别突然出"AI 绘画工作流"。

输出格式:{"queries": ["主轴1", "主轴2", ..., "邻近1", "邻近2"]}`;

export interface ExpandResult {
  queries: string[];
  source: 'llm' | 'fallback';
  broadenLevel: number;
  message: string;
}

/**
 * 把 niches 派生成具体的可搜索子词。
 * LLM 失败时回退到 niches 原文(过滤 emoji / 括号)。
 *
 * 2026-05-17 v3 加 broadenLevel:
 *   - 0 = 严格 niches(现状)
 *   - 1 = 1/3 给邻近方向(同场景/受众/工具但不在 niches 里)· cron 1/3 概率走
 *   - 2 = 完全跨界(留接口,本 plan 暂不用)
 */
export async function expandQueriesFromNiches(
  niches: string[],
  seedKeyword?: string,
  maxQueries = 6,
  broadenLevel: 0 | 1 | 2 = 0,
): Promise<ExpandResult> {
  if (niches.length === 0 && !seedKeyword) {
    return {
      queries: [],
      source: 'fallback',
      broadenLevel,
      message: '账号没有 niches,也没给 seedKeyword,无法派生',
    };
  }

  const adjacentCount =
    broadenLevel === 0
      ? 0
      : Math.max(1, Math.min(2, Math.floor(maxQueries / 3)));
  const mainCount = maxQueries - adjacentCount;
  const userPrompt = [
    `账号的 niches:`,
    ...niches.map((n, i) => `${i + 1}. ${n}`),
    seedKeyword ? `\n用户给的方向词:${seedKeyword}` : '',
    broadenLevel >= 1
      ? `\n请派生 ${maxQueries} 个子词:其中 ${mainCount} 个是【主轴】(严格 niches 派生),${adjacentCount} 个是【邻近方向】(同场景/受众/工具但 niches 里没列的)。混在 queries 一起输出,JSON 格式。`
      : `\n请派生 ${maxQueries} 个具体的小红书搜索子词,JSON 格式输出。`,
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const parsed = await chatJSON<{ queries?: unknown }>({
      system: broadenLevel >= 1 ? SYSTEM_PROMPT_BROADEN : SYSTEM_PROMPT,
      user: userPrompt,
      maxTokens: 600,
      // 2026-05-17 v3 · broaden 模式下温度调高 0.5→0.7,鼓励多样性
      temperature: broadenLevel >= 1 ? 0.7 : 0.5,
    });

    // 严格校验:必须是字符串数组,过滤掉太长/太短/含黑名单词的
    const raw = Array.isArray(parsed.queries) ? parsed.queries : [];
    const cleaned: string[] = [];
    const seen = new Set<string>();
    for (const item of raw) {
      if (typeof item !== 'string') continue;
      // 去掉首尾标点 + 引号
      const q = item
        .trim()
        .replace(/^[「『《"'""]+|[」』》"'""]+$/g, '')
        .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '') // 去 emoji
        .replace(/^📌邻近\s*/u, '') // 去 broaden prompt 可能漏的标记
        .trim();
      if (q.length < 3 || q.length > 30) continue;
      if (seen.has(q)) continue;
      // 过滤空泛词
      if (/^(热点|趋势|最近|火|2026|流行|新潮|话题)$/.test(q)) continue;
      seen.add(q);
      cleaned.push(q);
      if (cleaned.length >= maxQueries) break;
    }

    if (cleaned.length === 0) {
      // LLM 返了但内容全被过滤 — 走 fallback
      return fallbackFromNiches(niches, seedKeyword, maxQueries, broadenLevel);
    }
    return {
      queries: cleaned,
      source: 'llm',
      broadenLevel,
      message:
        broadenLevel >= 1
          ? `LLM 派生 ${cleaned.length} 个子词(含 ~${adjacentCount} 个邻近方向)`
          : `LLM 派生 ${cleaned.length} 个子词`,
    };
  } catch (e) {
    console.warn(
      '[expandQueriesFromNiches] LLM failed, fallback to niches:',
      e instanceof Error ? e.message : e,
    );
    return fallbackFromNiches(niches, seedKeyword, maxQueries, broadenLevel);
  }
}

/// LLM 失败时:把 niches 当 query(简单 sanitize)
function fallbackFromNiches(
  niches: string[],
  seedKeyword: string | undefined,
  maxQueries: number,
  broadenLevel: 0 | 1 | 2 = 0,
): ExpandResult {
  const sanitize = (s: string): string =>
    s
      // 去括号内容(如「(邮件/周报/PPT)」)
      .replace(/[(（].*?[)）]/g, '')
      // 去 emoji
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
      // 去多余空格 + 标点
      .replace(/[+\/&、]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  const queries: string[] = [];
  const seen = new Set<string>();
  if (seedKeyword) {
    const s = sanitize(seedKeyword);
    if (s.length >= 3 && s.length <= 30) {
      seen.add(s);
      queries.push(s);
    }
  }
  for (const n of niches) {
    const s = sanitize(n);
    if (s.length >= 3 && s.length <= 30 && !seen.has(s)) {
      seen.add(s);
      queries.push(s);
    }
    if (queries.length >= maxQueries) break;
  }

  return {
    queries,
    source: 'fallback',
    broadenLevel,
    message:
      queries.length === 0
        ? 'niches 全部 sanitize 后空了,无法派生'
        : `LLM 不可用,直接用 niches 原文当 query(共 ${queries.length})`,
  };
}
