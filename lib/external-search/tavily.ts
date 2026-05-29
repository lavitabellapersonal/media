// Tavily Search API 客户端
//
// 用途:用 site:xiaohongshu.com 抓小红书搜索结果 title + snippet,
// 喂给 agent 当小红书热点信号(因为没有官方 API + 爬虫风控严)。
//
// API doc: https://docs.tavily.com/docs/rest-api/api-reference
// Endpoint: POST https://api.tavily.com/search
// Body: { api_key, query, search_depth, max_results, include_domains, ... }
// Response: { query, answer?, results: [{title, url, content, score, ...}], ... }
//
// 注意:Tavily 是通用 web 搜索(走 Google/Bing 索引),不是小红书直接抓取。
// 拿到的是 SEO 索引的 title + snippet,可能跟实时小红书 app 内容有偏差,
// 但对"找选题方向"已经够用。

export interface TavilySearchResult {
  title: string;
  url: string;
  content: string;
  score: number;
  raw_content?: string;
  published_date?: string;
}

export interface TavilySearchResponse {
  query: string;
  answer?: string;
  results: TavilySearchResult[];
  response_time?: number;
}

export class TavilyAPIError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
    public readonly body?: string,
  ) {
    super(message);
    this.name = 'TavilyAPIError';
  }
}

interface SearchOpts {
  /** 搜索 query(不含 site: 限定,由参数决定) */
  query: string;
  /** 限制只看这些域名(优先级最高) */
  includeDomains?: string[];
  /** 'basic'(快 1-3s) | 'advanced'(深度 5-10s · 给更多 raw_content) */
  searchDepth?: 'basic' | 'advanced';
  /** 返回 N 条结果,1-20 */
  maxResults?: number;
  /** 是否返回 raw_content(每条 page 的爬虫正文) */
  includeRawContent?: boolean;
  /** 超时(ms) */
  timeoutMs?: number;
}

/**
 * 调 Tavily search。读取 TAVILY_API_KEY 环境变量。
 *
 * 失败语义:
 * - 没 key → throw TavilyAPIError('TAVILY_API_KEY 未配置')
 * - 网络/HTTP 错误 → throw TavilyAPIError
 * - 调用方在 agent tool 里 catch 后转 ok:false 报错给 LLM,不抛
 */
