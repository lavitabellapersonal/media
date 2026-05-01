// insights 生成器：基于历史 CES 产出下一期改进建议
import { prisma } from '../db';
import { computeCES } from '@/lib/metrics';
import { callResponsesAPI, MODEL } from '@/lib/ai';

const INSIGHTS_PROMPT = `你是账号运营策略顾问。收到一个小红书账号的历史笔记 CES 表现数据，
给出【下一期该做什么、该避免什么、可尝试什么新方向】的精准建议。

## 输入
- 账号人设
- 近 20 篇笔记（按 CES 倒序），每篇含 id / title / skeleton / tags / metrics / ces / rank(TOP/LOW/null)

## CES 权重（小红书 2025 官方）
CES = 点赞×1 + 收藏×1 + 评论×4 + 转发×4 + 关注×8

## 分析要求
1. 识别 TOP 3 的共性（骨架？题材？钩子？）
2. 归因 LOW 3 失败原因
3. 具体、可执行 —— 不要「多写爆款」这种废话，要「继续用 Case-Study 骨架写 Excel 具体场景」这种

## 输出（严格 JSON，不要 markdown）
{
  "summary": "1-2 句话概括近期表现（含具体数字/趋势）",
  "topPerformers": ["post-xx", "post-xx", "post-xx"],
  "suggestions": {
    "do": ["下期继续 XX", "沿用 XX 骨架"],
    "avoid": ["不再写 XX（读者疲劳）"],
    "tryNew": ["试试 XX 这个新场景"]
  }
}

suggestions.do/avoid/tryNew 每个 1-3 条，每条 15-40 字。`;

export interface InsightSuggestions {
  do: string[];
  avoid: string[];
  tryNew: string[];
}

export interface InsightPayload {
  summary: string;
  topPerformers: string[];
  suggestions: InsightSuggestions;
}

/** 生成当日 insight —— 调用 AI 并 upsert 到 DailyInsight 表 */
export async function generateDailyInsight(accountId: string): Promise<InsightPayload> {
  const account = await prisma.account.findUnique({ where: { id: accountId } });
  if (!account) throw new Error('账号不存在');

  const publishedPosts = await prisma.post.findMany({
    where: { accountId, status: 'published' },
    include: { metrics: true },
    orderBy: { publishedAt: 'desc' },
    take: 20,
  });

  if (publishedPosts.length === 0) {
    // 无数据时给空 insight
    return {
      summary: '当前账号尚未发布任何笔记，先发 1 篇基础款再来评估。',
      topPerformers: [],
      suggestions: {
        do: ['按账号定位先发 1-2 篇试水'],
        avoid: ['不要一上来就发长文 / 纯教程'],
        tryNew: ['用 Case-Study 骨架：我用 X 做了 Y 复盘 Z 个坑'],
      },
    };
  }

  // Prisma 的 PostMetrics 字段是 number|null；v0.1 computeCES 期望 number|undefined
  // 做一层转换（null → undefined）
  const toV1Metrics = (m: typeof publishedPosts[number]['metrics']) => {
    if (!m) return undefined;
    return {
      impressions: m.impressions ?? undefined,
      views: m.views ?? undefined,
      coverCtr: m.coverCtr ?? undefined,
      likes: m.likes ?? undefined,
      comments: m.comments ?? undefined,
      saves: m.saves ?? undefined,
      follows: m.follows ?? undefined,
      shares: m.shares ?? undefined,
      avgWatchSeconds: m.avgWatchSeconds ?? undefined,
      recordedAt: m.recordedAt.toISOString(),
      source: (m.source as 'manual' | 'ocr' | undefined) ?? undefined,
    };
  };

  // 按 CES 倒序
  const withCES = publishedPosts.map(p => ({ p, ces: computeCES(toV1Metrics(p.metrics)) }));
  withCES.sort((a, b) => b.ces - a.ces);

  const top3Ids = new Set(withCES.slice(0, 3).map(x => x.p.id));
  const bottom3Ids = new Set(withCES.slice(-3).map(x => x.p.id));

  const memory = withCES.map(({ p, ces }) => {
    const rank = top3Ids.has(p.id) ? 'TOP' : (bottom3Ids.has(p.id) && publishedPosts.length > 3 ? 'LOW' : null);
    return {
      id: p.id,
      title: p.title,
      skeleton: p.skeleton,
      tags: p.tags,
      ces,
      rank,
      metrics: p.metrics ? {
        impressions: p.metrics.impressions,
        likes: p.metrics.likes,
        saves: p.metrics.saves,
        comments: p.metrics.comments,
        follows: p.metrics.follows,
      } : null,
    };
  });

  const userMessage = `# 账号人设
\`\`\`json
${JSON.stringify({
  name: account.name,
  positioning: account.positioning,
  audience: account.audience,
  niches: account.niches,
  avoidList: account.avoidList,
  goals: account.goals,
}, null, 2)}
\`\`\`

# 近期已发布笔记（按 CES 倒序，共 ${memory.length} 篇）
\`\`\`json
${JSON.stringify(memory, null, 2)}
\`\`\`

请按输出要求返回 JSON。`;

  const text = await callResponsesAPI(INSIGHTS_PROMPT, userMessage, { model: MODEL });

  // 解析 JSON（容忍 markdown 代码块）
  let jsonStr = text.trim();
  const m = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (m) jsonStr = m[1].trim();
  if (!jsonStr.startsWith('{')) {
    const b = jsonStr.match(/\{[\s\S]*\}/);
    if (b) jsonStr = b[0];
  }

  const parsed = JSON.parse(jsonStr) as Partial<InsightPayload> & {
    suggestions?: Partial<InsightSuggestions>;
  };

  return {
    summary: String(parsed.summary ?? ''),
    topPerformers: Array.isArray(parsed.topPerformers) ? parsed.topPerformers.map(String) : [],
    suggestions: {
      do: Array.isArray(parsed.suggestions?.do) ? parsed.suggestions!.do.map(String) : [],
      avoid: Array.isArray(parsed.suggestions?.avoid) ? parsed.suggestions!.avoid.map(String) : [],
      tryNew: Array.isArray(parsed.suggestions?.tryNew) ? parsed.suggestions!.tryNew.map(String) : [],
    },
  };
}

