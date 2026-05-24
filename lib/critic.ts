// AI 味 critic：A+C 方案
// A = 同模型 (gpt-5.4) 作为主观评审，连跑 2 次取最低分
// C = 客观规则可机器判定的维度（违禁词密度、锚点数、句长分布、emoji/段落/连接词）用 JS 算
//
// 7 维度：
// 1. variety 句式多样度     (rule)  — 句长标准差
// 2. detail  细节具体度      (rule)  — 时间/数字/品牌/设备/地点锚点计数
// 3. emotion 情绪真实度      (llm)  — 自嘲/翻车/口语感
// 4. hook    钩子强度        (llm)  — 前 30 字抓人度
// 5. structure 结构清晰度    (llm)  — 是否套了 4 骨架之一
// 6. risk    违禁词风险      (rule)  — 命中严重度
// 7. interaction 互动设计   (rule)  — 结尾是否有问号/具体提问，不出现诱导词

import { CardData, CriticResult, CriticScores } from './types';
import { detectBanned, getBannedDict } from './banned-words';

// ========== 规则分（C 部分，100% 机器判定） ==========

/** 句式多样度：句长标准差越大越好 */
function scoreVariety(body: string): { score: number; note: string } {
  const sentences = body
    .replace(/\n+/g, '。')
    .split(/[。！？?!]/)
    .map(s => s.trim())
    .filter(s => s.length > 0);

  if (sentences.length < 3) return { score: 3, note: '正文句子太少（<3 句）' };

  const lens = sentences.map(s => s.length);
  const avg = lens.reduce((a, b) => a + b, 0) / lens.length;
  const variance = lens.reduce((a, b) => a + (b - avg) ** 2, 0) / lens.length;
  const std = Math.sqrt(variance);

  // 有多少条 <= 8 字的短句（节奏锚点）
  const shortCount = lens.filter(l => l <= 8).length;
  const shortRatio = shortCount / lens.length;

  // 理想：标准差 >= 12 + 短句比例 >= 25%
  let score = 0;
  if (std >= 15) score += 6;
  else if (std >= 10) score += 4;
  else if (std >= 6) score += 2;

  if (shortRatio >= 0.25) score += 4;
  else if (shortRatio >= 0.15) score += 3;
  else if (shortRatio >= 0.08) score += 1;

  score = Math.min(10, score);
  return {
    score,
    note: `句长标准差 ${std.toFixed(1)} (目标≥15) · 短句(≤8字)占比 ${(shortRatio * 100).toFixed(0)}% (目标≥25%)`,
  };
}

/** 细节具体度：查锚点词出现情况
 * 2026-05-20 v10 softer:从「4 锚点 × 2.5 满分」改成「3 个细节得 7 分」· 加第 5 维(口语化语气词)
 * 设计理念:真人写笔记不一定每篇都齐 4 锚点 · 有 3 个真实细节 + 自然节奏就 OK
 */
