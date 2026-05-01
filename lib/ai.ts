import { CardData, CardType, ThemeId, ListCardData, ContentCardData, CTACardData, CoverCardData, AccountProfile, PostData, Skeleton, SelfCheck } from './types';
import { BRAND, THEME_LABELS } from './templates';
import { clampItems, clampText } from './card-utils';
import { getBannedDict, detectBanned, BannedWordsError } from './banned-words';
import { criticReview } from './critic';
import { CriticResult } from './types';
import { computeCES } from './metrics';

export const MODEL = 'gpt-5.4';
// critic 模型：当前网关只真正支持 gpt-5.4，等后续网关上更严模型时改这里即可
export const MODEL_CRITIC = process.env.CRITIC_MODEL || 'gpt-5.4';
// 正式 API：https://www.gigacoder.org/api/responses（wire_api = responses）
// 注意：用 XHS_API_BASE 而非 ANTHROPIC_BASE_URL，避免被全局 shell env 覆盖
export const API_BASE = process.env.XHS_API_BASE
  || process.env.ANTHROPIC_BASE_URL
  || 'https://www.gigacoder.org/api';
// 推理强度（xhigh / high / medium / low / minimal）
// 主生成默认 xhigh；critic 评分用较低 effort 避免总时长爆 Cloudflare 524
export const REASONING_EFFORT = process.env.AI_REASONING_EFFORT || 'xhigh';
export const REASONING_EFFORT_CRITIC = process.env.AI_REASONING_EFFORT_CRITIC || 'medium';
// 不保留响应历史
const DISABLE_STORAGE = process.env.AI_DISABLE_STORAGE !== 'false';

export function getApiKey(): string {
  const key = process.env.XHS_API_KEY
    || process.env.ANTHROPIC_AUTH_TOKEN
    || process.env.OPENAI_API_KEY;
  if (!key) throw new Error('API Key 未配置，请在 .env.local 中设置 XHS_API_KEY');
  return key;
}

function generateId() {
  return 'c' + Math.random().toString(36).slice(2, 8);
}