export async function tavilySearch(
  opts: SearchOpts,
): Promise<TavilySearchResponse> {
  const apiKey = process.env.TAVILY_API_KEY;
  if (!apiKey || apiKey.length < 10) {
    throw new TavilyAPIError(
      'TAVILY_API_KEY 未配置或太短。请在 .env 里设 TAVILY_API_KEY=tvly-xxx',
    );
  }

  const body = {
    api_key: apiKey,
    query: opts.query,
    search_depth: opts.searchDepth ?? 'basic',
    max_results: Math.min(20, Math.max(1, opts.maxResults ?? 10)),
    include_raw_content: opts.includeRawContent ?? false,
    include_answer: false,
    ...(opts.includeDomains && opts.includeDomains.length > 0
      ? { include_domains: opts.includeDomains }
      : {}),
  };

  const controller = new AbortController();
  const timer = setTimeout(
    () => controller.abort(),
    opts.timeoutMs ?? 30_000,
  );

  let res: Response;
  try {
    res = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (e) {
    if ((e as Error).name === 'AbortError') {
      throw new TavilyAPIError(`Tavily 超时(> ${opts.timeoutMs ?? 30_000}ms)`);
    }
    throw new TavilyAPIError(
      `Tavily 网络错误: ${e instanceof Error ? e.message : String(e)}`,
    );
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new TavilyAPIError(
      `Tavily HTTP ${res.status}: ${text.slice(0, 200)}`,
      res.status,
      text,
    );
  }

  let json: TavilySearchResponse;
  try {
    json = (await res.json()) as TavilySearchResponse;
  } catch (e) {
    throw new TavilyAPIError(
      `Tavily 返回非 JSON: ${e instanceof Error ? e.message : String(e)}`,
    );
  }

  if (!Array.isArray(json.results)) {
    throw new TavilyAPIError(
      `Tavily 返回结构异常,results 不是数组: ${JSON.stringify(json).slice(0, 200)}`,
    );
  }

  return json;
}

interface SearchXhsOpts {
  maxResults?: number;       // 默认 15
  scoreThreshold?: number;   // 默认 0.4 · Tavily 给的相关度,< 阈值丢
  searchDepth?: 'basic' | 'advanced'; // 默认 advanced · 拿原文 + 元数据
  includeRawContent?: boolean; // 默认 true · advanced 配套
}

/// 不想要的 URL pattern(招聘 / 客服 / 商家 / 帮助 / 用户主页等)
const XHS_URL_BLACKLIST =
  /\/(user|login|page|board|topic-list|help|about|recruit|jobs?|shop|business|merchant|service)(\/|$|\?)/i;

/// 不想要的 title 关键词(明显是 SEO 业务页 / 非内容笔记)
const XHS_TITLE_BLACKLIST =
  /招聘|客服|帮助中心|关于我们|入驻|商家|物流|售后|官方账号|品牌合作|广告投放|开通会员|登录|注册/;

/// 2026-05-29 · 平台首页 / 活动聚合页 / 榜单页(不是真实笔记内容 · 之前漏过的垃圾)
/// 例:「小红书 - 你的生活兴趣社区」「2023红妆大赏」「年度盘点」等
const XHS_PLATFORM_JUNK =
  /你的生活兴趣社区|^小红书\s*[-–—·]|^小红书$|^xiaohongshu$|生活指南|大赏$|大赏\s|年度盘点|榜单首页|^热门话题$|^热搜榜/i;

/**
 * 限定只搜小红书域名,返回 title + content snippet 列表。
 * 严格过滤管线:score → URL 黑名单 → title 长度 + 关键词 → title/url 双键去重。
 *
 * 2026-05-14 v2 改:
 *   - 默认 advanced 模式(拿 raw_content + 元数据),从 basic 升级
 *   - 加 score 阈值过滤(默认 0.4,避免低相关 SEO 页混入)
 *   - URL 黑名单大幅扩展(招聘/商家/客服等业务页)
 *   - title 关键词黑名单(招聘/客服/入驻 等字眼直接丢)
 *   - title 长度 5-100 → 8-80(过滤过短的占位 + 过长的元数据 dump)
 *   - 同时去重 title + url
 */
export async function searchXiaohongshu(
  query: string,
  opts: SearchXhsOpts = {},
): Promise<TavilySearchResult[]> {
  const {
    maxResults = 15,
    scoreThreshold = 0.4,
    searchDepth = 'advanced',
    includeRawContent = true,
  } = opts;

  const resp = await tavilySearch({
    query,
    includeDomains: ['xiaohongshu.com', 'xhslink.com'],
    searchDepth,
    includeRawContent,
    maxResults,
  });

  const filtered = resp.results.filter((r) => {
    // 1. score 阈值(高相关才留)
    if (typeof r.score === 'number' && r.score < scoreThreshold) return false;
    // 2. title 长度
    const t = (r.title ?? '').trim();
    if (t.length < 8 || t.length > 80) return false;
    // 3. title 关键词黑名单(明显业务页)
    if (XHS_TITLE_BLACKLIST.test(t)) return false;
    // 3.5 平台首页/活动聚合页/榜单页(2026-05-29 · 之前漏过的垃圾)
    if (XHS_PLATFORM_JUNK.test(t)) return false;
    // 4. URL 黑名单(招聘/客服/商家/帮助/用户主页等)
    const u = r.url ?? '';
    if (XHS_URL_BLACKLIST.test(u)) return false;
    return true;
  });

  // 5. 同 title 去重 + 6. 同 url 去重(双键)
  const seenTitle = new Set<string>();
  const seenUrl = new Set<string>();
  const deduped: TavilySearchResult[] = [];
  for (const r of filtered) {
    const t = r.title.trim();
    const u = r.url;
    if (seenTitle.has(t) || seenUrl.has(u)) continue;
    seenTitle.add(t);
    seenUrl.add(u);
    deduped.push(r);
  }

  return deduped;
}

/**
 * 2026-05-29 · 通用 trend 搜索(不限 site · 给每日热点补量用)
 *
 * 跟 searchXiaohongshu 区别:**不限** xiaohongshu.com 域名。
 * Tavily 对小红书站内索引极少(强反爬),只靠 site:xiaohongshu.com 每天只抓到个位数。
 * 放开域名能抓到「运营号/榜单分析/选题总结」类文章(如「2026 小红书爆款选题方向」),
 * 这些对「找选题方向」同样有价值,显著补量。沿用同一套垃圾过滤。
 */
export async function searchGeneralTrend(
  query: string,
  opts: { maxResults?: number; scoreThreshold?: number } = {},
): Promise<TavilySearchResult[]> {
  const { maxResults = 15, scoreThreshold = 0.3 } = opts;
  const resp = await tavilySearch({
    query,
    searchDepth: 'basic',
    maxResults,
  });
  const seenTitle = new Set<string>();
  const out: TavilySearchResult[] = [];
  for (const r of resp.results) {
    if (typeof r.score === 'number' && r.score < scoreThreshold) continue;
    const t = (r.title ?? '').trim();
    if (t.length < 8 || t.length > 80) continue;
    if (XHS_TITLE_BLACKLIST.test(t) || XHS_PLATFORM_JUNK.test(t)) continue;
    if (seenTitle.has(t)) continue;
    seenTitle.add(t);
    out.push(r);
  }
  return out;
}
