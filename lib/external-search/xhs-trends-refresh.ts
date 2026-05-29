// 小红书热点刷新 · 可复用 lib 函数(被 mutation + cron 共用)
//
// 2026-05-17 v3 选题升级 · 把 triggerXhsTrendSync mutation 核心逻辑抽到这里。
// 2026-05-24 v11 升级 · 加 refreshGlobalDailyXhsTrends 函数(每日全局 Top 20 · 给所有账号共享)
//
// 复用方:
//   - src/server/api/routers/agentChat.ts:triggerXhsTrendSync (用户主动按钮 · per-account)
//   - src/server/lib/cron.ts:xhsTrendRefreshTask (每日 1 次 · 全局 Top 20)
//
// 流程:
//   expandQueriesFromNiches(niches, seedKeyword, maxQueries, broadenLevel)
//   → 并发调 Tavily site:xiaohongshu.com 搜每个 query
//   → 合并去重(title + url)· 按 score 排序
//   → 写 XhsTrendSnapshot(source='tavily')
//
// 错误处理:不抛异常,失败 return ok:false + 详细 message · cron 不会因单账号挂全停

import type { PrismaClient } from '@prisma/client';
import { expandQueriesFromNiches } from './query-expand';
import { searchXiaohongshu, searchGeneralTrend } from './tavily';

export interface RefreshOptions {
  accountId: string;
  /** 可选 seed,优先派生这个方向 · cron 默认不用 */
  seedKeyword?: string;
  /** 派生子词数 · 默认 6 */
  maxQueries?: number;
  /** broaden 程度:0=严格 niches · 1=加 1-2 邻近 niche · 2=完全跨界 · 默认 0 */
  broadenLevel?: 0 | 1 | 2;
}

export interface RefreshResult {
  ok: boolean;
  snapshotId: string | null;
  queriesUsed: string[];
  titleCount: number;
  perQueryHits: Record<string, number>;
  expandSource: 'llm' | 'fallback';
  broadenLevel: number;
  elapsedMs: number;
  message: string;
}

/**
 * 给一个账号刷新一次小红书热点 → 写 XhsTrendSnapshot · 同步等到完成
 *
 * 关键设计:不抛异常,所有错误 return ok:false · 让调用方(mutation/cron)统一处理
 */
