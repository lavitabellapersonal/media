import { CardData, CardType, ThemeId, ListCardData, ContentCardData, CTACardData, CoverCardData, AccountProfile, PostData, Skeleton, SelfCheck } from './types';
import { BRAND, THEME_LABELS } from './templates';
import { clampItems, clampText } from './card-utils';
import { getBannedDict, detectBanned, BannedWordsError } from './banned-words';
import { criticReview } from './critic';
import { CriticResult } from './types';
import { computeCES } from './metrics';

// 2026-05-29 rev2.1 · 正文/critic 统一到设计基准 gpt-5.5(curl 实测 /responses 端点 200 工作)
// 对齐 runner 的 AGENT_LLM_MODEL · gpt-5.4 已弃用(单次 122s),5.5 快(~3-9s)同时也是提速
export const MODEL = process.env.AGENT_LLM_MODEL || 'gpt-5.5';
export const MODEL_CRITIC = process.env.CRITIC_MODEL || process.env.AGENT_LLM_MODEL || 'gpt-5.5';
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

// 2026-05-25 hotfix H1 · 多账号化:
// CARD_SCHEMA_BASE 原本编译时把「奇哥讲AI」拼死 → 不支持其他用户账号
// 改成 function 接 accountName/slogan(默认 fallback 到全局 BRAND)
function buildCardSchemaBase(accountName?: string, accountSlogan?: string): string {
  const name = accountName || BRAND.name;
  const handle = accountName ? `@${accountName}` : BRAND.handle;
  const slogan = accountSlogan || BRAND.slogan;
  return `
你是账号 ${name}（${handle}）的内容作者。
账号 Slogan：${slogan}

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

- **开头方式 · 参考上面真实样本的多样性**(2026-05-20 v10 softer · 删 v9 死板 6 选 1)
  样本里展示了多种开头：反差吐槽 / 痛点疑问 / 数字钩子 / 直接动作 / 共鸣金句 / 场景叙事
  自己选最贴主题的 · 不要每次都用「反差吐槽」或「场景叙事」(v9 八成都用这两种 · 显假)

- **3-5 个具体细节即可**(2026-05-20 v10 softer · 删 v9 「必须 5 件套」)
  正文里要有几个让读者觉得"这是真人写的"的具体细节 · 任意组合:
  · 具体时间(「上周三」「跨年那周」「凌晨改稿」)
  · 具体数字(「47 分钟」「¥39」「2 次」)
  · 具体设备/地点/工具(笔记本/iPad/钉钉/Notion/出差酒店 ...)
  · 翻车/自嘲细节(「忘了存版本」「点错按钮」)
  · 口语化语气词(真的/悟了/破防了/给跪了/我服了/绷不住)
  · 具体动作或对话引用(「老板冲过来说...」)
  · 五感描写(「手都凉了」「脸都热了」)

  **不要凑齐 5 类强制工整** · 真人写作不会每篇都齐 · 有 3-5 个真实细节自然嵌入即可
  **不要重复用同一个时间/工具组合** · 同篇内细节要分散到 2-3 个段落 · 别全堆开头

- **不要用这些「已用烂的固定组合」**(参考样本看真人怎么避开):
  - ❌ 「上周二/上周三 + 公司工位 + MacBook/联想笔记本 + 午饭前后」(v9 八成都长这样)
  - ❌ 「试了 N 次,第 X 版才...」(v9 高频三段式)
  - ❌ 「这里有 3 个坑,一个坑是... 第二个坑是...」(v9 模板)
  - ❌ 「我现在反着来」(v9 高频)

- **句长节奏**(看样本):每篇要有几句明显短的(≤ 8 字)做节奏锚点 · 也允许长句 · 不要每句都齐整
- **禁用机械过渡词**（整篇正文里每类最多出现 1 次）：首先 / 其次 / 再者 / 综上所述 / 总而言之 / 此外 / 另外 / 由此可见 / 总的来说 / 总之 / 因此 / 所以 / 然而
- **禁用 AI 八股黑话**：赋能 / 沉淀 / 闭环 / 抓手 / 心智 / 颗粒度 / 对齐 / 拉齐 / 复用 / 打法 / 底层逻辑 / 方法论 / 生态位
- **禁用极限词**：最 / 最佳 / 最好 / 第一 / 首个 / 独家 / 唯一 / 顶级 / 100% / 绝对 / 万能 / 永久 / 神级 / 天花板
- **禁用平台诱导短语**：不能出现「求关注 / 关注我 / 求点赞 / 点赞收藏 / 点赞关注 / 点个赞 / 双击屏幕 / 扣1 / 评论区扣 / 一键三连 / 加我微信 / 私信我」等明确诱导短语（单字的「点赞 / 收藏」在自然语境下可用，如"这方法值得收藏"）
- **禁用引流词**：微信 / 公众号 / 抖音 / 淘宝 / QQ / 外链 / 链接 / 二维码
- **禁止营销导流 / 导购**（小红书判「交易导流」会警告/限流）：不替具体供应商/商家/品牌站台做「推荐选谁 / 选哪家 / 找我签」、不做露骨比价导购、不引导站外交易或留联系方式；要写就写「怎么判断 / 避坑经验 / 方法论」，不写「采购建议 / 带货」
- **emoji 总数 ≤ 2-3 个**（2026-06-02 收紧 · 非必要不用，优先纯文字）；段首偶尔可用 1 个 emoji 锚点（💡 灵感 / ❗ 提醒 / ✅ 步骤 / 🔥 重点 / 👉 行动 / 🤔 思考），但别堆砌，emoji 多了既 AI 味重、导出记事本也易显示成方块
- **段落 ≤ 5 行**，总段数 5-8 段，段间留空行
- **结尾要有自然的互动感**(2026-05-20 v10 softer · 删 v9 「4 类必选」)
  参考上面样本怎么结尾 · 互动方式多样:
  · 可以**问个具体问题**邀评论(但别都用「你那边...?评论区聊」)
  · 可以**指明转发对象**(「转给同样在帮老板写信的兄弟姐妹 🫠」)
  · 可以**承诺连载**(「下期出 HR 视角避雷版」)
  · 可以**给可复制模板**让读者收藏
  · 可以**没有明显钩子直接收尾**(只要有真实感 · 像样本里那种 · 不必硬塞)
  · 关键是**自然** · 不是模板填空

- **结尾禁止**「希望对你有帮助」「希望能帮到你」「总之」「综上」「记得点赞收藏关注」等空泛套话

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
- title ≤ 12 字；beforeText/afterText 各 ≤ 80 字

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
    "time_anchor": "正文里具体时间原文(可选 · 没用到就空字符串)",
    "number_anchor": "正文里具体数字原文(可选)",
    "brand_anchor": "正文里具体设备/品牌/地点原文(可选)",
    "self_mock": "正文里翻车/自嘲片段原文(可选)",
    "casual_word": "正文里口语化语气词原文(可选)",
    "ending_hook_type": "收藏型|评论型|转发型|关注型|自然收尾(若无明显钩子) 中的一种",
    "ending_excerpt": "结尾原文(最后 30-50 字)",
    "self_reflection": "2026-05-20 v10 新加 · 你觉得这篇哪里写得真实自然 · 哪里可能还是有点 AI 味?(1-2 句给 critic 看 · 不影响读者)",
    "skeleton_used": "hpss-i | list | anti-tutorial | case-study"
  }
}

2026-05-20 v10 softer · self_check 字段都改成 optional · 不要为了凑齐 5 锚点硬塞.
重点是「读起来真不像 AI 写的」 · 不是「字段全填」.
有些篇可能 5 锚点只用 3 个 · 但情绪起伏自然 · 句长节奏好 · 那也是好的笔记.
`;
}

