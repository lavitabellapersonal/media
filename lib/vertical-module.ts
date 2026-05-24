// 2026-05-20 v9 P1.10 · 8 赛道差异化 prompt 模块
//
// 设计:每个赛道有自己的「标题偏好 / 封面偏好 / 必含元素 / 死亡词」
// 用法:proposeTitles / generatePost 看 account.niches 路由到对应模块,拼接 SYSTEM_PROMPT

export type Vertical =
  | 'knowledge_ai'
  | 'beauty'
  | 'travel'
  | 'food'
  | 'fashion'
  | 'baby'
  | 'home'
  | 'fitness'
  | 'generic';

export interface VerticalModule {
  vertical: Vertical;
  label: string;
  emoji: string;
  mustInclude: string;        // 必含元素
  titlePreference: string;    // 标题偏好(对应 P0.1 的 6 类型)
  coverPreference: string;    // 封面偏好
  deathWords: string[];       // 该赛道的标题死亡词(易低 CTR)
  toneNotes: string;          // 调性说明
}

export const VERTICAL_MODULES: Record<Vertical, VerticalModule> = {
  knowledge_ai: {
    vertical: 'knowledge_ai',
    emoji: '🧠',
    label: '知识/AI/职场',
    mustInclude: '具体工具名 + 截图/演示 + 可复用模板(Prompt/话术清单)',
    titlePreference: '数字结果型(「我用 X 把 Y 从 N 降到 M」)+ 避坑否定型(「别再 X 了」)',
    coverPreference: '大字报风 · 红+黑/黄+黑配色 · 主标题 9-15 字',
    deathWords: ['AI 教程', '工具盘点', 'AI 评测', '一文搞懂', '全网最全', 'AI 必学'],
    toneNotes: '第一人称职场叙述 · 用真实工具名 · 给可复用模板',
  },
  beauty: {
    vertical: 'beauty',
    emoji: '💄',
    label: '美妆/护肤',
    mustInclude: '成分/效果/妆前妆后对比 · 肤质/年龄段适用人群标注',
    titlePreference: '反差对比型(「之前 X,现在 Y」)+ 数字结果型',
    coverPreference: '妆前妆后拼图 + 红色对比块 · 主色不能用紫粉渐变',
    deathWords: ['平价好物', '美妆推荐', '我最爱', '人人必入'],
    toneNotes: '不做功效断言(治愈/根治禁) · 标"个人肤质" · 不强推',
  },
  travel: {
    vertical: 'travel',
    emoji: '🌍',
    label: '旅行/出行',
    mustInclude: '具体地点(精确到店名/景点)+ 路线 + 人均花费 + 季节适合度',
    titlePreference: '清单型(「N 天 N 万,这样玩」)+ 避坑型(「别去 X」)',
    coverPreference: '目的地大片 + 地名大字 · 主色用蓝白/橙黑',
    deathWords: ['好玩的地方', '推荐目的地', '宝藏小城'],
    toneNotes: '具体到日期+花费+交通方式 · 不空泛',
  },
  food: {
    vertical: 'food',
    emoji: '🍳',
    label: '美食/烹饪',
    mustInclude: '食材改造/一锅出 · 具体克数 · 火候时间 · 失败兜底建议',
    titlePreference: '数字+反差(「3 分钟搞定 X」)+ 反常识(「炒菜不放油」)',
    coverPreference: '成品大特写 + 步骤拼图 · 主色用暖色调',
    deathWords: ['好吃的', '美食推荐', '家常菜', '今日份美食'],
    toneNotes: '给可复制的具体配方 · 不抒情',
  },
  fashion: {
    vertical: 'fashion',
    emoji: '👗',
    label: '穿搭/服饰',
    mustInclude: '身材适配(身高+体重)+ 性价比 + 单品具体价格 + 季节场合',
    titlePreference: '痛点提问型(「梨形身材怎么穿」)+ 清单型(「N 个出门搭配」)',
    coverPreference: '全身镜实拍 + 文字标注单品 · 不要拼贴 4 张以上',
    deathWords: ['美穿搭', '日常 OOTD', '入秋必备', '穿搭分享'],
    toneNotes: '具体到尺码/克重/购买渠道 · 标"我 165/50kg"',
  },
  baby: {
    vertical: 'baby',
    emoji: '👶',
    label: '母婴/亲子',
    mustInclude: '具体月龄/年龄段 + 翻车细节 + 安全提示',
    titlePreference: '悬念型(「带娃我做错的 N 件事」)+ 避坑型',
    coverPreference: '实拍娃 + 大字 · 不要用 AI 绘图',
    deathWords: ['辅食推荐', '宝宝早教', '亲子时光'],
    toneNotes: '不做医学断言 · 翻车经验 > 完美教程 · 标月龄',
  },
  home: {
    vertical: 'home',
    emoji: '🏠',
    label: '家居/装修',
    mustInclude: 'before/after + 性价比 + 具体品牌型号',
    titlePreference: '反差对比型(「800 块改造出租屋」)+ 清单型',
    coverPreference: '改造前后拼图 + 主色对比强',
    deathWords: ['家居好物', '收纳神器', '小户型必入', '租房改造'],
    toneNotes: '具体到尺寸/价格/品牌型号 · 标"出租屋/自住"',
  },
  fitness: {
    vertical: 'fitness',
    emoji: '💪',
    label: '健身/减肥',
    mustInclude: '21 天打卡 + 错误动作示范 + 体重变化数据',
    titlePreference: '数字反差型(「-3kg 不节食」)+ 避坑型',
    coverPreference: '前后身材对比 · 主色用红黑/橙黑',
    deathWords: ['健身打卡', '减肥日记', '瘦身分享', '体态训练'],
    toneNotes: '不做减肥承诺(包减/速瘦禁) · 给可复制动作清单',
  },
  generic: {
    vertical: 'generic',
    emoji: '📝',
    label: '通用(未识别赛道)',
    mustInclude: '具体场景 + 数字 + 翻车细节',
    titlePreference: '数字结果型 + 反差对比型',
    coverPreference: '大字报风 + 主色对比强',
    deathWords: [],
    toneNotes: '第一人称 · 具体场景 · 避免空话',
  },
};

