// 2026-05-20 v9 P1.9 · 账号历史反灌 helper
//
// 用途:
//   - createBrief / proposeTitles 调用 LLM 前 · 注入"账号 Top 10 / Bottom 10 笔记"做 few-shot
//   - Top 10 = 成功模式 · LLM 模仿钩子结构(换主题)
//   - Bottom 10 = 失败模式 · LLM 学着避免
//
// 数据源:PostMetrics.cesScore(P1.7 加的字段)排序

import type { PrismaClient } from '@prisma/client';

export interface AccountHistoryItem {
  id: string;
  title: string;
  skeleton: string | null;
  bodyPreview: string;  // 前 200 字
  cesScore: number;
  views: number;
  saves: number;
  comments: number;
  likes: number;
  contentForm: string;
  videoType: string | null;
}

/**
 * 取账号历史 Top N(按 cesScore 降序)
 * 只返回已发布(status=published)且有 metrics 的笔记
 */
export async function getAccountTopPosts(
  prisma: PrismaClient,
  accountId: string,
  n = 10,
): Promise<AccountHistoryItem[]> {
  const rows = await prisma.post.findMany({
    where: {
      accountId,
      status: 'published',
      metrics: { isNot: null },
    },
    include: { metrics: true },
    orderBy: { publishedAt: 'desc' },
    take: 100, // 拿 100 个再排序(防止数据库无 cesScore 索引)
  });
  return rows
    .filter((p) => p.metrics && (p.metrics.cesScore ?? 0) > 0)
    .sort((a, b) => (b.metrics!.cesScore ?? 0) - (a.metrics!.cesScore ?? 0))
    .slice(0, n)
    .map((p) => ({
      id: p.id,
      title: p.title,
      skeleton: p.skeleton,
      bodyPreview: (p.body ?? '').slice(0, 200),
      cesScore: p.metrics!.cesScore ?? 0,
      views: p.metrics!.views ?? 0,
      saves: p.metrics!.saves ?? 0,
      comments: p.metrics!.comments ?? 0,
      likes: p.metrics!.likes ?? 0,
      contentForm: p.contentForm,
      videoType: p.videoType,
    }));
}

/**
 * 取账号历史 Bottom N(按 cesScore 升序)
 * 用于 LLM "学着避免失败模式"
 */
export async function getAccountBottomPosts(
  prisma: PrismaClient,
  accountId: string,
  n = 10,
): Promise<AccountHistoryItem[]> {
  const rows = await prisma.post.findMany({
    where: {
      accountId,
      status: 'published',
      metrics: { isNot: null },
    },
    include: { metrics: true },
    orderBy: { publishedAt: 'desc' },
    take: 100,
  });
  return rows
    .filter((p) => p.metrics)
    .sort((a, b) => (a.metrics?.cesScore ?? 0) - (b.metrics?.cesScore ?? 0))
    .slice(0, n)
    .map((p) => ({
      id: p.id,
      title: p.title,
      skeleton: p.skeleton,
      bodyPreview: (p.body ?? '').slice(0, 200),
      cesScore: p.metrics?.cesScore ?? 0,
      views: p.metrics?.views ?? 0,
      saves: p.metrics?.saves ?? 0,
      comments: p.metrics?.comments ?? 0,
      likes: p.metrics?.likes ?? 0,
      contentForm: p.contentForm,
      videoType: p.videoType,
    }));
}

/**
 * 拼接 Top + Bottom 的 prompt 段落(给 createBrief / proposeTitles 注入)
 * 输出 markdown · 直接拼进 system prompt 或 user prompt
 */
export function formatHistoryAsPrompt(opts: {
  topPosts: AccountHistoryItem[];
  bottomPosts: AccountHistoryItem[];
  includeBody?: boolean;
}): string {
  const { topPosts, bottomPosts, includeBody = false } = opts;
  if (topPosts.length === 0 && bottomPosts.length === 0) return '';

  const lines: string[] = ['【账号历史数据反灌(2026-05-20 v9 P1.9)】'];

  if (topPosts.length > 0) {
    lines.push('\n📈 **Top 笔记成功模式(参考钩子结构 · 注意 skeleton 分布 · 换主题不抄具体)**:');
    for (const [i, p] of topPosts.entries()) {
      const tag = (p.skeleton ?? '?') + (p.contentForm === 'video' ? `/video.${p.videoType ?? '?'}` : '');
      lines.push(
        `  ${i + 1}. [${tag} · CES ${Math.round(p.cesScore)}] ${p.title}` +
          (includeBody ? `\n     "${p.bodyPreview.slice(0, 80).replace(/\n/g, ' ')}..."` : ''),
      );
    }
  }

  if (bottomPosts.length > 0) {
    lines.push('\n📉 **Bottom 笔记失败模式(避免类似钩子 / 标题模式)**:');
    for (const [i, p] of bottomPosts.entries()) {
      const tag = (p.skeleton ?? '?') + (p.contentForm === 'video' ? `/video.${p.videoType ?? '?'}` : '');
      lines.push(`  ${i + 1}. [${tag} · CES ${Math.round(p.cesScore)}] ${p.title}`);
    }
  }

  return lines.join('\n');
}
