// Agent tools: 数据导入类（1 个）
//
// 责任：当用户在 chat 直接粘贴小红书后台 CSV 文本时,
// 让 agent 调 parseMetricsCsv 解析 + 入库,不用让用户跳到 /import 页。
//
// 设计要点：
//   - 只处理"文本 CSV / TSV"(chat 粘贴只能拿到纯文本)
//     不处理 XLSX 二进制(那个走 /import 页的 ExcelMetricsImport 组件)
//   - 列名匹配规则跟 ExcelMetricsImport.tsx 保持一致(中英文兼容)
//   - 入库路径复用 posts.bulkImportMetrics 同款 logic:
//     1) 解析行 + 列匹配
//     2) 标题 2-gram 相似度匹配到现有 post
//     3) 命中 → 直接 upsert metrics;未命中 → autoCreate=true 时新建 post
//     4) 同时写 MetricsSnapshot 一份日级快照(给 /insights 用)
//
// 输出给 agent 一段总结性 message,agent 再说给用户听。

import { tool } from 'ai';
import { z } from 'zod';
import type { AgentCtx } from '../types';
import { computeCES } from '@/lib/metrics';
import { searchXiaohongshu, TavilyAPIError } from '@/lib/external-search/tavily';
import { expandQueriesFromNiches } from '@/lib/external-search/query-expand';

// ============== 列名匹配 (跟 ExcelMetricsImport.tsx 保持一致) ==============
const COLUMN_KEYWORDS: Record<string, RegExp[]> = {
  title:           [/笔记标题/, /^标题$/, /title/i],
  publishedAt:     [/发布时间/, /publish(ed)?[\s_]*(time|at|date)/i],
  impressions:     [/曝光(量|数)?/, /impressions?/i],
  views:           [/观看(数|量|次数)?/, /views?/i, /播放量?/],
  coverCtr:        [/封面点击率/, /cover[\s_]*ctr/i, /点击率/],
  likes:           [/点赞(量|数)?/, /likes?/i],
  comments:        [/评论(量|数)?/, /comments?/i],
  saves:           [/收藏(量|数)?/, /saves?|collect/i],
  follows:         [/涨粉|新增关注|粉丝增长/, /follows?/i],
  shares:          [/分享(量|数|次数)?/, /shares?/i, /转发/],
  avgWatchSeconds: [/人均观看时长|平均观看时长/, /avg[\s_]*watch/i, /average[\s_]*watch/i],
};

type FieldKey = keyof typeof COLUMN_KEYWORDS;

interface ParsedRow {
  title?: string;
  publishedAt?: string;
  impressions?: number;
  views?: number;
  coverCtr?: number;
  likes?: number;
  comments?: number;
  saves?: number;
  follows?: number;
  shares?: number;
  avgWatchSeconds?: number;
}

function parseCell(v: string, field?: FieldKey): number | undefined {
  if (!v || v === '-') return undefined;
  const s = v.trim().replace(/,/g, '').replace(/%/g, '');
  if (!s) return undefined;
  const mW = s.match(/^([\d.]+)\s*[wW万]$/);
  if (mW) return Math.round(parseFloat(mW[1]) * 10000);
  const mK = s.match(/^([\d.]+)\s*[kK]$/);
  if (mK) return Math.round(parseFloat(mK[1]) * 1000);
  const mS = s.match(/^([\d.]+)\s*s$/i);
  if (mS) return parseFloat(mS[1]);
  const n = Number(s);
  if (Number.isNaN(n)) return undefined;
  if (field === 'coverCtr' && n > 0 && n < 1) return Math.round(n * 1000) / 10;
  return n;
}

function parseDate(v: string): string | undefined {
  if (!v) return undefined;
  const s = v.trim();
  const m = s.match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})(?:\D+(\d{1,2})\D+(\d{1,2})(?:\D+(\d{1,2}))?)?/);
  if (m) {
    const [, y, mo, d, h = '0', mi = '0', se = '0'] = m;
    const dt = new Date(
      Number(y), Number(mo) - 1, Number(d),
      Number(h), Number(mi), Number(se),
    );
    if (!Number.isNaN(dt.getTime())) return dt.toISOString();
  }
  return s;
}

