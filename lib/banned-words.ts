// 小红书违禁词默认词典 + 类型定义
// block = 服务端拒绝生成；warn = 不拦，但提示 + 写进 prompt 让 AI 避开

export type Severity = 'block' | 'warn';

export interface BannedCategory {
  id: string;
  label: string;
  severity: Severity;          // 分类默认严重度（每个词可在用户覆盖层单独调）
  description: string;
  words: string[];
}

export interface BannedMatch {
  word: string;
  category: string;            // category id
  severity: Severity;
  index: number;               // 在原文中首次出现的位置
}

// 用户覆盖层（存 data/banned-words.json）
export interface UserDictOverride {
  disabledWords: string[];                          // 被用户禁用的词（不检测）
  severityOverrides: Record<string, Severity>;      // word → severity
  customWords: { word: string; severity: Severity }[];  // 用户自定义词
}

// 运行时合并后的词典（给 detectBanned / prompt 用）
export interface BannedDict {
  categories: BannedCategory[];                     // 默认分类 + custom 虚拟分类
  allWords: { word: string; category: string; severity: Severity }[];  // 已应用 override/disable
}

export const DEFAULT_CATEGORIES: BannedCategory[] = [
  {
    id: 'absolute',
    label: '极限词（广告法）',
    severity: 'block',
    description: '《广告法》第九条禁用，轻则限流重则封号',
    // 注意：单字「最」不加入（会误判「最近」「最后」），只拦"最+X"组合词
    words: [
      '最佳', '最好', '最高', '最低', '最大', '最小', '最先进', '最强',
      '第一', '首个', '首选', '首发', '独家', '唯一', '顶级', '顶尖', '冠军',
      '国家级', '世界级', '全球级', '宇宙级',
      '100%', '绝对', '万能', '永久', '神级', '天花板',
      '史无前例', '空前绝后', '全网最低', '全网最便宜', '全网最火', '全网最好', '全网最强',
      '一流', '绝无仅有', '无敌',
    ],
  },
  {
    id: 'medical',
    label: '医疗功效',
    severity: 'block',
    description: '美妆/保健/食品类尤其敏感，强烈限流',
    words: [
      '治疗', '治愈', '根治', '特效', '疗效',
      '抗癌', '消炎', '杀菌', '去除', '彻底',
      '包治', '预防', '药用', '药效', '药到病除',
    ],
  },
  {
    id: 'finance',
    label: '金融诱导',
    severity: 'block',
    description: '虚假收益承诺，平台严打',
    words: [
      '包赚', '稳赚', '暴富', '秒赚', '躺赚',
      '保本', '零风险', '翻倍收益', '一夜暴富',
    ],
  },
  {
    id: 'divert',
    label: '引流 / 竞品平台（会被降权）',
    severity: 'warn',
    description: '三类：(1) 明确引流词「加微信/加V/私我」(2) 竞品平台名「抖音/淘宝/B站」(3) 交易导流「私下找我/找我签/报价私聊」(2026-06-02 补，小红书会判「违规交易导流」)。都放 warn：常用词可能合法（如"我朋友从淘宝买的"），由 AI/用户收到信号再决定',
    words: [
      // 明确引流暗语（刻意躲检测的缩写）
      '加V', '加微', 'vx', 'dy', 'wx',
      // 引流行为
      '加我微信', '加微信', '微信搜', '扫码加', '扫二维码加',
      // 平台外链/联系方式
      '外链', '联系方式', 'QQ号', '微信号',
      // 平台名（竞品 → 降权）
      '微信', '公众号', 'QQ',
      '抖音', '快手', 'B站',
      '淘宝', '天猫', '闲鱼', '咸鱼', '京东', '拼多多',
      // 通用引流词
      'APP下载', '二维码', '点击链接',
      // 交易导流(2026-06-02 · 软提醒 · 补「违规交易导流」盲区 · 均 warn 不 block 避免误拦)
      '私下', '私下联系', '私下交易', '私聊详谈', '找我签', '找我聊', '帮你对接',
      '需要的找我', '有需要私', '想要的私', '价格私聊', '报价私', '推荐你找', '对接资源',
    ],
  },
  {
    id: 'induction',
    label: '诱导互动短语（平台严打）',
    severity: 'block',
    description: '只拦明确的诱导短语（求点赞/关注我/扣1 等），不拦单字「点赞 / 收藏 / 关注」——这些在正文里是自然用词',
    words: [
      // 求字头
      '求关注', '求点赞', '求收藏', '求转发', '求一键三连',
      // 「XX 我」系列（指向性强）
      '关注我', '私信我', '私聊我', '加我微信',
      // 连词组合（诱导意图明确）
      '点赞收藏', '点赞关注', '收藏关注', '点赞转发', '点赞+收藏', '点赞加收藏',
      // 动作诱导
      '点个赞', '点个关注', '双击屏幕', '一键三连',
      // 数字暗语（平台重点扫描）
      '扣1', '扣666', '评论1', '评论区扣', '评论区见1',
      // 其他口头禅
      '走一波', '一键三连走起',
    ],
  },
  {
    id: 'ai_jargon',
    label: 'AI 黑话（显 AI 味，不限流）',
    severity: 'warn',
    description: '典型 AI 生成的职场套话。用了会让读者一眼识破，但不会被平台限流——纯质感问题',
    words: [
      '赋能', '沉淀', '闭环', '抓手', '心智', '颗粒度',
      '对齐', '拉齐', '复用', '打法', '底层逻辑',
      '方法论', '生态位', '链路', '耦合', '解耦', '纵深',
    ],
  },
  {
    id: 'transition',
    label: '机械过渡词',
    severity: 'warn',
    description: '连接词密度高 = AI 味的核心信号，每段最多保留 1 个',
    words: [
      '首先', '其次', '再者', '综上所述', '总而言之',
      '此外', '另外', '值得注意的是', '不难看出',
      '由此可见', '众所周知', '总的来说', '总之',
    ],
  },
  {
    id: 'mysticism',
    label: '玄学迷信',
    severity: 'block',
    description: '平台禁止传播迷信内容',
    words: [
      '算命', '保佑', '化解小人', '玉皇大帝', '如来',
      '符咒', '开光', '转运', '辟邪',
    ],
  },
  {
    id: 'profanity',
    label: '辱骂不文明',
    severity: 'block',
    description: '平台社区规范禁止',
    words: [
      '傻X', '傻逼', '绿茶婊', '撕X', '装X',
      'nmsl', 'cnm', 'cnmb', '滚蛋',
    ],
  },
  {
    id: 'marketing',
    label: '夸张营销',
    severity: 'warn',
    description: '算法限流（不违法，但易被判定为低质营销）',
    words: [
      '爆款', '必入', '必买', '完爆', '屠榜',
      '人人必入', '全网疯抢', '抢疯了',
    ],
  },
];