// ============================================================
// Phase B · 日差快照 + delta 分析
// ============================================================

export interface DeltaRow {
  postId: string;
  title: string;
  ces_today: number;
  ces_yesterday: number | null;
  delta: number | null;        // ces_today - ces_yesterday
  deltaPct: number | null;     // delta / ces_yesterday × 100（昨日为 0 时返回 null）
  likes_today?: number;
  likes_yesterday?: number | null;
  impressions_today?: number;
  impressions_yesterday?: number | null;
  isNew: boolean;              // 昨天快照里没有
}

export interface DeltaSummary {
  date: string;                    // YYYY-MM-DD 今日
  comparedTo: string | null;       // 对比日（昨日 / 最近一次快照日）；null = 首次
  totalPosts: number;
  risers: DeltaRow[];              // top 3 涨幅
  fallers: DeltaRow[];              // top 3 跌幅
  newPosts: DeltaRow[];            // 今日新增
}

interface SnapshotRow {
  postId: string; title: string;
  impressions?: number; views?: number; coverCtr?: number;
  likes?: number; comments?: number; saves?: number;
  follows?: number; shares?: number; avgWatchSeconds?: number;
  ces: number;
}

export function computeDelta(
  todayRows: SnapshotRow[],
  yesterdayRows: SnapshotRow[] | null,
): { rows: DeltaRow[]; summary: Omit<DeltaSummary, 'date' | 'comparedTo'> } {
  const yMap = new Map<string, SnapshotRow>();
  if (yesterdayRows) for (const r of yesterdayRows) yMap.set(r.postId, r);

  const rows: DeltaRow[] = todayRows.map(t => {
    const y = yMap.get(t.postId);
    const delta = y ? t.ces - y.ces : null;
    const deltaPct = y && y.ces > 0 ? Math.round(((t.ces - y.ces) / y.ces) * 100) : null;
    return {
      postId: t.postId,
      title: t.title,
      ces_today: t.ces,
      ces_yesterday: y?.ces ?? null,
      delta,
      deltaPct,
      likes_today: t.likes,
      likes_yesterday: y?.likes ?? null,
      impressions_today: t.impressions,
      impressions_yesterday: y?.impressions ?? null,
      isNew: !y,
    };
  });

  const withDelta = rows.filter(r => r.delta != null && !r.isNew);
  const risers = [...withDelta].sort((a, b) => (b.delta ?? 0) - (a.delta ?? 0)).slice(0, 3);
  const fallers = [...withDelta].sort((a, b) => (a.delta ?? 0) - (b.delta ?? 0)).slice(0, 3);
  const newPosts = rows.filter(r => r.isNew);

  return {
    rows,
    summary: {
      totalPosts: rows.length,
      risers,
      fallers,
      newPosts,
    },
  };
}

const DELTA_INSIGHTS_PROMPT = `你是账号运营策略顾问。收到一个小红书账号的【昨日 vs 今日】笔记数据快照对比，
结合历史表现给出今天要做什么的精准行动建议。

## CES 权重（小红书 2025 官方）
CES = 点赞×1 + 收藏×1 + 评论×4 + 转发×4 + 关注×8

## 分析要求
1. **涨幅 TOP**：分析共性（骨架？钩子？话题？）→ 今天继续复用什么
2. **跌幅 TOP**：归因 → 今天避免什么
3. **新增笔记**：初期数据是否符合预期，是否要补干预（改标题/加互动/置顶评论）
4. 给 1-3 条「今天就该做」的具体动作，不要抽象

## 输出（严格 JSON）
{
  "summary": "1-2 句话概括昨日 → 今日整体走势（含具体数字）",
  "topPerformers": ["post-xx", ...],
  "suggestions": {
    "do": ["今天继续 XX", "沿用 post-xx 的 XX 骨架"],
    "avoid": ["别再写 XX（昨夜 post-xx 跌 50%）"],
    "tryNew": ["试试 XX 场景"]
  }
}
suggestions 每项 15-40 字，具体可执行。`;

