// 2026-05-22 v11 P1.D · 7 种死法识别 + 反哺决策
//
// 输入:单篇笔记的 PostMetrics(从插件 import 来)+ post 上下文(title / brief / body)
// 输出:命中的 verdict 数组(可空) + 建议
//
// 7 种死法(来自小红书运营调研):
//   1. tag_mismatch    · 标签错配 → 30m 内曝光 < 50
//   2. hook_failed     · 钩子失败 → CTR < 3% 即使高曝光
//   3. no_comment      · 评论断崖 → 高互动率但 0 评论(< 0.5%)
//   4. no_follow       · 不涨粉 → CES 高但 follow rate < 0.3%
//   5. low_completion  · 跳出严重 → 平均观看 < 视频时长 30%(MVP 用 avgViewSec 阈值估算)
//   6. cross_vertical  · 跨类目 → 跟近期账号 niche 不一致(需 niche 监控)
//   7. low_save        · 收藏差 → save rate < 1%(图文)/ < 0.5%(视频)

export type Verdict =
  | 'tag_mismatch'
  | 'hook_failed'
  | 'no_comment'
  | 'no_follow'
  | 'low_completion'
  | 'cross_vertical'
  | 'low_save';

export interface VerdictResult {
  verdict: Verdict;
  severity: 'high' | 'medium' | 'low';
  reason: string;
  suggestion: string;
}

export interface MetricsLite {
  impressions: number;
  views: number;
  coverCtr: number | null; // 曝光 / 观看(可空 · 自动算)
  likes: number;
  comments: number;
  saves: number;
  follows: number;
  shares: number;
  avgWatchSeconds: number | null;
}

export interface PostContextLite {
  contentForm: string; // text / image_cards / image_ai / video
  videoDurationSec?: number | null;
  /** 账号 niches 原文(用户填的关键词列表 · 中文 · 仅用于报告显示) */
  accountNiches?: string[];
  /** 账号路由后的 vertical(英文标识符 · 跟 pickVertical 返回值对齐 · 用于跟 postNiche 严格比对) */
  accountVertical?: string;
  /** 当前笔记的 vertical(英文标识符 · 从 post 内容路由 · 跟 accountVertical 比对) */
  postNiche?: string;
  hoursSincePublish?: number; // 距发布多久(小时)
}

/**
 * 跑 7 死法识别
 *
 * MVP 阈值参考(后续可调):
 *  - tag_mismatch:  发布 ≥ 30m 但 impressions < 50
 *  - hook_failed:   impressions ≥ 300 + coverCtr < 0.03
 *  - no_comment:    impressions ≥ 200 + (likes+saves) ≥ 5 + comments = 0
 *  - no_follow:     CES ≥ 20 + follows = 0
 *  - low_completion(仅视频): avgWatchSeconds < videoDurationSec * 0.3
 *  - cross_vertical(暂跳 · 需账号 niche 监控基线)
 *  - low_save:      图文 saves / views < 0.01;视频 saves / views < 0.005
 */
