import { describe, it, expect } from 'vitest';
import type { PostMetrics } from '../types';
import {
  computeCES,
  computeCESFromRaw,
  cesGrade,
  cesPerKImpression,
  fmtCES,
  CES_GRADE_THRESHOLDS,
} from '../metrics';
import { computeCES as computeCESFromAnalyst } from '../post-analyst';

/** 造一个 PostMetrics(给 cesPerKImpression 用 · 它签名要求完整类型) */
function pm(over: Partial<PostMetrics>): PostMetrics {
  return {
    likes: 0, saves: 0, comments: 0, shares: 0, follows: 0, impressions: 0, views: 0,
    ...over,
  } as PostMetrics;
}

describe('computeCES · 全系统唯一公式源', () => {
  it('按官方权重 点赞×1+收藏×1+评论×4+转发×4+关注×8', () => {
    expect(computeCES({ likes: 10, saves: 5, comments: 2, shares: 1, follows: 3 })).toBe(
      10 + 5 + 2 * 4 + 1 * 4 + 3 * 8, // = 51
    );
  });
  it('undefined / null → 0', () => {
    expect(computeCES()).toBe(0);
    expect(computeCES(null)).toBe(0);
  });
  it('缺字段当 0 处理', () => {
    expect(computeCES({ likes: 5 })).toBe(5);
    expect(computeCES({})).toBe(0);
  });
  it('computeCESFromRaw 与 computeCES 完全一致(已合并 delegate)', () => {
    const raw = { likes: 7, saves: 3, comments: 1, shares: 2, follows: 4 };
    expect(computeCESFromRaw(raw)).toBe(computeCES(raw));
  });
  it('post-analyst 的 computeCES 是同一个函数引用(re-export·防公式分叉)', () => {
    expect(computeCESFromAnalyst).toBe(computeCES);
  });
});

describe('cesGrade / CES_GRADE_THRESHOLDS', () => {
  it('按阈值分级', () => {
    expect(cesGrade(0).grade).toBe('ordinary');
    expect(cesGrade(CES_GRADE_THRESHOLDS.good).grade).toBe('good');
    expect(cesGrade(CES_GRADE_THRESHOLDS.small_hit).grade).toBe('small_hit');
    expect(cesGrade(CES_GRADE_THRESHOLDS.big_hit).grade).toBe('big_hit');
    expect(cesGrade(CES_GRADE_THRESHOLDS.phenomenal).grade).toBe('phenomenal');
  });
  it('边界:刚好低于阈值归下一档', () => {
    expect(cesGrade(CES_GRADE_THRESHOLDS.good - 1).grade).toBe('ordinary');
    expect(cesGrade(CES_GRADE_THRESHOLDS.phenomenal - 1).grade).toBe('big_hit');
  });
});

describe('cesPerKImpression', () => {
  it('曝光 < 100 → null(消除小样本噪声)', () => {
    expect(cesPerKImpression(pm({ likes: 10, impressions: 50 }))).toBeNull();
    expect(cesPerKImpression(undefined)).toBeNull();
  });
  it('每千曝光 CES = CES / 曝光 × 1000', () => {
    // CES=10(只有 likes), impressions=1000 → 10/1000*1000 = 10
    expect(cesPerKImpression(pm({ likes: 10, impressions: 1000 }))).toBe(10);
  });
});

describe('fmtCES', () => {
  it('k / w 简短格式', () => {
    expect(fmtCES(500)).toBe('500');
    expect(fmtCES(1500)).toBe('1.5k');
    expect(fmtCES(12345)).toBe('1.2w');
  });
});