/** Phase B · 基于今日/昨日快照 delta 生成当日 insight */
export async function generateDailyInsightFromDelta(
  accountId: string,
  todayDate: string,
): Promise<{ payload: InsightPayload; delta: DeltaSummary }> {
  const account = await prisma.account.findUnique({ where: { id: accountId } });
  if (!account) throw new Error('账号不存在');

  const snapClient = (prisma as unknown as {
    metricsSnapshot?: {
      findUnique: (args: unknown) => Promise<{ rows: unknown } | null>;
      findFirst: (args: unknown) => Promise<{ date: string; rows: unknown } | null>;
    };
  }).metricsSnapshot;
  if (!snapClient) {
    // Prisma client 未生成 / dev server 未重启：退化到老 insight
    const payload = await generateDailyInsight(accountId);
    return {
      payload,
      delta: { date: todayDate, comparedTo: null, totalPosts: 0, risers: [], fallers: [], newPosts: [] },
    };
  }

  const todaySnap = await snapClient.findUnique({
    where: { accountId_date: { accountId, date: todayDate } },
  });
  if (!todaySnap) {
    // 今日无快照（例如导入时 snapshot 写入失败）：退化
    const payload = await generateDailyInsight(accountId);
    return {
      payload,
      delta: { date: todayDate, comparedTo: null, totalPosts: 0, risers: [], fallers: [], newPosts: [] },
    };
  }
  const todayRows = (todaySnap.rows as unknown as SnapshotRow[]) ?? [];

  // 找最近一次 < today 的快照
  const prevSnap = await snapClient.findFirst({
    where: { accountId, date: { lt: todayDate } },
    orderBy: { date: 'desc' },
  });
  const yesterdayRows = prevSnap ? ((prevSnap.rows as unknown as SnapshotRow[]) ?? []) : null;

  const { summary: deltaInner } = computeDelta(todayRows, yesterdayRows);
  const delta: DeltaSummary = {
    date: todayDate,
    comparedTo: prevSnap?.date ?? null,
    ...deltaInner,
  };

  // 没有对比基准 → 退化到 generateDailyInsight 的老逻辑
  if (!prevSnap) {
    const payload = await generateDailyInsight(accountId);
    return { payload, delta };
  }

  const userMessage = `# 账号人设
\`\`\`json
${JSON.stringify({
  name: account.name,
  positioning: account.positioning,
  audience: account.audience,
  niches: account.niches,
  goals: account.goals,
}, null, 2)}
\`\`\`

# 今日 ${todayDate} vs 对比日 ${prevSnap.date}（共 ${delta.totalPosts} 篇）

## 涨幅 TOP 3
${delta.risers.map(r => `- ${r.postId} 《${r.title}》 CES ${r.ces_yesterday} → ${r.ces_today}（+${r.delta}${r.deltaPct != null ? `，+${r.deltaPct}%` : ''}）`).join('\n') || '（无）'}

## 跌幅 TOP 3
${delta.fallers.map(r => `- ${r.postId} 《${r.title}》 CES ${r.ces_yesterday} → ${r.ces_today}（${r.delta}${r.deltaPct != null ? `，${r.deltaPct}%` : ''}）`).join('\n') || '（无）'}

## 今日新增笔记
${delta.newPosts.map(r => `- ${r.postId} 《${r.title}》 首日 CES ${r.ces_today}`).join('\n') || '（无）'}

请按输出要求返回 JSON。`;

  const text = await callResponsesAPI(DELTA_INSIGHTS_PROMPT, userMessage, { model: MODEL });

  let jsonStr = text.trim();
  const mm = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (mm) jsonStr = mm[1].trim();
  if (!jsonStr.startsWith('{')) {
    const b = jsonStr.match(/\{[\s\S]*\}/);
    if (b) jsonStr = b[0];
  }
  const parsed = JSON.parse(jsonStr) as Partial<InsightPayload> & { suggestions?: Partial<InsightSuggestions> };
  const payload: InsightPayload = {
    summary: String(parsed.summary ?? ''),
    topPerformers: Array.isArray(parsed.topPerformers) ? parsed.topPerformers.map(String) : [],
    suggestions: {
      do: Array.isArray(parsed.suggestions?.do) ? parsed.suggestions!.do.map(String) : [],
      avoid: Array.isArray(parsed.suggestions?.avoid) ? parsed.suggestions!.avoid.map(String) : [],
      tryNew: Array.isArray(parsed.suggestions?.tryNew) ? parsed.suggestions!.tryNew.map(String) : [],
    },
  };
  return { payload, delta };
}