function scoreDetail(body: string, selfCheckFilled?: number): { score: number; note: string } {
  const timeHits = body.match(/上?周[一二三四五六日天]|昨[晚天]|今[早天晚]|前天|明天|凌晨|中午|下午|晚上|早上|[一二三四五六七八九十]天前|\d+\s*(天|小时|分钟|周|月|年)(前|后)?|\d{1,2}[点:：]\d{0,2}/g) || [];
  const numberHits = body.match(/\d+[.,]?\d*\s*(元|块|¥|\$|个|次|分钟|小时|倍|%|w|k|KB|MB|GB|字|条|篇|遍|天|周)/g) || [];
  const brandHits = body.match(/(Mac|MacBook|iPhone|iPad|Win|Windows|Claude|GPT|ChatGPT|Gemini|Cursor|VS Code|Chrome|Safari|Notion|Figma|Bilibili|B站|小红书|微博|知乎|X\.com|Twitter|GitHub|Linux|安卓|iOS|腾讯会议|钉钉|飞书|企微|金山|WPS|Office|Word|Excel|PPT|PowerPoint|微信)/gi) || [];
  const placeHits = body.match(/(地铁|咖啡[店厅馆]|公司|家里|公园|办公室|家|工位|[路街市县村]|出租屋|高铁|机场|酒店|食堂|学校|图书馆|早餐铺|超市|电梯)/g) || [];
  const mockHit = /搞砸|翻车|蠢|傻|踩坑|傻乎乎|白[忙费搞]|没想到居然|(没|不)想到[居却]?|忘了|点错|删错|手抖|裂开|崩溃|后悔|不该|早知道/.test(body);
  // 2026-05-20 v10 · 第 5 维:口语化语气词
  const casualHit = /(真的|悟了|破防|给跪了|我服了|绷不住|绝绝子|笑死|谁懂啊|听劝|真香|一整个|裂开|红温|无语|害|哎|哈哈|对吧|哈|嗯|啊|呢|呗|嘛|哦)/.test(body);

  const has = {
    time: timeHits.length > 0,
    number: numberHits.length > 0,
    brand: brandHits.length > 0 || placeHits.length > 0, // 品牌 OR 地点都算
    mock: mockHit,
    casual: casualHit,
  };

  const presentCount = Object.values(has).filter(Boolean).length;

  // v10 softer 评分:
  // - 5 个全有 = 10 分(满分)
  // - 4 个 = 9 分
  // - 3 个 = 7 分(够用)
  // - 2 个 = 5 分
  // - 1 个 = 3 分
  // - 0 个 = 1 分
  let score: number;
  if (presentCount >= 5) score = 10;
  else if (presentCount === 4) score = 9;
  else if (presentCount === 3) score = 7;
  else if (presentCount === 2) score = 5;
  else if (presentCount === 1) score = 3;
  else score = 1;

  // self_check 字段填得多再加 0.5(老兼容,不强制)
  if (selfCheckFilled && selfCheckFilled >= 4) score = Math.min(10, score + 0.5);

  const missing = Object.entries(has).filter(([, v]) => !v).map(([k]) => k);
  return {
    score: Math.min(10, score),
    note: `细节 ${presentCount}/5 (时间:${has.time?'✓':'✗'} 数字:${has.number?'✓':'✗'} 品牌:${has.brand?'✓':'✗'} 翻车:${has.mock?'✓':'✗'} 口语:${has.casual?'✓':'✗'})${missing.length ? ` · 缺:${missing.join('、')}` : ''}`,
  };
}

/** 违禁词风险：命中数 + 严重度 */
async function scoreRisk(note: { title: string; body: string; tags: string[]; cards: CardData[] }): Promise<{ score: number; note: string; highRisk: string[] }> {
  const dict = await getBannedDict();
  const flat = (cards: CardData[]): string => {
    const out: string[] = [];
    const push = (v: unknown) => {
      if (typeof v === 'string') out.push(v);
      else if (Array.isArray(v)) v.forEach(push);
      else if (v && typeof v === 'object') Object.values(v as Record<string, unknown>).forEach(push);
    };
    cards.forEach(c => push(c.data));
    return out.join('\n');
  };

  const fullText = [note.title, note.body, ...(note.tags || []), flat(note.cards)].join('\n');
  const hits = detectBanned(fullText, dict);
  const blocks = hits.filter(h => h.severity === 'block');
  const warns = hits.filter(h => h.severity === 'warn');

  // 每个 block -2 分，每个 warn -0.5 分
  let score = 10 - blocks.length * 2 - warns.length * 0.5;
  score = Math.max(0, Math.min(10, score));

  return {
    score,
    note: `block ${blocks.length} · warn ${warns.length}`,
    highRisk: Array.from(new Set(hits.map(h => h.word))),
  };
}

