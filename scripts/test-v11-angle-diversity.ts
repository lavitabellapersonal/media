// 2026-05-23 v11 · 测视角差异化 · 跑 planNextEpisode 看 angle_category 分布
//
// 期望:3 个候选里至少有 2 种不同视角(不再是 3 个都是 tool_realworld)

import { PrismaClient } from '@prisma/client';
import { planNextEpisode } from '../lib/ai';

const prisma = new PrismaClient();

(async () => {
  const account = await prisma.account.findFirst({
    where: { isDefault: true },
    select: {
      name: true,
      slogan: true,
      positioning: true,
      audience: true,
      voice: true,
      niches: true,
      avoidList: true,
      goals: true,
    },
  });
  if (!account) {
    console.error('❌ 没找到默认账号');
    process.exit(1);
  }

  console.log('=== 测试 v11 选题视角差异化 ===');
  console.log('账号:', account.name);
  console.log('niches:', account.niches.join(' / '));
  console.log();

  const recentPosts = await prisma.post.findMany({
    where: { accountId: { not: undefined }, status: 'published' },
    include: { metrics: true },
    orderBy: { publishedAt: 'desc' },
    take: 20,
  });
  console.log(`recent published posts: ${recentPosts.length} 篇`);
  console.log();

  console.log('调 planNextEpisode(无 search · 纯历史数据)...');
  const t0 = Date.now();
  const result = await planNextEpisode({
    account: {
      name: account.name,
      slogan: account.slogan,
      positioning: account.positioning,
      audience: account.audience,
      voice: account.voice,
      niches: account.niches,
      avoidList: account.avoidList,
      goals: account.goals, updatedAt: new Date().toISOString(),
    },
    recentPosts: recentPosts.map((p) => ({
      id: p.id,
      title: p.title,
      body: p.body,
      tags: p.tags,
      theme: p.theme,
      skeleton: p.skeleton ?? null,
      status: p.status,
      publishedAt: p.publishedAt,
      postNotes: p.postNotes,
      metrics: p.metrics
        ? {
            impressions: p.metrics.impressions ?? 0,
            views: p.metrics.views ?? 0,
            likes: p.metrics.likes ?? 0,
            comments: p.metrics.comments ?? 0,
            saves: p.metrics.saves ?? 0,
            follows: p.metrics.follows ?? 0,
            shares: p.metrics.shares ?? 0,
            coverCtr: p.metrics.coverCtr,
            avgWatchSeconds: p.metrics.avgWatchSeconds,
          }
        : undefined,
    })) as never,
    userInput: '结合最新数据 · 给下一期选题建议',
  });
  const elapsed = ((Date.now() - t0) / 1000).toFixed(1);

  console.log(`✓ 跑完 ${elapsed}s`);
  console.log();
  console.log('=== Analysis ===');
  console.log('Top performers:', result.analysis.topPerformers);
  console.log('Patterns:', result.analysis.patterns);
  console.log('Audience signal:', result.analysis.audienceSignal);
  console.log();
  console.log('=== 3 候选 + 视角分布 ===');

  const angleCounts: Record<string, number> = {};
  for (const [i, p] of result.proposals.entries()) {
    const angle = (p as { angle_category?: string }).angle_category ?? '(未标注)';
    angleCounts[angle] = (angleCounts[angle] ?? 0) + 1;
    console.log(`\n候选 ${i + 1} · 视角=${angle}`);
    console.log(`  topic: ${p.topic}`);
    console.log(`  angle: ${p.angle.slice(0, 80)}...`);
    console.log(`  strength: ${p.predictedStrength}`);
  }

  console.log('\n=== 视角统计 ===');
  for (const [angle, n] of Object.entries(angleCounts)) {
    console.log(`  ${angle}: ${n}`);
  }

  const unique = Object.keys(angleCounts).length;
  console.log(`\n不同视角数: ${unique} / 3`);
  if (unique >= 2) {
    console.log('✅ 视角差异化达标(至少 2 种)');
  } else {
    console.log('❌ 视角差异化失败 · 3 个候选都是同一视角 · prompt 需要再调');
  }

  await prisma.$disconnect();
  process.exit(unique >= 2 ? 0 : 1);
})();