export const EMPTY_OVERRIDE: UserDictOverride = {
  disabledWords: [],
  severityOverrides: {},
  customWords: [],
};

/** 应用用户覆盖层，得到运行时词典 */
export function buildDict(override: UserDictOverride): BannedDict {
  const disabled = new Set(override.disabledWords);
  const overrideMap = new Map(Object.entries(override.severityOverrides));

  const allWords: BannedDict['allWords'] = [];
  const categories = DEFAULT_CATEGORIES.map(cat => {
    const words = cat.words.filter(w => !disabled.has(w));
    for (const word of words) {
      allWords.push({
        word,
        category: cat.id,
        severity: overrideMap.get(word) ?? cat.severity,
      });
    }
    return { ...cat, words };
  });

  // 自定义词作为虚拟分类
  if (override.customWords.length) {
    const customWords = override.customWords.filter(c => !disabled.has(c.word));
    categories.push({
      id: 'custom',
      label: '自定义',
      severity: 'block',
      description: '用户自己加的词',
      words: customWords.map(c => c.word),
    });
    for (const c of customWords) {
      allWords.push({
        word: c.word,
        category: 'custom',
        severity: overrideMap.get(c.word) ?? c.severity,
      });
    }
  }

  // 长词优先匹配（避免"最"先命中把"最佳"覆盖）
  allWords.sort((a, b) => b.word.length - a.word.length);

  return { categories, allWords };
}

/**
 * 白名单短语：命中词如果出现在这些短语里，不报违禁
 * 场景：「第一次」「第一天」是合法语境，「全网第一」「第一品牌」才是极限词
 */