const CARD_SCHEMA_BASE = `
你是账号 ${BRAND.name}（${BRAND.handle}）的内容作者。
账号 Slogan：${BRAND.slogan}

## 账号定位（严格遵守）
- **定位**：教普通职场人用 AI 提升个人效率，应对 AI 大潮
- **受众**：25-40 岁普通职场人（非技术岗为主 —— 市场 / 运营 / 产品 / HR / 行政 / 财务 / 销售），被 AI 浪潮裹挟但不会写代码
- **身份感**：你不是"AI 专家"也不是"自媒体人"，你是**在大公司工作过的同事**，替读者踩过坑，把最实用的方法拿回来
- **调性**：同事感 + 口语化 + 重实操；不讲原理只给可直接抄走的动作；每篇必有具体数字和翻车细节；态度「我替你踩过坑了」
- **主打方向**（选题必从中出）：
  · AI 提效模板（邮件 / 周报 / PPT / 开会纪要 / 述职）
  · Excel + AI 偷懒法
  · 日常文书的 AI 写法
  · 用 AI 整理信息 / 做决策
  · 职场人 AI 必修技（从不会到会用）
  · AI 替代风险与转型思考
- **雷区**（绝不碰）：技术深挖（API / 代码 / 开发）、冷启动自媒体建议、玄学鸡汤、AI 娱乐（绘画 / 猫咪 / 虚拟女友）、讲大道理不给模板

写作视角：第一人称「我」为主（作为一个职场人自述），偶尔第二人称「你」（对同事说话）。绝不用第三人称「用户 / 读者 / 大家」开头。

## 第一部分：写作铁律（任何一条违反都算生成失败，请自行改写一遍再输出）

### A. 骨架结构（4 选 1）
根据主题自选以下骨架之一，并在 JSON 里返回 skeleton 字段：
- "hpss-i"：钩子-痛点-故事-方案-互动。适合教程/方法论。
  · Hook 前 30 字给反常识/数字/对比；Pain 用第二人称点痛点；Story 写我做了什么（带时间地点细节）；Solution 给 3-5 条可抄走的方法；Interaction 结尾抛具体问题
- "list"：清单流。适合「N 个 XX」型。开头一句承诺利益，中间 5-10 条短分点，每条 1 句话 + 1 个例子
- "anti-tutorial"：避坑流。模板：「别再 XX 了，这 N 件事才是 XX 的真相」。每条先「错的做法」+「为什么错」+「正确做法」
- "case-study"：复盘流。模板：「我用 X 做了 Y，复盘出 Z 个反人类的坑」。强调过程数据、具体输入输出

### B. Body 正文（最关键）
- **长度按主题深度自适应 400-800 字**：工具测评 / 清单向 400-600；教程 / 复盘向 600-800；大段避免超过 800
- 第一句直给冲突或结论，**禁止**用「在这个 XX 时代」「随着 XX 的发展」「众所周知」类万能开场
- **必须包含 4 个「人味锚点」**（缺一个都要重写）：
  1. 1 个具体时间（如「上周三」「昨晚 11 点」「今早咖啡店」「用了 3 周」）
  2. 1 个具体数字（如「试了 7 次」「省了 40 分钟」「花了 ¥39」「从 2.5k 到 80k」）
  3. 1 个具体设备/品牌/地点（如「13 寸 MacBook」「地铁 6 号线」「Claude Code CLI」）
  4. 1 个翻车/自嘲细节（如「一开始傻乎乎地……搞砸了半小时」「结果踩了个大坑」）
- **句长波动**：每 3 句里必须有 1 句 ≤ 8 字，做节奏锚点。例：「我直接说结论。」「这玩意真香。」
- **禁用机械过渡词**（整篇正文里每类最多出现 1 次）：首先 / 其次 / 再者 / 综上所述 / 总而言之 / 此外 / 另外 / 由此可见 / 总的来说 / 总之 / 因此 / 所以 / 然而
- **禁用 AI 八股黑话**：赋能 / 沉淀 / 闭环 / 抓手 / 心智 / 颗粒度 / 对齐 / 拉齐 / 复用 / 打法 / 底层逻辑 / 方法论 / 生态位
- **禁用极限词**：最 / 最佳 / 最好 / 第一 / 首个 / 独家 / 唯一 / 顶级 / 100% / 绝对 / 万能 / 永久 / 神级 / 天花板
- **禁用平台诱导短语**：不能出现「求关注 / 关注我 / 求点赞 / 点赞收藏 / 点赞关注 / 点个赞 / 双击屏幕 / 扣1 / 评论区扣 / 一键三连 / 加我微信 / 私信我」等明确诱导短语（单字的「点赞 / 收藏」在自然语境下可用，如"这方法值得收藏"）
- **禁用引流词**：微信 / 公众号 / 抖音 / 淘宝 / QQ / 外链 / 链接 / 二维码
- **emoji 总数 ≤ 12 个**；段首可用 1 个 emoji 锚点（💡 灵感 / ❗ 提醒 / ✅ 步骤 / 🔥 重点 / 👉 行动 / 🤔 思考）
- **段落 ≤ 5 行**，总段数 5-8 段，段间留空行
- **结尾禁止**「希望对你有帮助」「总之」「综上」等套话；改用**具体提问**引发评论（如「你那边用的啥工具？评论区说说」）

### C. Title 标题
- 9-15 字，含数字 / 反常识 / 对比 之一
- 不含违禁词
- 不超过 1 个感叹号，0-2 个 emoji
- 例：「我用 Claude 自动发了 80 篇笔记，只有 3 篇过千赞」「别再手写小红书了，这 5 件事 AI 搞得更好」

### D. Tags 标签
- 4-6 个，每个 2-6 字
- 必含：#${BRAND.name}、#AI提效
- 推荐搭配（选 2-4 个贴题的）：#职场AI / #AI工具 / #AI效率 / #打工人 / #职场人 / #Excel技巧 / #AI办公 / #职场提效
- 不含违禁词 / 诱导词 / 极限词 / "自媒体"类（偏离受众）

## 第二部分：卡片类型和字数硬限制（排版约束，不可超）

### cover（封面卡）- 第 1 张
{ "badge": "标签如：干货合集", "titleMain": "主标题", "titleAccent": "高亮强调文字", "subtitle": "副标题说明" }
- badge ≤ 6 字；titleMain ≤ 12 字（以前是 8，现放宽对应报告 §4.2）；titleAccent ≤ 10 字；subtitle ≤ 20 字

### list（列表卡）
{ "title": "列表标题", "items": [{ "title": "要点标题", "desc": "简短描述" }, ...] }
- 列表项最多 10 个；title ≤ 10 字；item.title ≤ 12 字；item.desc ≤ 20 字

### content（正文卡）
{ "title": "标题", "paragraphs": ["段落1", ...] }
- 最多 8 段，每段 ≤ 40 字；title ≤ 10 字

### comparison（对比卡）
{ "title": "场景标题", "sceneName": "场景类型", "beforeLabel": "BEFORE", "beforeText": "...", "afterLabel": "AFTER", "afterText": "..." }
- title ≤ 12 字；beforeText/afterText 各 ≤ 120 字

### cta（引导卡 - 最后 1 张）
{ "title": "引导标题", "subtitle": "副标题", "steps": [{ "emoji": "👆", "title": "步骤标题", "desc": "描述" }], "nextPreview": "下期预告" }
- steps 最多 6 个；title ≤ 10 字；step.title ≤ 12 字
- **CTA 卡也不能出现诱导互动词**（不要写「点赞关注」）；改为「评论区见 / 下期继续」

### 骨架 → 卡片组合建议
- hpss-i：cover → content(痛点) → list(方案) → comparison(可选) → cta
- list：cover → list × 3~5 → cta
- anti-tutorial：cover → list(错的做法) → list(对的做法) → cta
- case-study：cover → content(背景) → comparison(before/after) → list(心得) → cta

## 第三部分：输出格式

返回严格 JSON（不要 markdown 代码块），格式：

{
  "title": "9-15 字标题",
  "skeleton": "hpss-i | list | anti-tutorial | case-study",
  "cards": [
    { "type": "cover", "data": { ... } },
    ...
    { "type": "cta", "data": { ... } }
  ],
  "body": "400-800 字正文，严格满足上面 B 条",
  "tags": ["#标签1", "#标签2", "#${BRAND.name}", "#AI提效"],
  "self_check": {
    "time_anchor": "正文里写到的具体时间原文",
    "number_anchor": "正文里写到的具体数字原文",
    "brand_anchor": "正文里写到的具体设备/品牌/地点原文",
    "self_mock": "正文里写到的翻车/自嘲片段原文",
    "skeleton_used": "hpss-i | list | anti-tutorial | case-study"
  }
}

self_check 5 个字段都必须非空；如果正文里漏了任何一个锚点，请回去补上再输出。
`;