// 拼接禁用词 / 规避词规则。block 全量 + 当前命中的 warn。
// 2026-05-25 hotfix H1 · 加 accountName/slogan 透传给 CARD_SCHEMA_BASE
function buildCardSchemaPrompt(opts: {
  blockWords: string[];
  warnWords: string[];
  accountName?: string;
  accountSlogan?: string;
}): string {
  const { blockWords, warnWords, accountName, accountSlogan } = opts;
  const base = buildCardSchemaBase(accountName, accountSlogan);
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
  return base + extra;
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
  opts?: { model?: string; effort?: string; temperature?: number },
): Promise<string> {
  const apiKey = getApiKey();

  // 2026-05-16 v1 · 主生成默认 0.85 鼓励多样化输出(去套路化 plan)
  // 评分 / critic 类调用方应该显式传 0.3 保稳;env AI_TEMPERATURE 可全局覆盖
  const temperature =
    opts?.temperature ?? Number(process.env.AI_TEMPERATURE ?? 0.85);

  // 2026-05-29 rev2.2 · retry/退避(429/503/5xx + 网络错误)· GigaCoder 偶发 503"no available account"韧性
  const reqBody = JSON.stringify({
    model: opts?.model || MODEL,
    instructions,
    input: [{ role: 'user', content: userMessage }],
    reasoning: { effort: opts?.effort || REASONING_EFFORT },
    temperature,
    store: !DISABLE_STORAGE,
  });
  const MAX_ATTEMPT = 3;
  let res: Response | null = null;
  for (let attempt = 0; attempt < MAX_ATTEMPT; attempt++) {
    try {
      res = await fetch(`${API_BASE}/responses`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: reqBody,
      });
    } catch (netErr) {
      // 网络错误 · 退避重试
      if (attempt < MAX_ATTEMPT - 1) {
        await new Promise((r) => setTimeout(r, 500 * 2 ** attempt + Math.random() * 300));
        continue;
      }
      throw netErr;
    }
    // 429 限流 / 5xx 服务端错误 → 指数退避重试;其他状态(含 4xx)直接出循环
    if ((res.status === 429 || res.status >= 500) && attempt < MAX_ATTEMPT - 1) {
      await new Promise((r) => setTimeout(r, 500 * 2 ** attempt + Math.random() * 300));
      continue;
    }
    break;
  }

  if (!res) throw new Error('API 无响应(重试耗尽)');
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

  // 解析 self_check(v9 P0.3/P0.5 加 5 件套第 5 个 + 4 类钩子 · v10 softer 加 selfReflection + 'natural')
  let selfCheck: SelfCheck | undefined;
  if (parsed.self_check && typeof parsed.self_check === 'object') {
    const sc = parsed.self_check as Record<string, unknown>;
    const pick = (k: string) => (typeof sc[k] === 'string' ? sc[k] as string : undefined);
    const endingType = pick('ending_hook_type');
    const validEndingTypes: SelfCheck['endingHookType'][] = ['collect', 'comment', 'forward', 'follow', 'natural'];
    // 兼容中文(收藏型/评论型/转发型/关注型/自然收尾) + 英文枚举值
    let normalizedEnding: SelfCheck['endingHookType'] | undefined;
    if (endingType) {
      if (validEndingTypes.includes(endingType as never)) {
        normalizedEnding = endingType as SelfCheck['endingHookType'];
      } else if (endingType.includes('收藏')) normalizedEnding = 'collect';
      else if (endingType.includes('评论')) normalizedEnding = 'comment';
      else if (endingType.includes('转发')) normalizedEnding = 'forward';
      else if (endingType.includes('关注')) normalizedEnding = 'follow';
      else if (endingType.includes('自然') || endingType.includes('无明显')) normalizedEnding = 'natural';
    }
    selfCheck = {
      timeAnchor: pick('time_anchor'),
      numberAnchor: pick('number_anchor'),
      brandAnchor: pick('brand_anchor'),
      selfMock: pick('self_mock'),
      casualWord: pick('casual_word'),
      endingHookType: normalizedEnding,
      endingExcerpt: pick('ending_excerpt'),
      selfReflection: pick('self_reflection'),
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
  opts: {
    skipCritic?: boolean;
    passingScore?: number;
    maxRewrites?: number;
    /// 2026-05-16:近期已发开头(150 字),给 critic.scoreDiversity 用
    recentBodies?: string[];
  } = {},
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
    // critic 评分要稳定 · 不跟主生成同温度
    callResponsesAPI(critPrompt, payload, { model: MODEL_CRITIC, effort: REASONING_EFFORT_CRITIC, temperature: 0.3 });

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
          {
            title: parsed.title,
            body: parsed.body,
            tags: parsed.tags,
            cards: parsed.cards,
            selfCheckFilled,
            recentBodies: opts.recentBodies,
          },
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
  /// 2026-05-16 v1:近 5 篇 published 的 body 前 100 字
  /// 注入 prompt 让 LLM 看到自己"老套路库",主动避免复用具体词组/句式/锚点组合
  recentOpenings?: string[],
  /// 2026-05-20 v10 P0.1 · 真实人写样本 few-shot(2-3 篇 · 拼到 system prompt 最前面)
  /// 用 lib/human-samples.ts:formatSamplesAsFewShot 输出的 markdown 段落
  humanSamplesBlock?: string,
  /// 2026-05-22 v11 P0.B · 账号历史 Top5/Bottom5 反灌(lib/account-history.ts:formatHistoryAsPrompt)
  /// 让 LLM 看自家账号过去成功 / 失败的笔记 · 学成功模式 / 避免失败模式
  historyBlock?: string,
  /// 2026-05-22 v11 P0.B · 赛道差异化模块(lib/vertical-module.ts:formatVerticalAsPrompt)
  /// 让 LLM 按 knowledge_ai / beauty / fitness / ... 8 赛道差异化生成 · 含必含元素 / 死亡词
  verticalBlock?: string,
): Promise<AIGenerateResult & { critic?: CriticResult; retries: number }> {
  const themeLabel = THEME_LABELS[theme] || theme;

  // 2026-05-22 v11 P0.B · 注入顺序:vertical(定调) → history(看自家成功/失败) → humanSamples(学节奏)
  // 这样 LLM 先知道赛道规则 · 再看自家历史模式 · 最后学样本节奏
  const verticalSection = verticalBlock ? `${verticalBlock}\n\n---\n\n` : '';
  const historySection = historyBlock ? `${historyBlock}\n\n---\n\n` : '';
  const samplesSection = humanSamplesBlock ? `${humanSamplesBlock}\n\n---\n\n` : '';

  return runWithQualityGate(
    topic,
    (extraHints = '') => `${verticalSection}${historySection}${samplesSection}请为小红书创建一篇关于「${topic}」的图文笔记。

${buildSkeletonHint(skeleton)}
${buildRecentOpeningsHint(recentOpenings)}


要求：
- 生成 ${cardCount} 张卡片（第1张 cover，最后一张 cta）
- 中间卡片按骨架建议组合 list/content/comparison
- 标题 9-15 字，含数字或反常识${verticalBlock ? '；**严格按上面赛道模块的「标题偏好 + 死亡词」**' : ''}
- body 按主题深度 400-800 字自适应${humanSamplesBlock ? '；**重点学上面样本的不规则节奏(段落长度波动 / 句长混合 / 情绪起伏 / 网络流行语自然穿插)**' : '；严格遵守所有去 AI 味铁律（4 锚点 + 句长波动 + 禁用连接词）'}${historyBlock ? '\n- **参考 Top 笔记成功模式**(钩子结构 / 数字密度 / 互动钩子)· **避免 Bottom 笔记的标题模式 / 钩子模式**' : ''}${verticalBlock ? '\n- 严格遵守赛道模块的「必含元素 / 调性 / 死亡词」' : ''}
- 标签含 #${BRAND.name} 和 #AI提效
- 视觉风格：${themeLabel}（${theme}）${extraHints}

请直接返回 JSON，不要其他说明文字，不要 markdown 代码块。`,
    { recentBodies: recentOpenings },
  );
}

/// 把近期已发开头列表拼成 prompt 段(2026-05-16 去套路化 v1)
/// 让 LLM 看到自己"老套路库"+ 明确要求不要复用
function buildRecentOpeningsHint(recentOpenings?: string[]): string {
  if (!recentOpenings || recentOpenings.length === 0) return '';
  const list = recentOpenings
    .slice(0, 5)
    .map((s, i) => `${i + 1}. ${s.replace(/\n/g, ' ').trim().slice(0, 100)}${s.length > 100 ? '…' : ''}`)
    .join('\n');
  return `
## 近期已发布的开头(${recentOpenings.length} 篇 · 严格避免)
${list}

**规则**:
- 不要复用上面任何一篇的**具体词组**(如「11 点」「MacBook」「飞书」之类具体设备/时间/品牌名,本次换其他的)
- 不要复用相同的**句式结构**(如"在 X 时候,我在 Y 地方,用 Z 工具做了 W")
- 不要复用相同的**开头方式**(如果上面已经用过"反差吐槽"开头,本次抽其他 5 种模式之一)
`;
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
  /** 2026-05-23 v11 · 视角维度(7 选 1)· 强制差异化避免「换工具不换魂」窄选题 */
  angle_category?:
    | 'tool_realworld'        // 🛠 工具实战
    | 'story_reflection'      // 📖 复盘故事
    | 'methodology'           // 🧠 方法论 / 框架
    | 'industry_observation'  // 📊 行业观察 / 评论
    | 'comparison'            // 🆚 横向对比 / 评测
    | 'counter_consensus'     // ⚠️ 反共识 / 警示
    | 'qa_interactive';       // 💬 真实问答 / 互动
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
- **TOP 笔记是参考样板** — 学它的钩子结构 / 句式 / 数字感,但**不抄主题**
- 分析 TOP 与 LOW 笔记的差异:是标题句式?骨架?话题方向?发布时间?
- CES 比原始阅读数可靠得多,不要只看 impressions
- 至少 1 条沿用 TOP 的「钩子结构」(数字反差 / 第一人称翻车 / 具体场景),但**主题/角度必须新**(不抄 TOP 已发过的工具/场景)
- 结合人设的主打方向与雷区过滤
- 如开启搜索,可结合平台热点但**必须贴合账号定位**,不要追无关热点

## ★ 视角(angle)差异化硬约束(2026-05-23 v11)

3 个候选之间必须用**不同视角**(不能全是「工具实战」)。7 种视角任选 3:

1. 🛠 **工具实战**:「我用 X 做了 Y」第一人称 + 工具教操作
2. 📖 **复盘故事**:弱工具 · 情绪/教训为主 · case-study skeleton
3. 🧠 **方法论 / 框架**:脱离具体工具 · 讲底层原理 · hpss-i skeleton
4. 📊 **行业观察 / 评论**:数据 + 观点 · 谈趋势不教用法
5. 🆚 **横向对比 / 评测**:多对象 · 教「选哪个」而不是「怎么用」
6. ⚠️ **反共识 / 警示**:「别再 X 了」「大家都说 X · 其实 Y」· anti-tutorial
7. 💬 **真实问答 / 互动**:Q&A 结构 · 天然引发评论

**3 个候选不允许 2 个或以上是同一种视角**(账号 niche 窄时这条尤其重要 · 防止"换工具不换魂"的窄选题陷阱)。

每条 proposal 必须额外输出「angle_category」字段标明视角(取上面 7 个之一)。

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
      "angle_category": "tool_realworld",
      "angle": "切入角度与内容方向（2-3 句）",
      "buildsOn": "post-xx（可选，如果是延续某篇）",
      "rationale": "为什么推荐这个选题——要具体引用历史数据或观察",
      "predictedStrength": "高",
      "suggestedCardCount": 5,
      "suggestedTheme": "warm-minimal",
      "points": ["核心要点1", "核心要点2", "核心要点3"]
    }
  ]
}