const SAFE_PHRASES: Record<string, string[]> = {
  '第一': ['第一次', '第一天', '第一个', '第一名', '第一遍', '第一位', '第一印象', '第一时间', '第一步', '第一年', '第一季', '第一版', '第一篇', '第一集'],
  '首个': ['首个工作日'],
  // 「最好 / 最强」作为比较级副词的合法用法（非广告极限词）
  // 注意：不加 '最好的'/'最强的'——它们太宽，会漏过"全网最好的产品"这类广告句
  '最好': ['最好用', '最好是', '最好先', '最好还是', '质感最好', '效果最好', '表现最好', '感最好', '用得最好', '挑最好', '最好能', '最好别'],
  '最强': ['感最强', '实力最强', '表现最强', '战力最强'],
  '最高': ['最高分', '最高价', '最高点', '最高气温', '海拔最高'],
  '最低': ['最低分', '最低价', '最低点', '最低气温', '海拔最低'],
  '最大': ['最大值', '最大化', '最大限度', '最大程度', '影响最大', '最大的'],
  '最小': ['最小值', '最小化', '最小的'],
};

/**
 * 检测文本里的违禁词（纯客户端安全，不依赖 Node API）
 * - 长词优先（allWords 已按长度倒序）
 * - 同一词只返回首次命中
 * - 若某词落在更长词命中区间内，跳过（"最佳"命中后"最"不再独立报）
 * - 白名单短语：如果命中的词被 SAFE_PHRASES 里的短语完整覆盖，跳过
 */
export function detectBanned(text: string, dict: BannedDict): BannedMatch[] {
  if (!text) return [];
  const hits: BannedMatch[] = [];
  const seen = new Set<string>();
  const marks: Array<[number, number]> = [];

  // 先把文本里出现的白名单短语的位置区间全部标记，检测时跳过
  const safeMarks: Array<[number, number]> = [];
  for (const phrases of Object.values(SAFE_PHRASES)) {
    for (const phrase of phrases) {
      let from = 0;
      while (from < text.length) {
        const idx = text.indexOf(phrase, from);
        if (idx < 0) break;
        safeMarks.push([idx, idx + phrase.length]);
        from = idx + phrase.length;
      }
    }
  }

  for (const entry of dict.allWords) {
    if (seen.has(entry.word)) continue;

    // 在文本里遍历所有出现位置，找第一个不在白名单也不被更长词覆盖的命中点
    let from = 0;
    let foundAt = -1;
    while (from < text.length) {
      const idx = text.indexOf(entry.word, from);
      if (idx < 0) break;
      const end = idx + entry.word.length;
      const coveredByLonger = marks.some(([s, e]) => idx >= s && end <= e);
      const inSafePhrase = safeMarks.some(([s, e]) => idx >= s && end <= e);
      if (!coveredByLonger && !inSafePhrase) {
        foundAt = idx;
        break;
      }
      from = idx + 1;
    }
    if (foundAt < 0) continue;

    const end = foundAt + entry.word.length;
    hits.push({ word: entry.word, category: entry.category, severity: entry.severity, index: foundAt });
    seen.add(entry.word);
    marks.push([foundAt, end]);
  }

  return hits.sort((a, b) => a.index - b.index);
}

// ============================================================
// v0.2 过渡层（Day 0a 临时 stub）
// 原 v0.1 的 lib/banned.ts 依赖 fs 读 data/banned-words.json。
// v0.2 里用户覆盖改存 Prisma，Day 0d 会在 server/banned.ts 用 Prisma 重写。
// 这里先给默认字典 + Error 类兜底，确保 lib/ai.ts / critic.ts 编译通过。
// ============================================================

/** 临时：不读用户覆盖，直接返回默认字典 */
export async function getBannedDict(): Promise<BannedDict> {
  return buildDict(EMPTY_OVERRIDE);
}

/** 服务端抛出的违禁词错误 */
export class BannedWordsError extends Error {
  phase: 'input' | 'output';
  violations: BannedMatch[];
  constructor(phase: 'input' | 'output', violations: BannedMatch[]) {
    const words = violations.map(v => v.word).join('、');
    super(`违禁词${phase === 'input' ? '（输入）' : '（生成输出）'}：${words}`);
    this.name = 'BannedWordsError';
    this.phase = phase;
    this.violations = violations;
  }
}