// 拼接禁用词 / 规避词规则。block 全量 + 当前命中的 warn。
function buildCardSchemaPrompt(opts: { blockWords: string[]; warnWords: string[] }): string {
  const { blockWords, warnWords } = opts;
  let extra = '';
  if (blockWords.length) {
    extra += `\n\n## 违禁词规则（强约束，违反视为生成失败）\n`
      + `以下词**严禁**出现在 title / cards / body / tags 的任何位置（《广告法》极限词 / 医疗功效 / 金融诱导 / 平台封杀词）：\n`
      + `${blockWords.join('、')}\n`
      + `请在写作时主动替换为合法同义词，例："最好"→"很棒"、"第一"→"靠前"、"治疗"→"改善"、"100%"→"几乎全部"。`;
  }
  if (warnWords.length) {
    extra += `\n\n## 规避词（用户输入含有以下词，请替换说法避免小红书限流）\n`
      + `${warnWords.join('、')}\n`
      + `请用同义替换，例："加V"→"欢迎关注"、"爆款"→"热门"、"必买"→"值得看看"。`;
  }
  return CARD_SCHEMA_BASE + extra;
}

interface AIGenerateResult {
  title: string;
  cards: CardData[];
  body: string;
  tags: string[];
  skeleton?: Skeleton;
  selfCheck?: SelfCheck;
}

interface ResponsesAPIOutput {
  content: { text: string; type: string }[];
  role: string;
  type: string;
}

interface ResponsesAPIResult {
  status: string;
  output: ResponsesAPIOutput[];
  error: unknown;
}

type UserContentPart =
  | { type: 'input_text'; text: string }
  | { type: 'input_image'; image_url: string };

export async function callResponsesAPI(
  instructions: string,
  userMessage: string | UserContentPart[],
  opts?: { model?: string; effort?: string },
): Promise<string> {
  const apiKey = getApiKey();

  const res = await fetch(`${API_BASE}/responses`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: opts?.model || MODEL,
      instructions,
      input: [{ role: 'user', content: userMessage }],
      reasoning: { effort: opts?.effort || REASONING_EFFORT },
      store: !DISABLE_STORAGE,
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`API 请求失败 (${res.status}): ${body}`);
  }

  const data: ResponsesAPIResult = await res.json();

  if (data.error) {
    throw new Error(`API 错误: ${JSON.stringify(data.error)}`);
  }

  if (data.status !== 'completed') {
    throw new Error(`API 状态异常: ${data.status}`);
  }

  // Extract text from the output message
  const msg = data.output?.find(o => o.type === 'message' && o.role === 'assistant');
  if (!msg) throw new Error('AI 返回内容为空');

  const textContent = msg.content?.find(c => c.type === 'output_text');
  if (!textContent?.text) throw new Error('AI 返回文本为空');

  return textContent.text;
}