/**
 * 根据账号 niches 路由到对应 vertical_module
 * niches 是用户在 account 表里填的关键词数组(如 ["AI 写周报", "Excel 技巧"])
 * 简化匹配:看 niches 第一个匹配的关键词
 */
export function pickVertical(niches: string[] | null | undefined): Vertical {
  if (!niches || niches.length === 0) return 'generic';
  const joined = niches.join(' / ').toLowerCase();

  // 关键词匹配(顺序很重要 · 优先具体)
  if (/ai|chatgpt|claude|cursor|工具|prompt|excel|演示|automation|自动化|提效|周报|汇报|职场/.test(joined)) {
    return 'knowledge_ai';
  }
  if (/美妆|护肤|彩妆|口红|底妆|气垫|防晒|抗老|成分/.test(joined)) return 'beauty';
  if (/旅行|出行|攻略|目的地|路线|机票|酒店|景点/.test(joined)) return 'travel';
  if (/美食|食谱|烹饪|菜谱|减脂餐|早餐|烤箱|空气炸锅/.test(joined)) return 'food';
  if (/穿搭|ootd|搭配|连衣裙|外套|裤装|配饰|身材/.test(joined)) return 'fashion';
  if (/育儿|宝宝|辅食|早教|亲子|月龄|奶粉/.test(joined)) return 'baby';
  if (/家居|装修|改造|出租屋|收纳|家具|软装/.test(joined)) return 'home';
  if (/健身|减肥|瑜伽|跑步|塑形|增肌|减脂/.test(joined)) return 'fitness';
  return 'generic';
}

/**
 * 把 vertical_module 拼成 prompt 段落(注入 system prompt 或 user prompt)
 */
export function formatVerticalAsPrompt(vertical: Vertical): string {
  const m = VERTICAL_MODULES[vertical];
  return `【赛道差异化模块 · ${m.emoji} ${m.label}(2026-05-20 v9 P1.10 路由)】
- **必含元素**:${m.mustInclude}
- **标题偏好**:${m.titlePreference}
- **封面偏好**:${m.coverPreference}
- **赛道死亡词(标题/封面避免)**:${m.deathWords.length > 0 ? m.deathWords.join(' / ') : '(无)'}
- **调性**:${m.toneNotes}`;
}