export async function refreshXhsTrendsForAccount(
  prisma: PrismaClient,
  opts: RefreshOptions,
): Promise<RefreshResult> {
  const t0 = Date.now();
  const broadenLevel = opts.broadenLevel ?? 0;
  const maxQueries = opts.maxQueries ?? 6;

  // 1. 拉账号 niches
  const account = await prisma.account.findUnique({
    where: { id: opts.accountId },
    select: { niches: true },
  });
  if (!account) {
    return {
      ok: false,
      snapshotId: null,
      queriesUsed: [],
      titleCount: 0,
      perQueryHits: {},
      expandSource: 'fallback',
      broadenLevel,
      elapsedMs: Date.now() - t0,
      message: `账号 ${opts.accountId} 不存在`,
    };
  }
  if (account.niches.length === 0) {
    return {
      ok: false,
      snapshotId: null,
      queriesUsed: [],
      titleCount: 0,
      perQueryHits: {},
      expandSource: 'fallback',
      broadenLevel,
      elapsedMs: Date.now() - t0,
      message: '账号 niches 为空 · 跳过(去 /settings/accounts 配置)',
    };
  }

  // 2. LLM 派生具体子词(可选 broaden)
  const expandResult = await expandQueriesFromNiches(
    account.niches,
    opts.seedKeyword,
    maxQueries,
    broadenLevel,
  );
  if (expandResult.queries.length === 0) {
    return {
      ok: false,
      snapshotId: null,
      queriesUsed: [],
      titleCount: 0,
      perQueryHits: {},
      expandSource: expandResult.source,
      broadenLevel,
      elapsedMs: Date.now() - t0,
      message: `派生子词失败: ${expandResult.message}`,
    };
  }

  // 3. 并发调 Tavily 搜每个 query
  const settled = await Promise.allSettled(
    expandResult.queries.map((q) => searchXiaohongshu(q, { maxResults: 15 })),
  );

  const perQueryHits: Record<string, number> = {};
  const merged: Array<{
    title: string;
    url: string;
    content?: string;
    score: number;
    fromQuery: string;
  }> = [];
  const seenTitle = new Set<string>();
  const seenUrl = new Set<string>();

  settled.forEach((res, idx) => {
    const q = expandResult.queries[idx];
    if (res.status === 'fulfilled') {
      perQueryHits[q] = res.value.length;
      for (const r of res.value) {
        if (seenTitle.has(r.title) || seenUrl.has(r.url)) continue;
        seenTitle.add(r.title);
        seenUrl.add(r.url);
        merged.push({
          title: r.title,
          url: r.url,
          content: r.content,
          score: r.score,
          fromQuery: q,
        });
      }
    } else {
      perQueryHits[q] = -1;
      // eslint-disable-next-line no-console
      console.warn(
        '[refreshXhsTrendsForAccount] tavily query failed:',
        q,
        res.reason,
      );
    }
  });

  merged.sort((a, b) => b.score - a.score);

  if (merged.length === 0) {
    return {
      ok: false,
      snapshotId: null,
      queriesUsed: expandResult.queries,
      titleCount: 0,
      perQueryHits,
      expandSource: expandResult.source,
      broadenLevel,
      elapsedMs: Date.now() - t0,
      message: 'Tavily 全部 query 都没返回结果',
    };
  }

  // 4. 写 snapshot
  const titles = merged.map((r) => r.title);
  const rawText = merged
    .slice(0, 30)
    .map(
      (r, i) =>
        `${i + 1}. [${r.fromQuery}|${r.score.toFixed(2)}] ${r.title}\n   ${(r.content ?? '').slice(0, 120)}\n   ${r.url}`,
    )
    .join('\n\n');

  const snap = await prisma.xhsTrendSnapshot.create({
    data: {
      accountId: opts.accountId,
      source: 'tavily',
      titles,
      rawText: rawText.slice(0, 4000),
      query: expandResult.queries.join(' | '),
    },
  });

  return {
    ok: true,
    snapshotId: snap.id,
    queriesUsed: expandResult.queries,
    titleCount: titles.length,
    perQueryHits,
    expandSource: expandResult.source,
    broadenLevel,
    elapsedMs: Date.now() - t0,
    message: `✅ 抓到 ${titles.length} 条小红书内容(${expandResult.queries.length} 个 query · broaden=${broadenLevel})`,
  };
}

// ============================================================
// 2026-05-24 v11 · 每日全局 Top 20 热点抓取(给所有账号共享)
// ============================================================

/**
 * 全平台热门通用 query · 不绑账号 niches · 覆盖小红书 8 大主流类目
 *
 * 2026-05-24 v11 经验:
 *   - 单纯查「小红书 爆款」抓到的是平台介绍页 / 排行榜聚合 · 不是真实热门内容
 *   - 改用「类目词 + 痛点动作词」组合 · Tavily 抓到的是真实笔记标题 + SEO 摘要
 *   - 覆盖 8 大类目(职场AI / 美妆 / 美食 / 健身 / 旅行 / 育儿 / 家居 / 穿搭)·
 *     给所有账号都能拿到自己类目的热点
 */
const GLOBAL_HOT_QUERIES = [
  // 知识/AI/职场(主轴)
  'AI 工具 提效',
  '职场 干货 周报',
  '简历 面试 求职',
  // 美妆/护肤
  '美妆 测评 平价',
  '护肤 抗老 精华',
  '彩妆 教程 妆容',
  // 美食
  '减脂餐 食谱',
  '早餐 快手 做法',
  // 健身
  '居家 健身 训练',
  '减肥 体态 拉伸',
  // 穿搭
  '穿搭 OOTD',
  '显瘦 搭配 ins',
  // 旅行
  '旅行 攻略 city walk',
  '周末 短途 玩法',
  // 母婴
  '母婴 育儿 月龄',
  // 家居/收纳
  '家居 改造 出租屋',
  '收纳 神器 小户型',
];

/// 2026-05-29 · 通用补量 query(不限 site · 抓选题方向/榜单总结类文章)
/// Tavily 对小红书站内索引极少(site:xiaohongshu.com 每天只抓个位数),
/// 放开域名补「运营号选题总结/趋势分析」类文章 · 对找选题方向同样有价值
const GENERAL_TREND_QUERIES = [
  '小红书 爆款 选题方向 2026',
  '小红书 本月 热门话题 趋势',
  '小红书 涨粉快 笔记类型',
  '小红书 高赞 内容 选题',
];

