// 2026-05-20 v10 P0.2 · 样板感检测器(纯机器规则 · 不调 LLM)
//
// 用途:generatePost 完成后机器检测「开头/锚点/结尾」跟最近 3-5 篇的相似度
// 阈值 0.6 标 issue · 不强制阻断 · agent 看 issues 决定要不要重出
// 设计:不抓「禁用词」(LLM 已经知道) · 而是抓「跟自家最近 N 篇雷同」这种 LLM 看不出来的问题

export interface SamenessResult {
  /** 0-1 · 0 = 完全不同 · 1 = 高度相似 */
  score: number;
  /** 命中的样板特征(给 critic / agent 看) */
  hits: string[];
  /** 人类可读的诊断说明 */
  details: string;
}

/** v9 已发现的固定模板 · 命中即标记 */
const V9_KNOWN_TEMPLATES = [
  /试了\s*[\d一二三四五六七八九十]+\s*次/,                  // 试了 N 次(放宽:不要求后面跟标点 · 命中即报)
  /这里?有\s*[\d一二三四五六七八九十]+\s*个坑/,           // 这里有 3 个坑
  /我现在反着来/,
  /反着来[,，。]/,
  /上周[二三]?早上.{0,20}公司工位/,                       // 上周三/上周二 + 公司工位
  /[联想华为]?笔记本.{0,15}午饭/,                        // 联想笔记本 + 午饭
  /第\s*[\d一二三四五六七八九十]+\s*版才/,                  // 第 3 版才
];

/** v9 高频锚点 token 黑名单(检测重复使用) */
const COMMON_TOKENS = [
  '上周二', '上周三', '公司工位', '联想笔记本', '13 寸 MacBook',
  '午饭', '午休', '钉钉', '飞书', '腾讯文档',
];

/** 结尾钩子已知模板 */
const ENDING_TEMPLATES = [
  /你那边.{0,20}\?/,                                       // 你那边...?
  /评论区(聊|说说|见|扣)/,                                 // 评论区聊
  /哪种更.{0,3}\?/,                                        // 哪种更烦?
  /你是不是也/,
];

// ============================================================
// 1. detectOpeningSameness · 开头样板感
// ============================================================
export function detectOpeningSameness(body: string, recentBodies: string[]): SamenessResult {
  if (recentBodies.length === 0) {
    return { score: 0, hits: [], details: '无历史可对比' };
  }
  const opening = body.slice(0, 150);
  const hits: string[] = [];

  // 1. v9 已知模板匹配(无论 recentBodies 都报)
  for (const tpl of V9_KNOWN_TEMPLATES) {
    if (tpl.test(opening)) {
      hits.push(`v9 模板:${tpl.source.slice(0, 30)}`);
    }
  }

  // 2. 前 8 字关键词重合(跟近期某篇)
  const firstKey = extractKeyWords(opening.slice(0, 30), 4);
  for (const recent of recentBodies) {
    const recentKey = extractKeyWords(recent.slice(0, 30), 4);
    const overlap = firstKey.filter((w) => recentKey.includes(w));
    if (overlap.length >= 3) {
      hits.push(`前 30 字 ${overlap.length} 词跟近期某篇重合:${overlap.slice(0, 3).join('/')}`);
      break;
    }
  }

  // 3. 锚点三元组组合重合(时间+地点+工具)
  const triple = extractAnchorTriple(opening);
  for (const recent of recentBodies) {
    const recentTriple = extractAnchorTriple(recent.slice(0, 150));
    const matchCount =
      (triple.time === recentTriple.time && triple.time ? 1 : 0) +
      (triple.place === recentTriple.place && triple.place ? 1 : 0) +
      (triple.tool === recentTriple.tool && triple.tool ? 1 : 0);
    if (matchCount >= 2) {
      hits.push(`锚点三元组重合 ${matchCount}/3:[${[triple.time, triple.place, triple.tool].filter(Boolean).join('+')}]`);
      break;
    }
  }

  // 4. 句式骨架(疑问/数字/反差)是否跟近 3 篇都同
  const pattern = detectOpeningPattern(opening);
  const recentPatterns = recentBodies.map((r) => detectOpeningPattern(r.slice(0, 150)));
  const samePatternCount = recentPatterns.filter((p) => p === pattern).length;
  if (samePatternCount >= recentBodies.length && pattern !== 'other' && recentBodies.length >= 3) {
    hits.push(`开头模式「${pattern}」跟近 ${samePatternCount} 篇都一样`);
  }

  const score = Math.min(1, hits.length * 0.3);
  return {
    score,
    hits,
    details: hits.length > 0 ? hits.join(' · ') : '开头节奏多样化 OK',
  };
}

