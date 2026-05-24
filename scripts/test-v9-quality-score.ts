// 2026-05-20 v9 P0 端到端验证 · 跑 scorePostForPublish on post-56
// post-56 "第一次用OpenClaw,我差点交假结论" · brief.skeleton=anti_tutorial · 完整 body
//
// 跑法:
//   cd /Users/weiqi/xiaohongshu/system-v3
//   npx tsx scripts/test-v9-quality-score.ts

import { PrismaClient } from '@prisma/client';
import { buildQualityTools } from '../src/agents/tools/quality';
import type { AgentCtx } from '../src/agents/types';

const TEST_POST_ID = 'post-56';
const prisma = new PrismaClient();

(async () => {
  console.log('=== v9 P0.6 · scorePostForPublish 端到端测试 ===');
  console.log('test post:', TEST_POST_ID);

  const post = await prisma.post.findUnique({ where: { id: TEST_POST_ID } });
  if (!post) {
    console.error('❌ post-56 不存在');
    process.exit(1);
  }

  console.log('title:', post.title);
  console.log('skeleton:', post.skeleton);
  console.log('bodyLen:', post.body?.length ?? 0);
  console.log('contentForm:', post.contentForm, '/ videoType:', post.videoType);

  const ctx = {
    prisma,
    accountId: post.accountId,
    userId: 'test-user',
    runId: `test-${Date.now()}`,
    sessionId: `test-sess-${Date.now()}`,
    currentStepIndex: 0,
  } as unknown as AgentCtx;

  const tools = buildQualityTools(ctx);
  console.log('\navailable tools:', Object.keys(tools));

  try {
    const result = await (tools.scorePostForPublish as any).execute({
      postId: TEST_POST_ID,
    });
    console.log('\n========== 评分结果 ==========');
    console.log(`总分:  ${result.total}/100 (${result.grade} 级)`);
    console.log(`阈值:  ${result.total < 70 ? '⚠️ 黄牌 < 70' : result.total >= 85 ? '✨ A 级 ≥ 85' : '✅ B 级'}`);
    console.log('\n9 维度分数:');
    console.table(result.dimensions);

    console.log('\n主要扣分(topIssues):');
    for (const [i, issue] of result.topIssues.entries()) {
      console.log(`  ${i + 1}. ${issue}`);
    }

    console.log('\n修改建议(topSuggestions):');
    for (const [i, sug] of result.topSuggestions.entries()) {
      console.log(`  ${i + 1}. ${sug}`);
    }

    console.log('\nagent 推荐:', result.recommendation);

    // 验证写库
    const updated = await prisma.post.findUnique({ where: { id: TEST_POST_ID }, select: { qualityScore: true } });
    const stored = updated?.qualityScore as { total?: number } | null;
    console.log('\n✓ 写库验证:', stored?.total !== undefined ? `post.qualityScore.total = ${stored.total}` : '❌ 没写库');

  } catch (e) {
    console.error('❌ scorePostForPublish failed:', e instanceof Error ? e.message : e);
  }

  await prisma.$disconnect();
})();
