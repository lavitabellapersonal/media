import { describe, it, expect } from 'vitest';
import { detectVerdicts, type MetricsLite, type PostContextLite } from '../post-analyst';

/** 健康基线:不触发任何死法(改某几个字段去单独触发一种) */
function m(over: Partial<MetricsLite> = {}): MetricsLite {
  return {
    impressions: 1000, views: 800, coverCtr: 0.5,
    likes: 100, comments: 20, saves: 50, follows: 10, shares: 5,
    avgWatchSeconds: null,
    ...over,
  };
}
function c(over: Partial<PostContextLite> = {}): PostContextLite {
  return { contentForm: 'image_cards', hoursSincePublish: 24, ...over };
}
const reasons = (mm: MetricsLite, cc: PostContextLite) =>
  detectVerdicts(mm, cc).map((v) => v.verdict);

describe('detectVerdicts · 7 死法识别', () => {
  it('健康笔记 → 无死法(回归基线)', () => {
    expect(detectVerdicts(m(), c())).toEqual([]);
  });

  it('tag_mismatch · 发布≥30min 但曝光<50', () => {
    expect(
      reasons(
        m({ impressions: 10, views: 10, likes: 0, saves: 0, comments: 0, follows: 0, shares: 0 }),
        c({ hoursSincePublish: 2 }),
      ),
    ).toContain('tag_mismatch');
  });

  it('hook_failed · 高曝光低 CTR(<3%)', () => {
    expect(reasons(m({ impressions: 500, coverCtr: 0.01 }), c())).toContain('hook_failed');
  });

  it('no_comment · 有赞藏但 0 评论', () => {
    expect(
      reasons(m({ impressions: 300, views: 200, likes: 10, saves: 10, comments: 0, follows: 5, coverCtr: 0.5 }), c()),
    ).toContain('no_comment');
  });

  it('no_follow · CES≥20 但 0 涨粉', () => {
    expect(
      reasons(m({ impressions: 100, views: 80, likes: 20, saves: 5, comments: 5, follows: 0, shares: 0, coverCtr: 0.5 }), c()),
    ).toContain('no_follow');
  });

  it('low_completion · 视频完播<30%', () => {
    expect(
      reasons(m({ avgWatchSeconds: 10 }), c({ contentForm: 'video', videoDurationSec: 60 })),
    ).toContain('low_completion');
  });

  it('low_completion · 非视频不触发', () => {
    expect(reasons(m({ avgWatchSeconds: 10 }), c({ contentForm: 'image_cards' }))).not.toContain('low_completion');
  });

  it('low_save · 收藏率过低(<1% 图文)', () => {
    expect(reasons(m({ views: 1000, saves: 2, coverCtr: 0.5 }), c())).toContain('low_save');
  });

  it('cross_vertical · 类目不匹配', () => {
    expect(reasons(m(), c({ postNiche: 'finance', accountVertical: 'tech' }))).toContain('cross_vertical');
  });

  it('cross_vertical · generic 不误报', () => {
    expect(reasons(m(), c({ postNiche: 'generic', accountVertical: 'tech' }))).not.toContain('cross_vertical');
  });
});