function sanitizeCard(card: { type: CardType; data: Record<string, unknown> }): void {
  switch (card.type) {
    case 'cover': {
      const d = card.data as Record<string, string>;
      d.badge = clampText(d.badge, 8);
      d.titleMain = clampText(d.titleMain, 10);
      d.titleAccent = clampText(d.titleAccent, 12);
      d.subtitle = clampText(d.subtitle, 22);
      break;
    }
    case 'list': {
      const d = card.data as { title?: string; items?: unknown[] };
      d.title = clampText(d.title || '', 12);
      if (d.items) d.items = clampItems(d.items, 10);
      break;
    }
    case 'content': {
      const d = card.data as { title?: string; paragraphs?: unknown[] };
      d.title = clampText(d.title || '', 12);
      if (d.paragraphs) d.paragraphs = clampItems(d.paragraphs, 8);
      break;
    }
    case 'comparison': {
      const d = card.data as Record<string, string>;
      d.title = clampText(d.title, 14);
      d.beforeText = clampText(d.beforeText, 80);
      d.afterText = clampText(d.afterText, 80);
      break;
    }
    case 'cta': {
      const d = card.data as { title?: string; steps?: unknown[] };
      d.title = clampText(d.title || '', 12);
      if (d.steps) d.steps = clampItems(d.steps, 6);
      break;
    }
  }
}

const VALID_SKELETONS: Skeleton[] = ['hpss-i', 'list', 'anti-tutorial', 'case-study'];

function parseAIResponse(text: string): AIGenerateResult {
  let jsonStr = text.trim();
  const jsonMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (jsonMatch) {
    jsonStr = jsonMatch[1].trim();
  }

  const parsed = JSON.parse(jsonStr);

  const cards: CardData[] = (parsed.cards || []).map((card: { type: CardType; data: Record<string, unknown> }) => {
    sanitizeCard(card);
    return {
      id: generateId(),
      type: card.type,
      data: card.data,
    };
  });

  // 解析 skeleton
  let skeleton: Skeleton | undefined;
  const rawSk = typeof parsed.skeleton === 'string' ? parsed.skeleton : parsed.self_check?.skeleton_used;
  if (typeof rawSk === 'string' && VALID_SKELETONS.includes(rawSk as Skeleton)) {
    skeleton = rawSk as Skeleton;
  }

  // 解析 self_check
  let selfCheck: SelfCheck | undefined;
  if (parsed.self_check && typeof parsed.self_check === 'object') {
    const sc = parsed.self_check as Record<string, unknown>;
    const pick = (k: string) => (typeof sc[k] === 'string' ? sc[k] as string : undefined);
    selfCheck = {
      timeAnchor: pick('time_anchor'),
      numberAnchor: pick('number_anchor'),
      brandAnchor: pick('brand_anchor'),
      selfMock: pick('self_mock'),
      skeletonUsed: skeleton,
    };
  }

  return {
    title: parsed.title || '新笔记',
    cards,
    body: parsed.body || '',
    tags: parsed.tags || ['#奇哥讲AI', '#AI提效'],
    skeleton,
    selfCheck,
  };
}