function autoMap(headers: string[]): Record<FieldKey, number> {
  const out = {} as Record<FieldKey, number>;
  for (const field of Object.keys(COLUMN_KEYWORDS) as FieldKey[]) {
    const patterns = COLUMN_KEYWORDS[field];
    const idx = headers.findIndex((h) => patterns.some((re) => re.test(h)));
    out[field] = idx;
  }
  return out;
}

function detectHeaderRow(lines: string[][]): number {
  const allPatterns = Object.values(COLUMN_KEYWORDS).flat();
  let bestIdx = 0;
  let bestScore = -1;
  for (let i = 0; i < Math.min(5, lines.length); i++) {
    const cells = lines[i] ?? [];
    const uniq = new Set(cells);
    if (uniq.size <= 1) continue;
    const score = cells.reduce(
      (s, c) => s + (allPatterns.some((re) => re.test(c)) ? 1 : 0),
      0,
    );
    if (score > bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }
  return bestIdx;
}

// 切割单行:支持逗号 + 制表符,自动选;支持双引号包字段
function splitLine(line: string, delim: ',' | '\t'): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuote = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      if (inQuote && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuote = !inQuote;
      }
    } else if (c === delim && !inQuote) {
      out.push(cur);
      cur = '';
    } else {
      cur += c;
    }
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

function detectDelim(sample: string): ',' | '\t' {
  const tabs = (sample.match(/\t/g) ?? []).length;
  const commas = (sample.match(/,/g) ?? []).length;
  return tabs > commas ? '\t' : ',';
}

// 2-gram 相似度(跟 bulkImportMetrics router 一致)
function bigrams(s: string): Set<string> {
  const out = new Set<string>();
  for (let i = 0; i < s.length - 1; i++) out.add(s.slice(i, i + 2));
  return out;
}
function titleSim(a: string, b: string): number {
  if (!a || !b) return 0;
  if (a === b) return 1;
  if (a.includes(b) || b.includes(a)) return 0.9;
  const A = bigrams(a);
  const B = bigrams(b);
  if (A.size === 0 || B.size === 0) return 0;
  let hit = 0;
  for (const g of A) if (B.has(g)) hit++;
  return hit / Math.max(A.size, B.size);
}

function parseCsvText(csvText: string): ParsedRow[] {
  const text = csvText.replace(/\r\n?/g, '\n').trim();
  if (!text) return [];
  const allLines = text.split('\n').filter((l) => l.trim().length > 0);
  if (allLines.length === 0) return [];
  const delim = detectDelim(allLines.slice(0, 3).join('\n'));
  const aoa = allLines.map((l) => splitLine(l, delim));
  const headerIdx = detectHeaderRow(aoa);
  const headers = aoa[headerIdx] ?? [];
  const map = autoMap(headers);
  const rows: ParsedRow[] = [];
  for (let i = headerIdx + 1; i < aoa.length; i++) {
    const row = aoa[i];
    if (!row || row.length === 0) continue;
    const out: ParsedRow = {};
    if (map.title >= 0) out.title = row[map.title]?.trim();
    if (map.publishedAt >= 0) out.publishedAt = parseDate(row[map.publishedAt] ?? '');
    for (const field of [
      'impressions', 'views', 'coverCtr', 'likes', 'comments',
      'saves', 'follows', 'shares', 'avgWatchSeconds',
    ] as FieldKey[]) {
      const idx = map[field];
      if (idx >= 0) {
        const v = parseCell(row[idx] ?? '', field);
        if (v !== undefined) (out as Record<string, unknown>)[field] = v;
      }
    }
    if (out.title) rows.push(out);
  }
  return rows;
}

// ============== Tool ==============

