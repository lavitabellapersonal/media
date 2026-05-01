import { PostMetrics } from './types';

/**
 * 小红书 CES 评分（2025 官方权重）
 * CES = 点赞×1 + 收藏×1 + 评论×4 + 转发×4 + 关注×8
 * 来源：《去 AI 味策略研究报告》§5.1
 */
export function computeCES(m?: PostMetrics): number {
  if (!m) return 0;
  return (m.likes || 0) * 1
    + (m.saves || 0) * 1
    + (m.comments || 0) * 4
    + (m.shares || 0) * 4
    + (m.follows || 0) * 8;
}

/** 每千次曝光 CES —— 消除曝光量偏差的核心指标 */
export function cesPerKImpression(m?: PostMetrics): number | null {
  if (!m?.impressions || m.impressions < 100) return null;
  return (computeCES(m) / m.impressions) * 1000;
}

/** 简短展示：123 或 1.2k 或 1.2w */
export function fmtCES(n: number): string {
  if (!Number.isFinite(n)) return '-';
  if (n >= 10000) return (n / 10000).toFixed(1) + 'w';
  if (n >= 1000) return (n / 1000).toFixed(1) + 'k';
  return String(Math.round(n));
}
