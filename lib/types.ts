export type ThemeId =
  | 'warm-minimal' | 'dark-tech' | 'hand-account'
  | 'ios-note' | 'solid-clean' | 'study-cover' | 'data-compare'
  | 'tech-guide' | 'logic-visual' | 'course-table'
  | 'efficient-learn' | 'magazine-memo' | 'study-handbook'
  | 'red-black-rank' | 'gradient-punch' | 'checklist-planner'
  | 'pastel-soft' | 'neon-cyber' | 'biz-report' | 'retro-film'
  | 'glass-morph' | 'aurora-glow' | 'terminal-code' | 'blueprint' | 'iso-3d'
  | 'morandi-tone' | 'newspaper-ed' | 'ins-clean' | 'textbook' | 'notion-style'
  | 'sticky-memo' | 'pop-bold' | 'sticker-fun' | 'polaroid-col'
  | 'chalk-board' | 'ink-wash' | 'kraft-paper'
  | 'mind-map' | 'infographic' | 'ai-flow';

export type CardType = 'cover' | 'list' | 'content' | 'comparison' | 'cta';

export interface CardData {
  id: string;
  type: CardType;
  data: Record<string, unknown>;
}

// 字段命名与小红书创作服务平台一致
export interface PostMetrics {
  impressions?: number;     // 曝光
  views?: number;           // 观看
  coverCtr?: number;        // 封面点击率（0~100，百分比数值）
  likes?: number;           // 点赞
  comments?: number;        // 评论
  saves?: number;           // 收藏
  follows?: number;         // 涨粉
  shares?: number;          // 分享
  avgWatchSeconds?: number; // 人均观看时长（秒）
  recordedAt: string;       // 录入时间 ISO
  source?: 'manual' | 'ocr';
}

export interface AccountProfile {
  name: string;         // "奇哥讲AI"
  slogan: string;
  positioning: string;  // 一句话定位
  audience: string;     // 目标受众画像
  voice: string;        // 语调/风格
  niches: string[];     // 主打话题方向
  avoidList: string[];  // 不碰的选题/调性
  goals: string;        // 阶段目标
  updatedAt: string;
}

/** 4 种小红书内容骨架（来自《去 AI 味策略研究报告》§3.3）*/
export type Skeleton = 'hpss-i' | 'list' | 'anti-tutorial' | 'case-study';

export const SKELETON_LABELS: Record<Skeleton, string> = {
  'hpss-i': '钩子-痛点-故事-方案-互动',
  'list': '清单流（N 个 XX）',
  'anti-tutorial': '避坑流（别再 XX 了）',
  'case-study': '复盘流（我用 X 做了 Y）',
};

export const SKELETON_OPTIONS: { value: Skeleton | ''; label: string }[] = [
  { value: '', label: '🤖 AI 自选骨架' },
  { value: 'hpss-i', label: '🎣 钩子痛点方案（教程）' },
  { value: 'list', label: '📋 清单流（N 个 XX）' },
  { value: 'anti-tutorial', label: '🚧 避坑流（别再 XX 了）' },
  { value: 'case-study', label: '📊 复盘流（我用 X 做了 Y）' },
];

/** AI 生成时的"人味"锚点自检
 *  2026-05-20 v9 P0.3/P0.5:加 5 件套第 5 个(口语化语气词)+ 4 类结尾钩子
 *  2026-05-20 v10 softer:全字段 optional · 加 selfReflection · 不再硬要求凑齐 */
export interface SelfCheck {
  timeAnchor?: string;     // 1 个具体时间（"上周三"/"昨晚 11 点"）
  numberAnchor?: string;   // 1 个具体数字（"省了 40 分钟"/"花了 ¥39"）
  brandAnchor?: string;    // 1 个具体设备/品牌/地点
  selfMock?: string;       // 1 个翻车/自嘲细节
  /** v9 P0.3 · 5 件套第 5 件 · 口语化语气词 */
  casualWord?: string;
  /** v9 P0.5 · 结尾互动钩子类型 · v10 加 'natural'(自然收尾) */
  endingHookType?: 'collect' | 'comment' | 'forward' | 'follow' | 'natural';
  /** v9 P0.5 · 结尾原文片段(末尾 30-50 字) */
  endingExcerpt?: string;
  /** 2026-05-20 v10 新 · LLM 自我反思 · 哪里写得真实 / 哪里可能还有 AI 味 */
  selfReflection?: string;
  skeletonUsed?: Skeleton;
}