// ============================================================
// 2. detectAnchorSameness · 锚点具体 token 重合度
// ============================================================
export function detectAnchorSameness(body: string, recentBodies: string[]): SamenessResult {
  if (recentBodies.length === 0) {
    return { score: 0, hits: [], details: '无历史可对比' };
  }
  const hits: string[] = [];

  // 抽具体 token(非 slot 类型)
  const tokens = extractAnchorTokens(body);

  // 1. 高频 token 黑名单(v9 老套路) · 命中 ≥ 3 个就 issue
  const commonHit = COMMON_TOKENS.filter((t) => body.includes(t));
  if (commonHit.length >= 3) {
    hits.push(`v9 高频 token 命中 ${commonHit.length}/${COMMON_TOKENS.length}:${commonHit.slice(0, 5).join('/')}`);
  }

  // 2. 具体 token 跟近期某篇 ≥ 2 个重合
  for (const recent of recentBodies) {
    const recentTokens = extractAnchorTokens(recent);
    const overlap = tokens.filter((t) => recentTokens.includes(t));
    if (overlap.length >= 2) {
      hits.push(`锚点 token 跟近期某篇 ${overlap.length} 个重合:${overlap.slice(0, 3).join('/')}`);
      break;
    }
  }

  const score = Math.min(1, hits.length * 0.4);
  return {
    score,
    hits,
    details: hits.length > 0 ? hits.join(' · ') : '锚点 token 多样化 OK',
  };
}

// ============================================================
// 3. detectEndingSameness · 结尾样板感
// ============================================================
export function detectEndingSameness(body: string, recentBodies: string[]): SamenessResult {
  if (recentBodies.length === 0) {
    return { score: 0, hits: [], details: '无历史可对比' };
  }
  const ending = body.slice(-80);
  const hits: string[] = [];

  // 1. 已知结尾模板命中
  for (const tpl of ENDING_TEMPLATES) {
    if (tpl.test(ending)) {
      hits.push(`结尾用了 v9 高频模板:${tpl.source.slice(0, 25)}`);
      break; // 一篇里最多报 1 次
    }
  }

  // 2. 跟近 3 篇都用「评论区聊」类模板
  const isCommentHook = /评论|你那边|哪种/.test(ending);
  if (isCommentHook && recentBodies.length >= 3) {
    const recentCommentHooks = recentBodies.filter((r) => /评论|你那边|哪种/.test(r.slice(-80))).length;
    if (recentCommentHooks >= recentBodies.length) {
      hits.push(`结尾「评论问句」连用 ${recentCommentHooks + 1} 篇 · 该换转发型/收藏型/关注型`);
    }
  }

  // 3. 结尾 30 字跟某篇关键词重合(直接抄)
  const endKey = extractKeyWords(ending.slice(-30), 3);
  for (const recent of recentBodies) {
    const recentEndKey = extractKeyWords(recent.slice(-30), 3);
    const overlap = endKey.filter((w) => recentEndKey.includes(w));
    if (overlap.length >= 2) {
      hits.push(`结尾词跟近期某篇重合:${overlap.join('/')}`);
      break;
    }
  }

  const score = Math.min(1, hits.length * 0.4);
  return {
    score,
    hits,
    details: hits.length > 0 ? hits.join(' · ') : '结尾多样化 OK',
  };
}

// ============================================================
// helpers
// ============================================================