export function detectVerdicts(
  metrics: MetricsLite,
  ctx: PostContextLite,
): VerdictResult[] {
  const out: VerdictResult[] = [];
  const cesScore =
    metrics.likes * 1 +
    metrics.saves * 1 +
    metrics.comments * 4 +
    metrics.shares * 4 +
    metrics.follows * 8;
  const ctr = metrics.coverCtr ?? (metrics.impressions > 0 ? metrics.views / metrics.impressions : 0);
  const interactRate =
    metrics.views > 0 ? (metrics.likes + metrics.saves + metrics.comments) / metrics.views : 0;
  const saveRate = metrics.views > 0 ? metrics.saves / metrics.views : 0;
  const followRate = metrics.views > 0 ? metrics.follows / metrics.views : 0;

  // 1. tag_mismatch · 标签错配
  if (
    ctx.hoursSincePublish !== undefined &&
    ctx.hoursSincePublish >= 0.5 &&
    metrics.impressions < 50
  ) {
    out.push({
      verdict: 'tag_mismatch',
      severity: 'high',
      reason: `发布 ${ctx.hoursSincePublish.toFixed(1)}h · 曝光仅 ${metrics.impressions} · 标签可能错配 / 内容偏离推荐池识别范围`,
      suggestion: '检查标签是否贴题 · 标题/封面是否含明确关键词 · 内容是否过度跨垂直',
    });
  }

  // 2. hook_failed · 钩子失败
  if (metrics.impressions >= 300 && ctr < 0.03) {
    out.push({
      verdict: 'hook_failed',
      severity: 'high',
      reason: `曝光 ${metrics.impressions} 充足 · 但 CTR 仅 ${(ctr * 100).toFixed(2)}% < 3%`,
      suggestion: '标题不够勾人 / 封面信息密度差 · 换数字反差 + 痛点对应',
    });
  }

  // 3. no_comment · 评论断崖
  if (
    metrics.impressions >= 200 &&
    metrics.likes + metrics.saves >= 5 &&
    metrics.comments === 0
  ) {
    out.push({
      verdict: 'no_comment',
      severity: 'medium',
      reason: `点赞 ${metrics.likes} + 收藏 ${metrics.saves} 有 · 但评论 0 · 内容没引发讨论`,
      suggestion: '结尾加选项化提问 · 或留分歧点("A vs B 你选哪个")· 不要空泛"评论区聊"',
    });
  }

  // 4. no_follow · 不涨粉
  if (cesScore >= 20 && metrics.follows === 0) {
    out.push({
      verdict: 'no_follow',
      severity: 'medium',
      reason: `CES ${Math.round(cesScore)} 中等 · 但 0 涨粉 · 没建立内容期待`,
      suggestion: '结尾承诺连载("下期出 X 视角")· 或主页有明确 niche 标识',
    });
  }

  // 5. low_completion · 跳出严重(仅视频 + 有 duration 数据)
  if (
    ctx.contentForm === 'video' &&
    ctx.videoDurationSec &&
    ctx.videoDurationSec > 0 &&
    metrics.avgWatchSeconds !== null &&
    metrics.avgWatchSeconds < ctx.videoDurationSec * 0.3
  ) {
    out.push({
      verdict: 'low_completion',
      severity: 'high',
      reason: `视频 ${ctx.videoDurationSec}s · 平均观看 ${metrics.avgWatchSeconds.toFixed(1)}s · 完播率 < 30%`,
      suggestion: '前 3 秒钩子要更狠 · 中段加 micro-payoff · 缩短帧长',
    });
  }

  // 6. cross_vertical · 跨类目
  // 严格比对:postNiche(post 内容路由)vs accountVertical(账号 niches 路由)
  // 两者都是 pickVertical 返回的英文标识符 · 不一致即跨类目
  // generic 不算跨(账号 niches 没识别也别误报)
  if (
    ctx.postNiche &&
    ctx.accountVertical &&
    ctx.accountVertical !== 'generic' &&
    ctx.postNiche !== 'generic' &&
    ctx.accountVertical !== ctx.postNiche
  ) {
    out.push({
      verdict: 'cross_vertical',
      severity: 'low',
      reason: `本笔记 vertical=${ctx.postNiche} · 账号 vertical=${ctx.accountVertical}(niches=${(ctx.accountNiches ?? []).slice(0, 3).join('/')}…) · 不匹配可能稀释垂直度`,
      suggestion: '账号垂直度对小红书算法很重要 · 同类目持续输出更易破圈',
    });
  }

  // 7. low_save · 收藏差
  const saveThreshold = ctx.contentForm === 'video' ? 0.005 : 0.01;
  if (metrics.views >= 50 && saveRate < saveThreshold) {
    out.push({
      verdict: 'low_save',
      severity: 'medium',
      reason: `观看 ${metrics.views} · 收藏 ${metrics.saves} · 收藏率 ${(saveRate * 100).toFixed(2)}% < ${(saveThreshold * 100).toFixed(1)}%`,
      suggestion: '收藏价值不够 · 加可复制模板 / 速查表 / 步骤清单 · 让用户"留着以后用"',
    });
  }

  return out;
}

/**
 * CES 综合分 · 公式跟 v9 P1.7 一致
 */
export function computeCES(metrics: MetricsLite): number {
  return (
    metrics.likes * 1 +
    metrics.saves * 1 +
    metrics.comments * 4 +
    metrics.shares * 4 +
    metrics.follows * 8
  );
}

/**
 * CES 等级分级 · 跟 v9 一致
 */
export function classifyCES(ces: number): {
  level: 'normal' | 'quality' | 'small_hit' | 'big_hit' | 'phenomenon';
  label: string;
} {
  if (ces >= 50000) return { level: 'phenomenon', label: '🔥 现象级' };
  if (ces >= 10000) return { level: 'big_hit', label: '🌟 大爆款' };
  if (ces >= 3000) return { level: 'small_hit', label: '✨ 小爆款' };
  if (ces >= 500) return { level: 'quality', label: '✅ 优质' };
  return { level: 'normal', label: '📝 普通' };
}