/** AI 味 critic 7+1 维度评分结果(2026-05-16 v1 加 diversity) */
export interface CriticScores {
  variety: number;      // 句式多样度
  detail: number;       // 细节具体度
  emotion: number;      // 情绪真实度
  hook: number;         // 钩子强度
  structure: number;    // 结构清晰度
  risk: number;         // 违禁词风险（命中越多分越低）
  interaction: number;  // 互动设计
  /// 2026-05-16 · 跟账号近期发布的多样性
  /// 命中相同开头公式("时间+地点+设备"组合)的篇数越多分越低
  /// 老 CriticResult JSON 无此字段时,fallback 8 分(中性)
  diversity?: number;
}

export interface CriticResult {
  totalScore: number;           // 0-100
  scores: CriticScores;
  highRiskWords: string[];      // 命中的违禁/高敏词
  rewriteSuggestions: string[]; // 3 条以内
  rulesPassed?: string[];       // 规则项通过的检查
  rulesFailed?: string[];       // 规则项失败的检查
}

export interface PostData {
  id: string;
  title: string;
  theme: ThemeId;
  cards: CardData[];
  body: string;
  tags: string[];
  info: string;
  createdAt: string;
  updatedAt: string;
  // 发布状态与表现数据（可选字段，向下兼容）
  status?: 'draft' | 'published';
  publishedAt?: string;
  metrics?: PostMetrics;
  postNotes?: string;   // 用户主观复盘
  buildsOn?: string;    // 延续/参考自哪一篇 post（由"下一期"功能生成时写入）
  // 后台数据截图（替换式：每篇最多 1 张最新截图）
  screenshotExt?: 'png' | 'jpg' | 'webp' | 'gif';
  screenshotUpdatedAt?: string;
  // 去 AI 味系统
  skeleton?: Skeleton;
  selfCheck?: SelfCheck;
  critic?: CriticResult;        // 最近一次 critic 结果
  aigcLabeled?: boolean;        // 是否标识为 AI 合成内容（默认 false，用户确认后 true）
}

// Field definitions for the editor form
export interface FieldDef {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'list' | 'fontsize';
  placeholder?: string;
  required?: boolean;
}

export interface CardTypeDef {
  type: CardType;
  label: string;
  fields: FieldDef[];
}

// Font size overrides (optional per-card user adjustments)
export interface FontSizeOverrides {
  titleFontSize?: number;
  bodyFontSize?: number;
  verticalAlign?: 'top' | 'center' | 'spread' | 'between';
  itemGap?: number;
  paddingTop?: number;
  paddingBottom?: number;
}

// Cover card data
export interface CoverCardData {
  badge: string;
  titleMain: string;
  titleAccent: string;
  subtitle: string;
  fontSizes?: FontSizeOverrides;
}

// List card data
export interface ListCardData {
  title: string;
  items: { title: string; desc: string }[];
  fontSizes?: FontSizeOverrides;
}

// Content card data
export interface ContentCardData {
  title: string;
  paragraphs: string[];
  fontSizes?: FontSizeOverrides;
}

// Card dimensions
export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1440;

// Comparison card data
export interface ComparisonCardData {
  title: string;
  sceneName: string;
  beforeLabel: string;
  beforeText: string;
  afterLabel: string;
  afterText: string;
  // 2026-05-29 rev1 · before/after 栏副标题(替代 11 主题硬编码的"AI味/真人感")· 可选,无则空
  beforeNote?: string;
  afterNote?: string;
  fontSizes?: FontSizeOverrides;
}

// CTA card data
export interface CTACardData {
  title: string;
  subtitle: string;
  steps: { emoji: string; title: string; desc: string }[];
  nextPreview: string;
  fontSizes?: FontSizeOverrides;
}