/** 抽 N 个高频/独特词(去掉常见虚词 + 单字) */
function extractKeyWords(text: string, n: number): string[] {
  const stopwords = new Set(['的', '了', '是', '我', '你', '他', '她', '它', '们', '在', '有', '不', '就', '都', '也', '和', '与', '或', '但']);
  // 简单切分:中文 2-3 字 + 英文单词
  const tokens = text.match(/[一-龥]{2,4}|[a-zA-Z]+\d*/g) ?? [];
  const filtered = tokens.filter((t) => !stopwords.has(t) && t.length >= 2);
  // 去重 + 取 n 个
  const seen = new Set<string>();
  const out: string[] = [];
  for (const t of filtered) {
    if (!seen.has(t)) {
      seen.add(t);
      out.push(t);
      if (out.length >= n) break;
    }
  }
  return out;
}

/** 抽锚点三元组的 slot 类型(粗粒度) */
function extractAnchorTriple(text: string): { time?: string; place?: string; tool?: string } {
  const timeMatch = text.match(/(上?周[一二三四五六日天]|昨[晚天]|今[早天晚]|凌晨|中午|下午|晚上|早上)/);
  const placeMatch = text.match(/(地铁|咖啡[店厅馆]|公司|家里|公园|办公室|工位|出租屋|高铁|机场|酒店|食堂|早餐铺)/);
  const toolMatch = text.match(/(MacBook|iPhone|iPad|笔记本|手机|平板|ChatGPT|Claude|Cursor|Notion|钉钉|飞书|腾讯文档|微信)/i);
  return {
    time: timeMatch?.[1],
    place: placeMatch?.[1],
    tool: toolMatch?.[1],
  };
}

/** 抽具体 token 列表(细粒度 · 跟 extractAnchorTriple 不同 · 它返回所有命中而非分类) */
function extractAnchorTokens(text: string): string[] {
  const patterns = [
    // 时间
    /上?周[一二三四五六日天]/g,
    /凌晨|中午|下午|晚上|早上/g,
    // 地点
    /公司工位|地铁|咖啡店|公园|办公室|工位|出租屋|高铁|机场|酒店|食堂|早餐铺/g,
    // 工具
    /(MacBook|iPhone|iPad|联想笔记本|华为笔记本|ChatGPT|Claude|Cursor|Notion|钉钉|飞书|腾讯文档|微信|Excel|PowerPoint|WPS)/gi,
  ];
  const tokens: string[] = [];
  for (const p of patterns) {
    const m = text.match(p);
    if (m) tokens.push(...m);
  }
  return Array.from(new Set(tokens));
}

/** 检测开头模式(反差/痛点疑问/数字/直接动作/共鸣金句/场景叙事/other) */
function detectOpeningPattern(opening: string): string {
  // 取前 30 字判定
  const head = opening.slice(0, 50);
  // 痛点疑问(包含问号 + 你)
  if (/你是不是|你有没有|你有过|你试过|\?/.test(head.slice(0, 30))) return '痛点疑问';
  // 数字钩子(开头 20 字有数字)
  if (/[\d一二三四五六七八九十]+/.test(head.slice(0, 20))) return '数字钩子';
  // 反差吐槽(否定开头/反差词)
  if (/^(?:别|不是|不要|这次|这玩意|服了|裂开|绝)/.test(head) || /差点|居然|没想到|反差|结果/.test(head.slice(0, 30))) return '反差吐槽';
  // 直接动作(动词开头 · "打开" "点开" "丢"等)
  if (/^(?:打开|点开|丢|扔|按|敲|抓|甩|跑|冲)/.test(head)) return '直接动作';
  // 共鸣金句(短句感慨 · 通常含「真的」「就是」「最」)
  if (/^.{1,15}[。！]/.test(head) && /真的|就是|最|关键|核心/.test(head)) return '共鸣金句';
  // 场景叙事(时间/地点开头)
  if (/上?周|昨[晚天]|今[早天晚]|凌晨|早上|下午|晚上|公司|地铁|咖啡|工位/.test(head.slice(0, 20))) return '场景叙事';
  return 'other';
}