export interface GlobalRefreshResult {
  ok: boolean;
  snapshotId: string | null;
  titleCount: number;
  topTitles: string[];
  elapsedMs: number;
  message: string;
}

/**
 * 每日全局 Top 20 热点抓取
 * - 不绑 account · accountId=null · source='daily_global'
 * - 跑 4 个通用 query · 合并去重 · 按 Tavily score 取 Top 20
 * - 写入一条 snapshot · 所有账号共享读
 */
export async function refreshGlobalDailyXhsTrends(
  prisma: PrismaClient,
  opts: { topN?: number } = {},
): Promise<GlobalRefreshResult> {
  const t0 = Date.now();
  const topN = opts.topN ?? 20;

  // 2026-05-29 · site 限制(质量高但少) + 通用补量(不限 site · 抓选题总结类) 双管齐下
  // 解决 Tavily 对 xiaohongshu.com 索引少 → 每天只抓个位数的问题
  const allQueries = [...GLOBAL_HOT_QUERIES, ...GENERAL_TREND_QUERIES];
  const settled = await Promise.allSettled([
    ...GLOBAL_HOT_QUERIES.map((q) =>
      searchXiaohongshu(q, { maxResults: 20, scoreThreshold: 0.2 }),
    ),
    ...GENERAL_TREND_QUERIES.map((q) =>
      searchGeneralTrend(q, { maxResults: 15, scoreThreshold: 0.3 }),
    ),
  ]);

  const merged: Array<{
    title: string;
    url: string;
    content?: string;
    score: number;
    fromQuery: string;
  }> = [];
  const seenTitle = new Set<string>();
  const seenUrl = new Set<string>();

  settled.forEach((res, idx) => {
    const q = allQueries[idx];
    if (res.status === 'fulfilled') {
      for (const r of res.value) {
        if (seenTitle.has(r.title) || seenUrl.has(r.url)) continue;
        seenTitle.add(r.title);
        seenUrl.add(r.url);
        merged.push({ ...r, fromQuery: q });
      }
    } else {
      // eslint-disable-next-line no-console
      console.warn('[refreshGlobalDailyXhsTrends] query 失败:', q, res.reason);
    }
  });

  if (merged.length === 0) {
    return {
      ok: false,
      snapshotId: null,
      titleCount: 0,
      topTitles: [],
      elapsedMs: Date.now() - t0,
      message: 'Tavily 全部 query 都没返回结果(可能 API 限流或网络问题)',
    };
  }

  merged.sort((a, b) => b.score - a.score);
  const top = merged.slice(0, topN);
  const titles = top.map((r) => r.title);
  const rawText = top
    .map(
      (r, i) =>
        `${i + 1}. [${r.fromQuery}|${r.score.toFixed(2)}] ${r.title}\n   ${(r.content ?? '').slice(0, 120)}\n   ${r.url}`,
    )
    .join('\n\n');

  // 2026-05-24 v11 · 同一天去重:删今天已有的 daily_global · 保证一天 1 条
  // (cron 每天跑 1 次 · 但手动按按钮 / cron 重试可能多写 · 这里去重保护)
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const deletedCount = await prisma.xhsTrendSnapshot.deleteMany({
    where: {
      accountId: null,
      source: 'daily_global',
      capturedAt: { gte: todayStart },
    },
  });

  const snap = await prisma.xhsTrendSnapshot.create({
    data: {
      accountId: null, // 全局共享
      source: 'daily_global',
      titles,
      rawText: rawText.slice(0, 6000),
      query: allQueries.join(' | '),
    },
  });

  return {
    ok: true,
    snapshotId: snap.id,
    titleCount: titles.length,
    topTitles: titles.slice(0, 10),
    elapsedMs: Date.now() - t0,
    message:
      `✅ 每日全局 Top ${titles.length} 已入库(从 ${merged.length} 条候选中筛选)` +
      (deletedCount.count > 0 ? ` · 替换今天已有的 ${deletedCount.count} 条` : ''),
  };
}