⚠️ **angle_category 字段必填且必须是这 7 个英文 key 之一**(不要写中文 emoji,只写 key):
  - "tool_realworld"        (🛠 工具实战 · 第一人称用 X 做 Y)
  - "story_reflection"      (📖 复盘故事 · 弱工具 · 情绪/教训)
  - "methodology"           (🧠 方法论 · 脱离工具 · 讲底层原理)
  - "industry_observation"  (📊 行业观察 / 评论 · 数据 + 观点)
  - "comparison"            (🆚 横向对比 · 多对象评测)
  - "counter_consensus"     (⚠️ 反共识 / 警示 · 「别再 X 了」)
  - "qa_interactive"        (💬 问答 / 互动 · Q&A 结构)

必须返回**恰好 3 个** proposals · **3 个 proposal 的 angle_category 之间至少不同 2 种**(强制视角差异化 · 防止 3 个都是 tool_realworld 工具实战)。返回纯 JSON,不要解释,不要 markdown。`;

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
    proposals: proposals.map((p: Record<string, unknown>) => {
      // 2026-05-23 v11 · 取 angle_category(7 选 1)
      const ANGLE_KEYS = [
        'tool_realworld',
        'story_reflection',
        'methodology',
        'industry_observation',
        'comparison',
        'counter_consensus',
        'qa_interactive',
      ] as const;
      type AngleCategory = (typeof ANGLE_KEYS)[number];
      const rawAngle = typeof p.angle_category === 'string' ? p.angle_category : undefined;
      const angleCategory: AngleCategory | undefined =
        rawAngle && (ANGLE_KEYS as readonly string[]).includes(rawAngle)
          ? (rawAngle as AngleCategory)
          : undefined;

      return {
        topic: String(p.topic || ''),
        angle: String(p.angle || ''),
        angle_category: angleCategory,
        buildsOn: p.buildsOn ? String(p.buildsOn) : undefined,
        rationale: String(p.rationale || ''),
        predictedStrength: (p.predictedStrength === '高' || p.predictedStrength === '中' || p.predictedStrength === '低')
          ? p.predictedStrength as '高' | '中' | '低'
          : '中',
        suggestedCardCount: typeof p.suggestedCardCount === 'number' ? p.suggestedCardCount : 5,
        suggestedTheme: typeof p.suggestedTheme === 'string' ? p.suggestedTheme as ThemeId : undefined,
        points: Array.isArray(p.points) ? p.points.map(String) : [],
      };
    }),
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
