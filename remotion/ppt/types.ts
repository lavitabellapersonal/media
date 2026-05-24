// 2026-05-19 v8 · PPT 图解风视频 schema
// 跟 remotion/types.ts 同样规矩:不能 import 'remotion' / 'react'(server + client 共享)

/** 5 种核心 diagram 类型(MVP) · 未来可加 cycle/comparison/timeline/tree/concentric */
export type DiagramType = 'flow' | 'matrix' | 'pyramid' | 'funnel' | 'callout';

export interface FlowStep {
  /** 主标签 · 4-8 字 · 标语化 */
  label: string;
  /** 副标签 · 8-20 字 · 解释 */
  sublabel?: string;
  /** emoji 当 icon · 如 '🎯' '💎' '🚀' */
  icon?: string;
  /** 单步骤强调色(不传用全局 accentColor) */
  color?: string;
}

export interface MatrixAxis {
  left: string;
  right: string;
}
export interface MatrixYAxis {
  top: string;
  bottom: string;
}
export interface MatrixQuadrant {
  /** 象限标题 · 4-8 字 */
  label: string;
  /** 象限内文字列表 · 每条 6-12 字 */
  items: string[];
}

export interface PyramidLayer {
  /** 主层标 · 4-8 字 */
  label: string;
  /** 副层标 · 8-20 字 · 可选 */
  sublabel?: string;
  /** 单层颜色覆盖 */
  color?: string;
}

export interface FunnelStage {
  /** 阶段名 · 4-8 字 */
  label: string;
  /** 数值 · 如 '100%' '60K' '12%' · 漏斗收窄展示 */
  value: string;
}

/** 5 种 diagram 用 discriminated union(type 字段区分) */
export type Diagram =
  | { type: 'flow'; steps: FlowStep[]; direction: 'horizontal' | 'vertical' }
  | { type: 'matrix'; xAxis: MatrixAxis; yAxis: MatrixYAxis; quadrants: MatrixQuadrant[] }
  | { type: 'pyramid'; layers: PyramidLayer[]; bottomToTop?: boolean }
  | { type: 'funnel'; stages: FunnelStage[] }
  | { type: 'callout'; number: string; unit?: string; subtitle?: string };

/** 单 slide(=Composition 内一段 Sequence) */
export interface PPTSlide {
  slideIndex: number;
  /** 5 种 slide layout · MVP 先做 cover/diagram/bullets/end · quote 可选 */
  layout: 'cover' | 'diagram' | 'bullets' | 'quote' | 'end';
  /** 主标题 · 8-20 字 · 大字 */
  title: string;
  /** bullets layout 用 · 3-5 条 · 每条 6-12 字 stagger 飞入 */
  bullets?: { text: string; icon?: string }[];
  /** quote layout 用 · 大引号引用 */
  bigQuote?: string;
  /** diagram layout 用 · 5 选 1 */
  diagram?: Diagram;
  /** bullets 之间 stagger 延迟 · 默认 350ms */
  staggerDelayMs?: number;
  /** 该 slide 时长(秒) */
  durationSec: number;
  /** 配音脚本 · 字数 ≈ durationSec × 4.5(普通话语速) */
  narration: string;
  /** 配音 mp3 路径(generateVoiceForVideo 后填) */
  audioSrc?: string;
}

/** PPT 视频总 schema(post.videoProps 塞这个) */
export interface PPTScript {
  /** 冗余字段 · 跟 post.videoType 一致 */
  videoType: 'ppt_diagram';
  /** 3 套配色 · minimal / colorful / tech */
  template: 'minimal' | 'colorful' | 'tech';
  /** 主色 · 跟 template 配套 · 也可 LLM 自定义 */
  primaryColor: string;
  /** 强调色 · 数字 / 关键词高亮 */
  accentColor: string;
  /** 视频标题(给 Composition 元数据) */
  title?: string;
  /** 账号名(底部水印) */
  accountName?: string;
  /** 总时长(秒) · slides[].durationSec 求和 */
  totalDurationSec: number;
  /** slide 列表 */
  slides: PPTSlide[];
}

/** 3 套模板默认配色 */
export const PPT_TEMPLATES: Record<
  PPTScript['template'],
  { bg: string; text: string; primary: string; accent: string; font: string }
> = {
  minimal: {
    bg: '#FFFFFF',
    text: '#1A1A1A',
    primary: '#1A1A1A',
    accent: '#FF2442',
    font: '"Noto Sans SC", -apple-system, sans-serif',
  },
  colorful: {
    bg: '#FFF8F0',
    text: '#1F2937',
    primary: '#7C3AED',
    accent: '#FBBF24',
    font: '"Noto Sans SC", -apple-system, sans-serif',
  },
  tech: {
    bg: '#1E293B',
    text: '#F1F5F9',
    primary: '#10B981',
    accent: '#22D3EE',
    font: '"JetBrains Mono", "Noto Sans SC", monospace',
  },
};

/** 算总帧数(给 Composition durationInFrames 用) */
export function calcPPTDurationInFrames(script: PPTScript, fps = 30): number {
  const total = script.slides.reduce((s, sl) => s + sl.durationSec, 0);
  return Math.max(1, Math.ceil(total * fps));
}

/** Default props · Composition 注册要传 */
export const DEFAULT_PPT_PROPS: PPTScript = {
  videoType: 'ppt_diagram',
  template: 'minimal',
  primaryColor: '#1A1A1A',
  accentColor: '#FF2442',
  title: 'PPT Demo',
  accountName: '内容运营助理',
  totalDurationSec: 30,
  slides: [
    {
      slideIndex: 0,
      layout: 'cover',
      title: '5 招让你提效 3 倍',
      durationSec: 5,
      narration: '今天分享 5 个真正能提升你工作效率的方法。',
    },
    {
      slideIndex: 1,
      layout: 'diagram',
      title: '5 步法的核心',
      diagram: {
        type: 'flow',
        direction: 'horizontal',
        steps: [
          { label: '调研', icon: '🔍' },
          { label: '原型', icon: '✏️' },
          { label: '测试', icon: '🧪' },
          { label: '迭代', icon: '🔄' },
          { label: '上线', icon: '🚀' },
        ],
      },
      durationSec: 12,
      narration: '第一步调研用户,第二步做原型,第三步小范围测试,第四步迭代优化,最后上线推广。',
    },
    {
      slideIndex: 2,
      layout: 'end',
      title: '关注 + 收藏 不迷路',
      durationSec: 5,
      narration: '点关注 + 收藏不迷路,评论你最常用的方法。',
    },
  ],
};