/** 2026-05-16 v1 · 多样性维度
 * 抽出当前正文开头的 [time/device/place] 三元锚点公式,
 * 跟近 5 篇 published body 比对,命中相同公式的篇数越多分越低。
 *
 * 不是计数(那是 scoreDetail 的活),而是「跟自己历史比是否套路化」。
 */
interface AnchorTriple {
  time?: string;     // 时间 token
  device?: string;   // 设备/工具 token
  place?: string;    // 地点 token
}

function extractAnchorTriple(text: string): AnchorTriple {
  const time = text.match(/上?周[一二三四五六日天]|昨[晚天]|今[早天晚]|凌晨|中午|下午|晚上|早上|\d{1,2}[点:：]\d{0,2}/)?.[0];
  const device = text.match(/(MacBook|iPhone|iPad|华为|联想|戴尔|笔记本|Claude|GPT|ChatGPT|Notion|飞书|钉钉|腾讯会议|Excel|PPT|Word|Cursor|VS Code)/i)?.[0];
  const place = text.match(/(咖啡[店厅馆]|公司|家里|工位|地铁|高铁|食堂|酒店|出差|公园|办公室)/)?.[0];
  return { time, device, place };
}

function overlapCount(a: AnchorTriple, b: AnchorTriple): number {
  let c = 0;
  // "相同公式" 不要求完全相同 token,只要同类位都填了就算命中(都是 MacBook + 都是某种时间锚点)
  // 注:这里如果想更严格可以加 string equal 比较,目前用"同类位都有"判套路
  if (a.time && b.time) c++;
  if (a.device && b.device) c++;
  if (a.place && b.place) c++;
  return c;
}

function scoreDiversity(
  body: string,
  recentBodies: string[],
): { score: number; note: string } {
  // 2026-05-20 v10 P0.2 升级:从「只看锚点三元组 slot」改成「调用 sameness-detector」
  // sameness-detector 含 3 个维度(开头/锚点/结尾)· 更精准
  // 老逻辑保留作 fallback(< 3 篇时还是用)
  if (!recentBodies.length) return { score: 8, note: '无历史可比(新账号)' };

  // 动态 import 避免循环依赖
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const sd = require('./sameness-detector') as typeof import('./sameness-detector');
  const oSim = sd.detectOpeningSameness(body, recentBodies);
  const aSim = sd.detectAnchorSameness(body, recentBodies);
  const eSim = sd.detectEndingSameness(body, recentBodies);

  const maxSim = Math.max(oSim.score, aSim.score, eSim.score);

  // 把 maxSim(0-1) 映射成 score(0-10):
  // maxSim 0 → 10 分(完全不同)
  // maxSim 0.6 → 4 分(明显雷同 · 触发 v10 阈值)
  // maxSim 1.0 → 0 分(高度撞车)
  const score = Math.max(0, Math.round((1 - maxSim) * 10));

  // 找最重的那个维度做诊断
  const worst = [oSim, aSim, eSim].sort((a, b) => b.score - a.score)[0];
  const notes: string[] = [];
  if (oSim.score > 0) notes.push(`开头(${(oSim.score * 100).toFixed(0)}%)`);
  if (aSim.score > 0) notes.push(`锚点(${(aSim.score * 100).toFixed(0)}%)`);
  if (eSim.score > 0) notes.push(`结尾(${(eSim.score * 100).toFixed(0)}%)`);

  return {
    score,
    note: notes.length > 0
      ? `样板感:${notes.join(' / ')} · 最重维度:${worst.details}`
      : '开头/锚点/结尾跟近期都不同 OK',
  };
}