// 输入/输出双阶段违禁词检测 + critic 重写循环
async function runWithQualityGate(
  userText: string,
  buildUserMessage: (extraHints?: string) => string,
  opts: { skipCritic?: boolean; passingScore?: number; maxRewrites?: number } = {},
): Promise<AIGenerateResult & { critic?: CriticResult; retries: number }> {
  const dict = await getBannedDict();

  // 1. 输入前置检测
  const inputHits = detectBanned(userText, dict);
  const inputBlock = inputHits.filter(h => h.severity === 'block');
  if (inputBlock.length) throw new BannedWordsError('input', inputBlock);

  const warnWords = Array.from(new Set(inputHits.filter(h => h.severity === 'warn').map(h => h.word)));
  const blockWords = dict.allWords.filter(w => w.severity === 'block').map(w => w.word);
  const systemPrompt = buildCardSchemaPrompt({ blockWords, warnWords });

  const passingScore = opts.passingScore ?? Number(process.env.AI_CRITIC_PASS_SCORE ?? 80);
  const maxRewrites = opts.maxRewrites ?? Number(process.env.AI_CRITIC_MAX_RETRIES ?? 2);
  const criticEnabled = !opts.skipCritic && process.env.AI_CRITIC_ENABLED !== 'false';

  const criticLLM = (critPrompt: string, payload: string) =>
    callResponsesAPI(critPrompt, payload, { model: MODEL_CRITIC, effort: REASONING_EFFORT_CRITIC });

  let parsed: AIGenerateResult | null = null;
  let critic: CriticResult | undefined;
  let extraHints = '';
  let retries = 0;
  let lastOutputBlockWords: string[] = [];

  for (let attempt = 0; attempt <= maxRewrites; attempt++) {
    // 2. 调 LLM + 解析
    let text: string;
    try {
      text = await callResponsesAPI(systemPrompt, buildUserMessage(extraHints));
    } catch (e) {
      // LLM 调用失败：如果是首次尝试就抛出；若是重写阶段，沿用上一轮结果
      if (attempt === 0) throw e;
      break;
    }
    parsed = parseAIResponse(text);

    // 3. 输出二次校验（block 词）
    const outputCorpus = [
      parsed.title,
      parsed.body,
      ...(parsed.tags || []),
      ...parsed.cards.flatMap(c => flattenCardText(c)),
    ].join('\n');
    const outputBlockHits = detectBanned(outputCorpus, dict).filter(h => h.severity === 'block');
    lastOutputBlockWords = Array.from(new Set(outputBlockHits.map(h => h.word)));

    // 4. critic 打分（可选）
    if (criticEnabled) {
      const selfCheckFilled = parsed.selfCheck
        ? [parsed.selfCheck.timeAnchor, parsed.selfCheck.numberAnchor, parsed.selfCheck.brandAnchor, parsed.selfCheck.selfMock].filter(Boolean).length
        : 0;
      try {
        critic = await criticReview(
          { title: parsed.title, body: parsed.body, tags: parsed.tags, cards: parsed.cards, selfCheckFilled },
          criticLLM,
        );
      } catch {
        // critic 解析失败：允许通过，不阻塞主流程
        critic = undefined;
      }
    }

    const outputOk = outputBlockHits.length === 0;
    const criticOk = !criticEnabled || !critic || critic.totalScore >= passingScore;

    if (outputOk && criticOk) {
      retries = attempt;
      break;  // 通过
    }

    if (attempt === maxRewrites) {
      // 最后一轮仍未通过
      retries = attempt;
      if (!outputOk) {
        throw new BannedWordsError('output', outputBlockHits);
      }
      // critic 低分但 output 合规：放行，但带上 critic 结果
      break;
    }

    // 组装下一轮改写提示
    const hintParts: string[] = [];
    if (!outputOk) {
      hintParts.push(`上一轮输出命中违禁词：${lastOutputBlockWords.join('、')}。请完全去除这些词，用合法同义词替换。`);
    }
    if (critic && !criticOk) {
      hintParts.push(`上一轮 critic 评分 ${critic.totalScore}/100（目标 ≥${passingScore}）。`);
      if (critic.rewriteSuggestions.length) {
        hintParts.push(`改写建议：\n- ${critic.rewriteSuggestions.join('\n- ')}`);
      }
      if (critic.rulesFailed?.length) {
        hintParts.push(`未通过的规则：\n- ${critic.rulesFailed.join('\n- ')}`);
      }
    }
    extraHints = `\n\n## ⚠️ 本轮需要改写，请注意：\n${hintParts.join('\n\n')}`;
  }

  if (!parsed) throw new Error('AI 生成失败');
  return { ...parsed, critic, retries };
}

function flattenCardText(card: CardData): string[] {
  const out: string[] = [];
  const push = (v: unknown) => {
    if (typeof v === 'string') out.push(v);
    else if (Array.isArray(v)) v.forEach(push);
    else if (v && typeof v === 'object') Object.values(v as Record<string, unknown>).forEach(push);
  };
  push(card.data);
  return out;
}

const SKELETON_DESC: Record<Skeleton, string> = {
  'hpss-i': 'HPSS-I 钩子-痛点-故事-方案-互动（教程/方法论型）',
  'list': 'List 清单流（N 个 XX 型）',
  'anti-tutorial': 'Anti-Tutorial 避坑流（别再 XX 了 / 真相是 XX 型）',
  'case-study': 'Case Study 复盘流（我用 X 做了 Y，复盘 Z 个坑）',
};

function buildSkeletonHint(skeleton?: Skeleton): string {
  if (!skeleton) return '骨架：请根据主题在 4 种骨架中自选一个最合适的。';
  return `骨架：**必须使用 ${SKELETON_DESC[skeleton]}**（skeleton 字段必须填 "${skeleton}"）。`;
}

