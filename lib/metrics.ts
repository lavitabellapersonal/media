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

/**
 * 2026-05-20 v9 P1.7 · CES 分级(来自调研文件 1)
 * - 普通     < 500       (大多数冷启动笔记)
 * - 优质     500-3000    (评收点比 0.5+)
 * - 小爆款   3000-10000  (评论 > 10%)
 * - 大爆款   10000-50000 (关注转化 > 2%)
 * - 现象级   > 50000     (进推送 + 搜索热门)
 */
export type CesGrade = 'ordinary' | 'good' | 'small_hit' | 'big_hit' | 'phenomenal';
export interface CesGradeMeta {
  grade: CesGrade;
  label: string;
  emoji: string;
  color: string;
}

export function cesGrade(ces: number): CesGradeMeta {
  if (ces >= 50000) return { grade: 'phenomenal', label: '现象级', emoji: '🚀', color: '#7C3AED' };
  if (ces >= 10000) return { grade: 'big_hit',    label: '大爆款', emoji: '🔥', color: '#DC2626' };
  if (ces >= 3000)  return { grade: 'small_hit',  label: '小爆款', emoji: '✨', color: '#EA580C' };
  if (ces >= 500)   return { grade: 'good',       label: '优质',   emoji: '✅', color: '#16A34A' };
  return                    { grade: 'ordinary',  label: '普通',   emoji: '·',  color: '#9CA3AF' };
}

/** 2026-05-20 v9 P1.7 · 计算给 prisma 写库的 cesScore(从 prisma PostMetrics 原始字段算) */
export function computeCESFromRaw(raw: {
  likes?: number | null;
  saves?: number | null;
  comments?: number | null;
  shares?: number | null;
  follows?: number | null;
}): number {
  return (raw.likes ?? 0) * 1
    + (raw.saves ?? 0) * 1
    + (raw.comments ?? 0) * 4
    + (raw.shares ?? 0) * 4
    + (raw.follows ?? 0) * 8;
}