/** 互动设计：结尾有无提问 + 不能出现诱导词 */
function scoreInteraction(body: string): { score: number; note: string } {
  const trimmed = body.trim();
  const lastChars = trimmed.slice(-80);

  const hasQuestion = /[?？]/.test(lastChars);
  const hasGenericCloser = /(希望对你有帮助|总之|综上|感谢阅读|希望这|希望你)/.test(lastChars);

  let score = 5;
  if (hasQuestion) score += 4;
  if (hasGenericCloser) score -= 4;

  // 结尾出现"评论""欢迎"等自然引导也加分
  if (/评论区|你觉得|你那边|你用过|说说你|你怎么看/.test(lastChars)) score += 2;

  score = Math.max(0, Math.min(10, score));
  return {
    score,
    note: `结尾问号:${hasQuestion?'✓':'✗'} 套话收尾:${hasGenericCloser?'⚠️':'✓'}`,
  };
}

// ========== LLM 主观分（A 部分） ==========

const CRITIC_LLM_PROMPT = `你是严苛的小红书内容审核员，专审 AI 生成的「AI 味」。
对给定笔记按 3 个主观维度打分（每项 0-10 分），返回严格 JSON。

评分维度（只评下面这 3 个，其他维度已由规则算过）：

### 1. emotion 情绪真实度（0-10）
- 有自嘲、翻车、口语感、情绪词 = 高分
- 中立陈述、没有情绪起伏 = 低分
- 参考："我直接麻了"(10) / "这个方法很有效"(3)

### 2. hook 钩子强度（0-10）
- 前 30 字有反常识、数字、对比、冲突 = 高分
- 开头是"随着 XX 的发展"/"在这个 AI 时代"类套话 = 0 分
- 参考："我用 Claude 写了 80 篇只有 3 篇过千"(10) / "AI 是个好工具"(2)

### 3. structure 结构清晰度（0-10）
- 明显套用了 HPSS-I/List/Anti-Tutorial/Case-Study 其中一个骨架 = 高分
- 总-分-总八股、段落之间无逻辑 = 低分

反例（典型 AI 味，每项 <5 分）：
- 「在当今快节奏的社会中，人工智能技术不断发展。首先，AI 能提高效率。其次，AI 能辅助决策。综上所述，AI 是未来的发展方向。希望对你有帮助。」

输出格式（严格 JSON，不要解释）：
{
  "emotion": 0-10,
  "hook": 0-10,
  "structure": 0-10,
  "suggestions": ["3 条以内改写建议，每条 ≤40 字"]
}`;

interface LLMPartial {
  emotion: number;
  hook: number;
  structure: number;
  suggestions: string[];
}

async function scoreLLM(
  note: { title: string; body: string; tags: string[] },
  callLLM: (prompt: string, payload: string) => Promise<string>,
): Promise<LLMPartial> {
  const payload = `【标题】${note.title}\n【正文】\n${note.body}\n【标签】${note.tags.join(' ')}`;

  // A 方案：连跑 2 次取最低分（更严）
  const [r1, r2] = await Promise.all([
    callLLM(CRITIC_LLM_PROMPT, payload),
    callLLM(CRITIC_LLM_PROMPT, payload),
  ]);

  const parse = (text: string): LLMPartial => {
    let s = text.trim();
    const m = s.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (m) s = m[1].trim();
    const firstBrace = s.indexOf('{');
    if (firstBrace >= 0) s = s.slice(firstBrace);
    const parsed = JSON.parse(s);
    return {
      emotion: clamp010(parsed.emotion),
      hook: clamp010(parsed.hook),
      structure: clamp010(parsed.structure),
      suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions.filter((x: unknown): x is string => typeof x === 'string').slice(0, 3) : [],
    };
  };

  let p1: LLMPartial, p2: LLMPartial;
  try { p1 = parse(r1); } catch { p1 = { emotion: 5, hook: 5, structure: 5, suggestions: [] }; }
  try { p2 = parse(r2); } catch { p2 = { emotion: 5, hook: 5, structure: 5, suggestions: [] }; }

  // 取最低分（严）
  return {
    emotion: Math.min(p1.emotion, p2.emotion),
    hook: Math.min(p1.hook, p2.hook),
    structure: Math.min(p1.structure, p2.structure),
    suggestions: Array.from(new Set([...p1.suggestions, ...p2.suggestions])).slice(0, 3),
  };
}