export function buildImportTools(ctx: AgentCtx) {
  return {
    parseMetricsCsv: tool({
      description:
        '解析用户粘贴到 chat 的小红书后台 CSV / TSV 文本,自动按列名匹配 9 项指标,按标题 2-gram 相似度配到现有 post,然后入库(写 PostMetrics + MetricsSnapshot)。' +
        '调用时机:用户原话出现"CSV / 数据 / 后台导出 / 我的发布表",并粘贴了一段类似表格的文本(包含「笔记标题」「曝光」「点赞」等关键词)。' +
        '如果用户只说"我有数据"没真的粘贴 → 不要调,先让用户粘贴。',
      inputSchema: z.object({
        csvText: z
          .string()
          .min(20)
          .describe('用户粘贴的 CSV/TSV 原文(含表头行)。至少要 20 字符,否则直接拒绝'),
        autoCreateUnmatched: z
          .boolean()
          .default(true)
          .describe('标题匹配不到现有 post 时,是否自动新建一个 status=published 的 post 占位。默认 true'),
      }),
      execute: async ({ csvText, autoCreateUnmatched }) => {
        const parsed = parseCsvText(csvText);
        if (parsed.length === 0) {
          return {
            ok: false,
            rowsParsed: 0,
            rowsImported: 0,
            unmatchedTitles: [],
            message: '解析失败:没识别到有效行。请确认粘贴内容包含表头(如「笔记标题/曝光/点赞」)和数据行,且用逗号或制表符分隔。',
          };
        }

        // 拉当前账号 posts 做匹配
        const posts = await ctx.prisma.post.findMany({
          where: { accountId: ctx.accountId },
          select: { id: true, title: true },
        });

        let matched = 0;
        let created = 0;
        const unmatchedTitles: string[] = [];
        const snapshotRows: Array<{
          postId: string;
          title: string;
          impressions?: number;
          views?: number;
          coverCtr?: number;
          likes?: number;
          comments?: number;
          saves?: number;
          follows?: number;
          shares?: number;
          avgWatchSeconds?: number;
          ces: number;
        }> = [];

        for (const row of parsed) {
          if (!row.title) continue;
          // 找最佳匹配
          let bestId: string | undefined;
          let bestScore = 0;
          for (const p of posts) {
            const score = titleSim(row.title, p.title);
            if (score > bestScore) {
              bestScore = score;
              bestId = p.id;
            }
          }

          let targetPostId: string | undefined;
          if (bestScore >= 0.5 && bestId) {
            targetPostId = bestId;
            matched++;
          } else if (autoCreateUnmatched) {
            // 新建 post(status=published 占位)
            const nextIdResult = await ctx.prisma.post.findFirst({
              orderBy: { createdAt: 'desc' },
              select: { id: true },
            });
            // 复用现有 id 序号风格:post-N
            const nextNum =
              nextIdResult?.id?.match(/post-(\d+)/)?.[1]
                ? parseInt(nextIdResult.id.match(/post-(\d+)/)?.[1] ?? '0', 10) + 1
                : 1;
            const newId = `post-${nextNum}`;
            const newPost = await ctx.prisma.post.create({
              data: {
                id: newId,
                accountId: ctx.accountId,
                title: row.title,
                theme: '',
                body: '',
                tags: [],
                cards: [],
                status: 'published',
                publishedAt: row.publishedAt ? new Date(row.publishedAt) : new Date(),
              },
            });
            targetPostId = newPost.id;
            created++;
            posts.push({ id: newPost.id, title: newPost.title });
          } else {
            unmatchedTitles.push(row.title);
            continue;
          }

          if (!targetPostId) continue;

          // upsert PostMetrics
          await ctx.prisma.postMetrics.upsert({
            where: { postId: targetPostId },
            create: {
              postId: targetPostId,
              impressions: row.impressions ?? 0,
              views: row.views ?? 0,
              coverCtr: row.coverCtr ?? 0,
              likes: row.likes ?? 0,
              comments: row.comments ?? 0,
              saves: row.saves ?? 0,
              follows: row.follows ?? 0,
              shares: row.shares ?? 0,
              avgWatchSeconds: row.avgWatchSeconds ?? 0,
              source: 'manual',
            },
            update: {
              impressions: row.impressions ?? undefined,
              views: row.views ?? undefined,
              coverCtr: row.coverCtr ?? undefined,
              likes: row.likes ?? undefined,
              comments: row.comments ?? undefined,
              saves: row.saves ?? undefined,
              follows: row.follows ?? undefined,
              shares: row.shares ?? undefined,
              avgWatchSeconds: row.avgWatchSeconds ?? undefined,
              source: 'manual',
            },
          });

          snapshotRows.push({
            postId: targetPostId,
            title: row.title,
            impressions: row.impressions,
            views: row.views,
            coverCtr: row.coverCtr,
            likes: row.likes,
            comments: row.comments,
            saves: row.saves,
            follows: row.follows,
            shares: row.shares,
            avgWatchSeconds: row.avgWatchSeconds,
            ces: computeCES({
              likes: row.likes ?? 0,
              comments: row.comments ?? 0,
              saves: row.saves ?? 0,
              follows: row.follows ?? 0,
              shares: row.shares ?? 0,
            } as unknown as Parameters<typeof computeCES>[0]),
          });
        }

        // 写 MetricsSnapshot(日级快照,给 /insights 用) — 非致命,失败也不抛
        try {
          // schema 的 date 字段是 String(YYYY-MM-DD),不是 DateTime
          const d = new Date();
          const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
          await ctx.prisma.metricsSnapshot.upsert({
            where: {
              accountId_date: {
                accountId: ctx.accountId,
                date: today,
              },
            },
            create: {
              accountId: ctx.accountId,
              date: today,
              rows: snapshotRows as unknown as object,
            },
            update: {
              rows: snapshotRows as unknown as object,
            },
          });
        } catch (e) {
          console.warn('[parseMetricsCsv] snapshot write failed (non-fatal):', e);
        }

        const totalImported = matched + created;
        const message =
          `✅ 解析 ${parsed.length} 行,入库 ${totalImported} 条(匹配 ${matched} · 新建 ${created}` +
          (unmatchedTitles.length > 0 ? ` · 未匹配 ${unmatchedTitles.length}` : '') +
          ')。' +
          (created > 0 ? '新建的笔记已挂 status=published,可以在 chat 里继续编辑。' : '') +
          (unmatchedTitles.length > 0
            ? ' 未匹配标题:' + unmatchedTitles.slice(0, 5).join(' / ') + (unmatchedTitles.length > 5 ? ' ...' : '')
            : '');

        return {
          ok: true,
          rowsParsed: parsed.length,
          rowsImported: totalImported,
          matched,
          created,
          unmatchedTitles,
          message,
        };
      },
    }),

    // ============== 小红书热点信号 · 2026-05-14 ==============
    //
    // 背景:小红书没有官方 API,自建爬虫风控严,系统不直接抓取。
    // 由用户在 chat 里粘贴标题,这两个 tool 一进一出。
    //
    // parseXhsBatchTitles:用户粘贴一坨小红书标题(任意格式) → 解析 + 入库
    // listXhsTrendSnapshots:agent 选题时读最近 30 天的信号

    parseXhsBatchTitles: tool({
      description:
        '解析用户粘贴到 chat 的「小红书热门标题列表」并入库为热点信号(XhsTrendSnapshot),' +
        '后续 agent 调 listXhsTrendSnapshots 能读到。' +
        '调用时机:用户粘贴了多行文本,看起来像小红书标题列表(每行一个标题,可能带序号/emoji);' +
        '或用户原话出现"我把小红书热点贴给你 / 这是我从小红书看到的"。' +
        '不要在用户只说"我有热点"但没粘内容时调。',
      inputSchema: z.object({
        rawText: z
          .string()
          .min(10)
          .describe('用户粘贴的原始文本(包含多行标题,任意格式都行)'),
        query: z
          .string()
          .optional()
          .describe('用户的搜索词(如「AI 简历」「AI 副业」),如果用户提了就传,没提可以省'),
      }),
      execute: async ({ rawText, query }) => {
        // 解析:按行 split,去掉序号/emoji/markdown 列表符号,过滤太短/太长
        const lines = rawText
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean);
        const titles: string[] = [];
        for (const raw of lines) {
          // 剥离开头的:序号 / emoji / list 标记 / 引号
          const cleaned = raw
            .replace(/^[\s\d.、,)\]》>*\-+•·#]+/u, '')
            .replace(/^[「『《"'']+/u, '')
            .replace(/[」』》"'']+$/u, '')
            .trim();
          // 标题应该 5-80 字,过滤太短(可能是 "1." 这种残渣)和太长(可能是粘进了正文)
          if (cleaned.length >= 5 && cleaned.length <= 80) {
            titles.push(cleaned);
          }
        }
        if (titles.length === 0) {
          return {
            ok: false,
            count: 0,
            message: '没识别到有效标题。请确认每行一个标题,5-80 字之间。',
          };
        }
        // 去重(同一批内)
        const uniq = Array.from(new Set(titles));
        const snap = await ctx.prisma.xhsTrendSnapshot.create({
          data: {
            accountId: ctx.accountId,
            source: 'user_paste',
            titles: uniq,
            rawText: rawText.slice(0, 4000),
            query: query?.slice(0, 80),
          },
        });
        return {
          ok: true,
          count: uniq.length,
          snapshotId: snap.id,
          message: `✅ 已入库 ${uniq.length} 条小红书热点${query ? `(搜「${query}」)` : ''}。后续选题会用上。`,
        };
      },
    }),

    listXhsTrendSnapshots: tool({
      description:
        '读取小红书热点信号(XhsTrendSnapshot) · 2026-05-24 v11 改:**全局每日 Top 20** + 本账号粘贴的私有素材合并。\n' +
        '数据来源:\n' +
        '  - **全局 daily_global**:cron 每天 9:00 抓 · 全平台 Top 20 热门 · **所有账号共享**(不绑 niches)\n' +
        '  - 本账号 user_paste:用户在对话框粘贴的素材 · 仅本账号可见\n' +
        '调用时机:\n' +
        '  (1) **选题阶段开头必调**(默认必调 · 缓存秒返)\n' +
        '  (2) 用户提到"小红书热点 / 小红书在写啥 / 同行在写啥 / 找选题灵感"\n' +
        '  (3) 用户刚粘完标题想确认入库情况。',
      inputSchema: z.object({
        days: z
          .number()
          .int()
          .min(1)
          .max(90)
          .default(7)
          .describe('滚动窗口天数,默认 7 天(全局 daily 每天刷新 · 7 天窗口足够)'),
        limit: z
          .number()
          .int()
          .min(1)
          .max(20)
          .default(5)
          .describe('返回最近的 N 个 snapshot 批次'),
        includeGlobal: z
          .boolean()
          .default(true)
          .describe('是否合并全局每日 Top 20(默认 true · 几乎永远要 true)'),
      }),
      execute: async ({ days, limit, includeGlobal }) => {
        const since = new Date(Date.now() - days * 24 * 3600 * 1000);
        // 2026-05-24 v11 · 读「本账号私有」+「全局共享」两路合并
        const orClauses: Array<Record<string, unknown>> = [{ accountId: ctx.accountId }];
        if (includeGlobal) {
          orClauses.push({ accountId: null, source: 'daily_global' });
        }
        const snaps = await ctx.prisma.xhsTrendSnapshot.findMany({
          where: {
            capturedAt: { gte: since },
            OR: orClauses,
          },
          orderBy: { capturedAt: 'desc' },
          take: limit,
          select: {
            id: true,
            accountId: true,
            source: true,
            titles: true,
            query: true,
            capturedAt: true,
          },
        });
        // 平铺去重所有标题(给 agent 一个 allTitles 视图)
        const allTitles = Array.from(
          new Set(snaps.flatMap((s) => s.titles)),
        );
        const globalSnap = snaps.find((s) => s.source === 'daily_global');
        const accountSnaps = snaps.filter((s) => s.source !== 'daily_global');
        return {
          ok: true,
          snapshotCount: snaps.length,
          totalTitles: allTitles.length,
          windowDays: days,
          hasGlobalDaily: !!globalSnap,
          globalDailyCapturedAt: globalSnap?.capturedAt.toISOString() ?? null,
          globalDailyTitleCount: globalSnap?.titles.length ?? 0,
          accountPrivateSnapshotCount: accountSnaps.length,
          snapshots: snaps.map((s) => ({
            id: s.id,
            scope: s.accountId === null ? 'global' : 'account',
            source: s.source,
            query: s.query,
            capturedAt: s.capturedAt.toISOString(),
            titleCount: s.titles.length,
            titles: s.titles,
          })),
          allTitles,
          message:
            snaps.length === 0
              ? `最近 ${days} 天没有小红书热点信号(cron 还没跑过或抓取失败)。建议引导用户:粘贴小红书前 10-20 条热门标题到对话框。`
              : globalSnap
                ? `最近 ${days} 天 ${snaps.length} 批 · 含全局 Top ${globalSnap.titles.length}(${globalSnap.capturedAt.toISOString().slice(0, 10)}抓取)+ 本账号粘贴 ${accountSnaps.length} 批 · 共 ${allTitles.length} 个不重复标题`
                : `最近 ${days} 天 ${snaps.length} 批本账号粘贴的素材 · 全局 cron 还没跑过 · 共 ${allTitles.length} 个标题`,
        };
      },
    }),

    // ============== 小红书自动检索 · Tavily(2026-05-14)==============
    //
    // 用 Tavily 搜索 API + site:xiaohongshu.com 抓搜索结果(title + snippet),
    // 直接写入 XhsTrendSnapshot(source='tavily')。无需用户粘贴。
    //
    // 注意:Tavily 走 Google/Bing 索引,拿到的是 SEO 抓取的小红书页面,
    // 不是 app 内实时数据;但对找选题方向已经够用。

    // ============== 查询智能化 · 2026-05-14 v2 ==============
    //
    // 用 LLM 把账号的宽 niches 拆成具体可搜的小红书子词,避免 agent 拍宽词烂搜。
    // 跟 searchXhsViaTavily 配套:用户没给关键词时,先调这个派生,然后让用户挑/全要。

    expandQueryFromNiches: tool({
      description:
        '把当前账号的 niches(运营方向)派生成具体可搜的小红书子词。' +
        '调用时机:' +
        '(1) 用户问"看小红书热点"但没给具体关键词;' +
        '(2) 想给 searchXhsViaTavily 准备多关键词并发搜索的输入。' +
        '注意:不能直接用派生结果调 Tavily,必须先 askUserToConfirm 让用户挑/改/全要。' +
        '失败时回退用 niches 原文当 query 数组。',
      inputSchema: z.object({
        seedKeyword: z
          .string()
          .max(40)
          .optional()
          .describe('用户提的方向词(如「AI 简历」),会优先围绕这个派生。没传就纯靠 niches'),
        maxQueries: z
          .number()
          .int()
          .min(3)
          .max(8)
          .default(6)
          .describe('派生几条,默认 6'),
      }),
      execute: async ({ seedKeyword, maxQueries }) => {
        // 读账号 niches
        const account = await ctx.prisma.account.findUnique({
          where: { id: ctx.accountId },
          select: { niches: true, name: true },
        });
        if (!account) {
          return {
            ok: false,
            queries: [],
            message: 'account 不存在,无法派生',
          };
        }
        const result = await expandQueriesFromNiches(
          account.niches,
          seedKeyword,
          maxQueries,
        );
        return {
          ok: result.queries.length > 0,
          queries: result.queries,
          seedKeyword: seedKeyword ?? null,
          nichesUsed: account.niches,
          source: result.source,
          message:
            result.message +
            (result.queries.length > 0
              ? ` 接下来必须 askUserToConfirm 让用户挑(options=这些 queries),用户确认后再调 searchXhsViaTavily({queries: [...]})。不要自己拍板。`
              : ''),
        };
      },
    }),

    searchXhsViaTavily: tool({
      description:
        '自动检索小红书相关内容(用 Tavily API + site:xiaohongshu.com)。' +
        '调用时机:用户给了**具体的方向词**(如"AI 简历"、"AI 副业"),或刚跟用户确认过派生子词列表。' +
        '禁止:用户只说"看热点 / 大家在写啥" 没给具体词时**禁止直接调**,必须先 expandQueryFromNiches 派生再让用户确认。' +
        '接受单 query 或 queries 数组(并发搜索)。advanced 模式慢 5-10 秒/query,多 query 并发跑。' +
        '抓回标题自动入库 XhsTrendSnapshot(source=tavily),后续 listXhsTrendSnapshots 能读到。',
      inputSchema: z
        .object({
          query: z
            .string()
            .min(2)
            .max(60)
            .optional()
            .describe('单关键词(向后兼容)。和 queries 二选一'),
          queries: z
            .array(z.string().min(2).max(60))
            .min(1)
            .max(8)
            .optional()
            .describe('多关键词(并发搜索,推荐用法)。如 ["AI 写周报模板", "AI PPT 一键生成"]'),
          maxResults: z
            .number()
            .int()
            .min(5)
            .max(20)
            .default(15)
            .describe('每个 query 返回多少条,默认 15'),
        })
        .refine((d) => d.query || (d.queries && d.queries.length > 0), {
          message: 'query 或 queries 至少传一个',
        }),
      execute: async ({ query, queries, maxResults }) => {
        const queriesList =
          queries && queries.length > 0 ? queries : query ? [query] : [];
        if (queriesList.length === 0) {
          return {
            ok: false,
            errorKind: 'EMPTY_QUERY',
            message: 'query 或 queries 至少要传一个',
          };
        }

        try {
          // 并发跑所有 query(advanced 模式自动启用)
          console.time(`[searchXhsViaTavily] ${queriesList.length} queries`);
          const settled = await Promise.allSettled(
            queriesList.map((q) => searchXiaohongshu(q, { maxResults })),
          );
          console.timeEnd(`[searchXhsViaTavily] ${queriesList.length} queries`);

          // 合并 + 按 (title + url) 双键去重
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
            const q = queriesList[idx];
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
              perQueryHits[q] = -1; // -1 标失败,跟 0 区分
              console.warn(
                `[searchXhsViaTavily] query "${q}" failed:`,
                res.reason instanceof Error ? res.reason.message : res.reason,
              );
            }
          });

          // 按 score 排序(高 → 低)
          merged.sort((a, b) => b.score - a.score);

          if (merged.length === 0) {
            return {
              ok: false,
              errorKind: 'NO_RESULTS',
              queries: queriesList,
              perQueryHits,
              message:
                `Tavily 没有搜到结果(尝试了 ${queriesList.length} 个 query)。` +
                '可能原因:(1) 关键词太冷门;(2) 小红书反爬让 SEO 索引不全;(3) 全部命中过滤规则(score < 0.4 / 黑名单)。' +
                '降级建议:让用户去小红书搜后把前 10-20 条标题复制到对话框,我调 parseXhsBatchTitles 入库。' +
                '**禁止** fallback 到 deerflow 假装是小红书。',
            };
          }

          // 入库单条 snapshot
          const titles = merged.map((r) => r.title);
          const rawText = merged
            .slice(0, 30) // 最多存 30 条 raw
            .map(
              (r, i) =>
                `${i + 1}. [${r.fromQuery}|${r.score.toFixed(2)}] ${r.title}\n   ${(r.content ?? '').slice(0, 120)}\n   ${r.url}`,
            )
            .join('\n\n');

          const snap = await ctx.prisma.xhsTrendSnapshot.create({
            data: {
              accountId: ctx.accountId,
              source: 'tavily',
              titles,
              rawText: rawText.slice(0, 4000),
              query: queriesList.join(' | '),
            },
          });

          return {
            ok: true,
            count: titles.length,
            snapshotId: snap.id,
            queries: queriesList,
            perQueryHits,
            // 简化结果给 agent(避免 token 爆)
            results: merged.slice(0, 20).map((r) => ({
              title: r.title,
              snippet: (r.content ?? '').slice(0, 120),
              score: r.score,
              fromQuery: r.fromQuery,
            })),
            message:
              `✅ Tavily 抓到 ${titles.length} 条小红书内容(${queriesList.length} 个 query 合并)。` +
              `各 query 命中: ${Object.entries(perQueryHits).map(([k, v]) => `${k}=${v}`).join(', ')}。` +
              '已入库 XhsTrendSnapshot(source=tavily)。',
          };
        } catch (e) {
          if (e instanceof TavilyAPIError) {
            return {
              ok: false,
              errorKind: 'TAVILY_API_ERROR',
              errorMessage: e.message,
              status: e.status,
              queries: queriesList,
              message:
                `Tavily 调用失败: ${e.message}。降级方案:让用户去小红书搜「${queriesList.join('/')}」,把前 10-20 条标题复制过来发,调 parseXhsBatchTitles 入库。` +
                '**禁止** fallback 到 deerflow 假装是小红书。',
            };
          }
          const msg = e instanceof Error ? e.message : String(e);
          return {
            ok: false,
            errorKind: 'UNKNOWN',
            errorMessage: msg,
            queries: queriesList,
            message: `Tavily 出意外错误: ${msg}。建议让用户手动粘标题。`,
          };
        }
      },
    }),
  };
}