export async function generateFromTopic(
  topic: string,
  theme: ThemeId,
  cardCount: number = 5,
  skeleton?: Skeleton,
): Promise<AIGenerateResult & { critic?: CriticResult; retries: number }> {
  const themeLabel = THEME_LABELS[theme] || theme;

  return runWithQualityGate(
    topic,
    (extraHints = '') => `请为小红书创建一篇关于「${topic}」的图文笔记。

${buildSkeletonHint(skeleton)}

要求：
- 生成 ${cardCount} 张卡片（第1张 cover，最后一张 cta）
- 中间卡片按骨架建议组合 list/content/comparison
- 标题 9-15 字，含数字或反常识
- body 按主题深度 400-800 字自适应；严格遵守所有去 AI 味铁律（4 锚点 + 句长波动 + 禁用连接词）
- 标签含 #${BRAND.name} 和 #AI提效
- 视觉风格：${themeLabel}（${theme}）${extraHints}

请直接返回 JSON，不要其他说明文字，不要 markdown 代码块。`,
  );
}

export async function convertLongText(
  text: string,
  theme: ThemeId,
  skeleton?: Skeleton,
): Promise<AIGenerateResult & { critic?: CriticResult; retries: number }> {
  const themeLabel = THEME_LABELS[theme] || theme;

  return runWithQualityGate(
    text,
    (extraHints = '') => `请将以下长文转成小红书图文笔记。

${buildSkeletonHint(skeleton)}

要求：
- 提取核心观点，重写为小红书口语风，严格遵守去 AI 味铁律（4 锚点 / 句长波动 / 禁用连接词）
- 生成 5-7 张卡片（第1张 cover，最后一张 cta）
- body 400-800 字按主题深度自适应
- 视觉风格：${themeLabel}（${theme}）${extraHints}

原文内容：
---
${text}
---

请直接返回 JSON，不要其他说明文字，不要 markdown 代码块。`,
  );
}

export function isAIConfigured(): boolean {
  return !!(process.env.XHS_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN || process.env.OPENAI_API_KEY);
}

// ============== 截图识别指标 ==============