function clamp010(n: unknown): number {
  if (typeof n !== 'number' || !Number.isFinite(n)) return 5;
  return Math.max(0, Math.min(10, Math.round(n)));
}

// ========== 聚合：critic 总调度 ==========

export interface CriticInput {
  title: string;
  body: string;
  tags: string[];
  cards: CardData[];
  selfCheckFilled?: number;   // 有几个 self_check 字段非空
  /// 2026-05-16 v1 · 跟当前账号最近 5 篇 published 的 body 前 150 字
  /// 用于 scoreDiversity 跟历史套路化对比
  recentBodies?: string[];
}

export async function criticReview(
  note: CriticInput,
  callLLM: (prompt: string, payload: string) => Promise<string>,
): Promise<CriticResult> {
  // 规则分
  const variety = scoreVariety(note.body);
  const detail = scoreDetail(note.body, note.selfCheckFilled);
  const risk = await scoreRisk(note);
  const interaction = scoreInteraction(note.body);
  const diversity = scoreDiversity(note.body, note.recentBodies ?? []);

  // LLM 主观分（跑 2 次取最低）
  const llm = await scoreLLM(note, callLLM);

  const scores: CriticScores = {
    variety: variety.score,
    detail: detail.score,
    emotion: llm.emotion,
    hook: llm.hook,
    structure: llm.structure,
    risk: risk.score,
    interaction: interaction.score,
    diversity: diversity.score,
  };

  // 加权总分（0-100）。权重来源：报告里明确说「评论/转发权重 = 赞的 4 倍」
  // 所以 hook/interaction/detail 权重更高（决定是否评论）
  // 2026-05-16:加 diversity 权重 1.5(跟 detail 一样,套路化扣分明显但不喧宾夺主)
  const weights = { variety: 1.0, detail: 1.5, emotion: 1.5, hook: 2.0, structure: 1.0, risk: 1.5, interaction: 1.5, diversity: 1.5 };
  const weightSum = Object.values(weights).reduce((a, b) => a + b, 0);
  const weighted = Object.entries(scores).reduce((acc, [k, v]) => acc + (v ?? 0) * (weights[k as keyof typeof weights] || 1), 0);
  const totalScore = Math.round((weighted / weightSum) * 10); // 0-100

  // 规则生成 rulesPassed / rulesFailed 给用户看
  const rulesPassed: string[] = [];
  const rulesFailed: string[] = [];
  if (variety.score >= 7) rulesPassed.push(`句式多样：${variety.note}`); else rulesFailed.push(`句式多样：${variety.note}`);
  if (detail.score >= 7) rulesPassed.push(`细节锚点：${detail.note}`); else rulesFailed.push(`细节锚点：${detail.note}`);
  if (risk.score >= 8) rulesPassed.push(`违禁词风险：${risk.note}`); else rulesFailed.push(`违禁词风险：${risk.note}`);
  if (interaction.score >= 7) rulesPassed.push(`互动设计：${interaction.note}`); else rulesFailed.push(`互动设计：${interaction.note}`);
  if (diversity.score >= 7) rulesPassed.push(`多样性：${diversity.note}`); else rulesFailed.push(`多样性：${diversity.note}`);

  // 多样性低 → 写 rewriteSuggestions(让 agent 主动看到 + 重写开头)
  const allSuggestions = [...llm.suggestions];
  if (diversity.score <= 6) {
    allSuggestions.unshift(
      `开头公式跟历史重复(${diversity.note}) · 换个开头方式 — 试反差吐槽 / 痛点疑问 / 数字钩子,避免「具体时间+地点+设备」三件套`,
    );
  }

  return {
    totalScore,
    scores,
    highRiskWords: risk.highRisk,
    rewriteSuggestions: allSuggestions.slice(0, 3),
    rulesPassed,
    rulesFailed,
  };
}