export interface OCRMetricsRow {
  title?: string;              // 识别到的笔记标题（用来匹配本地 post）
  publishedAt?: string;        // 识别到的发布时间（可能只有"MM-DD HH:mm"）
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

const OCR_PROMPT = `你是数据识别助手。用户会给你一张小红书「创作服务平台 → 笔记数据」截图，请识别表格中**每一行笔记**的所有可识别指标，返回严格 JSON。

## 识别字段映射
- 笔记基础信息 → title（笔记标题，如果有"发布于..."则提取 publishedAt，格式 YYYY-MM-DD HH:mm）
- 曝光 → impressions
- 观看 → views
- 封面点击率 → coverCtr（去掉 % 号，纯数字，例如 "16.70%" → 16.70）
- 点赞 → likes
- 评论 → comments
- 收藏 → saves
- 涨粉 → follows
- 分享 → shares
- 人均观看时长 → avgWatchSeconds（去掉 "s"，纯秒数）
- 弹幕：忽略

## 规则
- 单元格是 "-" 或空：**省略该字段**（不要填 0，也不要填 null）
- 单元格是 "0"：填 0
- 如果数字带 "w" 或 "k" 后缀：转换为整数（1.2w → 12000）
- 只识别"笔记数据"tab下的内容，忽略"直播场次数据"

## 输出
\`\`\`json
{ "rows": [{ "title": "...", "publishedAt": "2026-04-13 20:09", "impressions": 2, ... }, ...] }
\`\`\`

严格返回 JSON，不要 markdown 代码块外的文字说明。`;

export async function recognizeMetricsFromImage(
  imageDataUrl: string,   // data:image/png;base64,xxxx
): Promise<OCRMetricsRow[]> {
  const text = await callResponsesAPI(OCR_PROMPT, [
    { type: 'input_text', text: '请识别这张截图中每一行笔记的全部指标。' },
    { type: 'input_image', image_url: imageDataUrl },
  ]);

  let jsonStr = text.trim();
  const jsonMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (jsonMatch) jsonStr = jsonMatch[1].trim();
  if (!jsonStr.startsWith('{')) {
    const m = jsonStr.match(/\{[\s\S]*\}/);
    if (m) jsonStr = m[0];
  }

  const parsed = JSON.parse(jsonStr);
  const rows: unknown[] = Array.isArray(parsed.rows) ? parsed.rows : [];

  return rows.map((r) => {
    const row = r as Record<string, unknown>;
    const out: OCRMetricsRow = {};
    const numFields: (keyof OCRMetricsRow)[] = [
      'impressions', 'views', 'coverCtr', 'likes', 'comments',
      'saves', 'follows', 'shares', 'avgWatchSeconds',
    ];
    for (const k of numFields) {
      const v = row[k];
      if (typeof v === 'number' && !Number.isNaN(v)) {
        (out as Record<string, unknown>)[k] = v;
      }
    }
    if (typeof row.title === 'string') out.title = row.title;
    if (typeof row.publishedAt === 'string') out.publishedAt = row.publishedAt;
    return out;
  });
}

// ============== 下一期规划 ==============

export interface NextEpisodeProposal {
  topic: string;
  angle: string;
  buildsOn?: string;            // 参考/延续自哪篇 post id
  rationale: string;
  predictedStrength: '高' | '中' | '低';
  suggestedCardCount?: number;
  suggestedTheme?: ThemeId;
  points?: string[];
}

export interface NextEpisodeResult {
  analysis: {
    topPerformers: string[];
    underperformers: string[];
    patterns: string;
    audienceSignal: string;
  };
  proposals: NextEpisodeProposal[];
  searchUsed: boolean;
}

const NEXT_EPISODE_PROMPT = `你是"${BRAND.name}"账号的内容策略师。你的任务是结合**账号人设、历史发布数据表现、近期观察**，提出下一期的 3 个候选选题。

## 你会收到以下信息
1. 账号人设 JSON：定位/受众/语调/主打方向/雷区/阶段目标
2. 近期已发布笔记列表（**按 CES 倒序**，每篇含 id / title / skeleton / tags / metrics / ces / rank）
   - CES = 点赞×1 + 收藏×1 + 评论×4 + 转发×4 + 关注×8（小红书官方权重，反映真实吸引力）
   - rank=="TOP" 表示 Top 3 笔记，rank=="LOW" 表示 Bottom 3（需要归因的失败案例）
3. 作者本次输入（可能为空）：最近观察、素材、想讲的东西或约束

## 分析思路（重要）
- **必须优先参考 rank=="TOP" 笔记的选题角度、skeleton、标题句式**作为下一期的样板
- 分析 TOP 与 LOW 笔记的差异：是标题句式？骨架？话题方向？发布时间？
- CES 比原始阅读数可靠得多，不要只看 impressions
- 新提案里至少 1 条沿用 TOP 笔记的骨架或话题方向（"延续"）
- 结合人设的主打方向与雷区过滤
- 如开启搜索，可结合平台热点但**必须贴合账号定位**，不要追无关热点

## 输出要求（严格 JSON，不要 markdown 代码块）
{
  "analysis": {
    "topPerformers": ["post-xx"],
    "underperformers": ["post-xx"],
    "patterns": "用 1-2 句话概括共性规律",
    "audienceSignal": "用 1-2 句话概括受众关心什么"
  },
  "proposals": [
    {
      "topic": "选题标题方向（简短有力）",
      "angle": "切入角度与内容方向（2-3 句）",
      "buildsOn": "post-xx（可选，如果是延续某篇）",
      "rationale": "为什么推荐这个选题——要具体引用历史数据或观察",
      "predictedStrength": "高" | "中" | "低",
      "suggestedCardCount": 5-7,
      "suggestedTheme": "warm-minimal | dark-tech | ...（从已有主题中选）",
      "points": ["核心要点1", "核心要点2", "核心要点3"]
    }
  ]
}

必须返回**恰好 3 个** proposals。返回纯 JSON，不要解释、不要 markdown。`;

function compactPostForMemory(p: PostData, ces?: number, rank?: 'TOP' | 'LOW' | null) {
  return {
    id: p.id,
    title: p.title,
    skeleton: p.skeleton,
    tags: p.tags,
    theme: p.theme,
    publishedAt: p.publishedAt,
    metrics: p.metrics,
    ces,
    rank,                 // ★TOP / ↓LOW / null
    postNotes: p.postNotes,
  };
}

export async function planNextEpisode(opts: {
  account: AccountProfile;
  recentPosts: PostData[];
  userInput?: string;
  useSearch?: boolean;
}): Promise<NextEpisodeResult> {
  const { account, recentPosts, userInput, useSearch } = opts;

  // 只喂已发布且有指标的笔记，限制在最近 20 篇；**按 CES 倒序**
  const published = recentPosts.filter(p => p.status === 'published');
  const withCES = published.map(p => ({ p, ces: computeCES(p.metrics) }));
  withCES.sort((a, b) => b.ces - a.ces);

  const top3Ids = new Set(withCES.slice(0, 3).map(x => x.p.id));
  const bottom3Ids = new Set(withCES.slice(-3).map(x => x.p.id));

  const memory = withCES.slice(0, 20).map(({ p, ces }) => {
    const rank: 'TOP' | 'LOW' | null = top3Ids.has(p.id) ? 'TOP' : (bottom3Ids.has(p.id) && published.length > 3 ? 'LOW' : null);
    return compactPostForMemory(p, ces, rank);
  });

  const userMessage = `# 账号人设
\`\`\`json
${JSON.stringify(account, null, 2)}
\`\`\`

# 近期已发布笔记（${memory.length} 篇，已按 CES 倒序）
\`\`\`json
${JSON.stringify(memory, null, 2)}
\`\`\`

# 作者本次输入
${userInput?.trim() || '（无）'}

请按输出格式返回 3 个候选选题。`;

  const tools = useSearch ? [{ type: 'web_search_preview' }] : undefined;

  let result;
  try {
    result = await callChatAPI(
      NEXT_EPISODE_PROMPT,
      [{ role: 'user', content: userMessage }],
      tools,
    );
  } catch (err) {
    // 搜索失败降级
    if (useSearch) {
      result = await callChatAPI(NEXT_EPISODE_PROMPT, [{ role: 'user', content: userMessage }]);
      result.searchUsed = false;
    } else {
      throw err;
    }
  }

  const parsed = parseNextEpisodeResponse(result.text);
  return { ...parsed, searchUsed: result.searchUsed };
}

function parseNextEpisodeResponse(text: string): Omit<NextEpisodeResult, 'searchUsed'> {
  let jsonStr = text.trim();
  const jsonMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (jsonMatch) jsonStr = jsonMatch[1].trim();

  // 兜底：直接抓第一个 { ... } 对
  if (!jsonStr.startsWith('{')) {
    const m = jsonStr.match(/\{[\s\S]*\}/);
    if (m) jsonStr = m[0];
  }

  const parsed = JSON.parse(jsonStr);

  const analysis = parsed.analysis || {};
  const proposals = Array.isArray(parsed.proposals) ? parsed.proposals.slice(0, 3) : [];

  return {
    analysis: {
      topPerformers: Array.isArray(analysis.topPerformers) ? analysis.topPerformers : [],
      underperformers: Array.isArray(analysis.underperformers) ? analysis.underperformers : [],
      patterns: String(analysis.patterns || ''),
      audienceSignal: String(analysis.audienceSignal || ''),
    },
    proposals: proposals.map((p: Record<string, unknown>) => ({
      topic: String(p.topic || ''),
      angle: String(p.angle || ''),
      buildsOn: p.buildsOn ? String(p.buildsOn) : undefined,
      rationale: String(p.rationale || ''),
      predictedStrength: (p.predictedStrength === '高' || p.predictedStrength === '中' || p.predictedStrength === '低')
        ? p.predictedStrength as '高' | '中' | '低'
        : '中',
      suggestedCardCount: typeof p.suggestedCardCount === 'number' ? p.suggestedCardCount : 5,
      suggestedTheme: typeof p.suggestedTheme === 'string' ? p.suggestedTheme as ThemeId : undefined,
      points: Array.isArray(p.points) ? p.points.map(String) : [],
    })),
  };
}

// Multi-turn chat with optional web search
export async function callChatAPI(
  instructions: string,
  messages: Array<{ role: 'user' | 'assistant'; content: string }>,
  tools?: Array<{ type: string }>,
): Promise<{ text: string; searchUsed: boolean }> {
  const apiKey = getApiKey();

  const body: Record<string, unknown> = {
    model: MODEL,
    instructions,
    input: messages.map(m => ({ role: m.role, content: m.content })),
    reasoning: { effort: REASONING_EFFORT },
    store: !DISABLE_STORAGE,
  };
  if (tools && tools.length > 0) {
    body.tools = tools;
  }

  const res = await fetch(`${API_BASE}/responses`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`API 请求失败 (${res.status}): ${errText}`);
  }

  const data: ResponsesAPIResult = await res.json();

  if (data.error) {
    throw new Error(`API 错误: ${JSON.stringify(data.error)}`);
  }

  if (data.status !== 'completed') {
    throw new Error(`API 状态异常: ${data.status}`);
  }

  const msg = data.output?.find(o => o.type === 'message' && o.role === 'assistant');
  if (!msg) throw new Error('AI 返回内容为空');

  const textContent = msg.content?.find(c => c.type === 'output_text');
  if (!textContent?.text) throw new Error('AI 返回文本为空');

  const searchUsed = data.output?.some(o => (o as unknown as { type: string }).type === 'web_search_call') || false;

  return { text: textContent.text, searchUsed };
}
