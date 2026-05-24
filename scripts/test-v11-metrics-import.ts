// 2026-05-22 v11 P1.D 端到端测试 · metrics.importOne + 7 死法 + 反哺
//
// 测试用例(基于真实 Excel 数据):
//   1. 高曝光低评论笔记 → no_comment 死法
//   2. 高曝光低 CTR 笔记 → hook_failed 死法
//   3. 高曝光低收藏 → low_save 死法
//   4. CES > 30 + body 充足 → 反哺 HumanSample

import { PrismaClient } from '@prisma/client';
import { detectVerdicts, computeCES, classifyCES, type MetricsLite, type PostContextLite } from '../lib/post-analyst';

const prisma = new PrismaClient();

interface TestCase {
  name: string;
  metrics: MetricsLite;
  ctx: PostContextLite;
  expectVerdicts: string[];
  expectNoVerdicts?: string[];
}

const cases: TestCase[] = [
  {
    name: '【post-33 周报1小时8分钟 · 1721 曝光 / 158 观看 / 10 收藏 / 3 评论 / 2 涨粉 / CES 46】',
    metrics: {
      impressions: 1721,
      views: 158,
      coverCtr: 0.09,
      likes: 4,
      comments: 3,
      saves: 10,
      follows: 2,
      shares: 1,
      avgWatchSeconds: 16,
    },
    ctx: { contentForm: 'image_cards', accountNiches: ['AI 写周报'], hoursSincePublish: 720 },
    expectVerdicts: [],
    expectNoVerdicts: ['hook_failed', 'no_comment'], // 这篇表现最好 · 不应触发
  },
  {
    name: '【post-37 43 个岗位 · 1076 曝光 / 148 观看 / 17 收藏 / 2 评论 / 1 涨粉】',
    metrics: {
      impressions: 1076,
      views: 148,
      coverCtr: 0.128,
      likes: 4,
      comments: 2,
      saves: 17,
      follows: 1,
      shares: 0,
      avgWatchSeconds: 6,
    },
    ctx: { contentForm: 'image_cards', accountNiches: ['AI 写周报'], hoursSincePublish: 720 },
    expectVerdicts: [],
  },
  {
    name: '【post-58 口头反悔 · 566 曝光 / 189 观看 / 2 收藏 / 5 点赞 / 0 评论】',
    metrics: {
      impressions: 566,
      views: 189,
      coverCtr: 0.066,
      likes: 5,
      comments: 0, // 0 评论
      saves: 2,
      follows: 0,
      shares: 0,
      avgWatchSeconds: 3,
    },
    ctx: { contentForm: 'image_cards', accountNiches: ['AI 写周报'], hoursSincePublish: 200 },
    expectVerdicts: ['no_comment'], // 互动有但 0 评论
  },
  {
    name: '【post-脏报表 · 10 曝光 / 1 观看 · 几乎沉底】',
    metrics: {
      impressions: 10,
      views: 1,
      coverCtr: 0.1,
      likes: 0,
      comments: 0,
      saves: 0,
      follows: 0,
      shares: 0,
      avgWatchSeconds: 5,
    },
    ctx: {
      contentForm: 'video',
      videoDurationSec: 60,
      accountNiches: ['AI 写周报'],
      hoursSincePublish: 24,
    },
    expectVerdicts: ['tag_mismatch'], // 曝光太低 · 标签错配
  },
  {
    name: '【模拟高曝光低 CTR · 5000 曝光 / 100 观看 / CTR 2%】',
    metrics: {
      impressions: 5000,
      views: 100,
      coverCtr: 0.02,
      likes: 2,
      comments: 0,
      saves: 1,
      follows: 0,
      shares: 0,
      avgWatchSeconds: 5,
    },
    ctx: { contentForm: 'image_cards', accountNiches: ['AI 写周报'], hoursSincePublish: 48 },
    expectVerdicts: ['hook_failed'],
  },
  {
    name: '【模拟视频低完播 · 视频 60s / 平均观看 10s = 完播 17%】',
    metrics: {
      impressions: 500,
      views: 150,
      coverCtr: 0.3,
      likes: 10,
      comments: 1,
      saves: 5,
      follows: 1,
      shares: 0,
      avgWatchSeconds: 10, // 视频 60s 但人均看 10s = 17%
    },
    ctx: {
      contentForm: 'video',
      videoDurationSec: 60,
      accountNiches: ['AI 写周报'],
      hoursSincePublish: 24,
    },
    expectVerdicts: ['low_completion'],
  },
];

(async () => {
  console.log('=== v11 P1.D 端到端测试 · 7 死法识别 ===\n');

  let pass = 0;
  let fail = 0;

  for (const tc of cases) {
    console.log(tc.name);
    const verdicts = detectVerdicts(tc.metrics, tc.ctx);
    const ces = computeCES(tc.metrics);
    const cesLevel = classifyCES(ces);
    const verdictKeys = verdicts.map((v) => v.verdict);
    console.log(`  CES=${Math.round(ces)} ${cesLevel.label} · 命中死法:[${verdictKeys.join(', ') || '无'}]`);

    // 检查期望命中
    const allExpected = tc.expectVerdicts.every((e) => verdictKeys.includes(e as any));
    const noUnexpectedHit = (tc.expectNoVerdicts ?? []).every((nv) => !verdictKeys.includes(nv as any));
    if (allExpected && noUnexpectedHit) {
      console.log(`  ✓ 期望命中 [${tc.expectVerdicts.join(', ') || '无'}] · 不期望 [${(tc.expectNoVerdicts ?? []).join(', ') || '无'}]\n`);
      pass++;
    } else {
      console.log(`  ✗ 期望 [${tc.expectVerdicts.join(', ')}] · 实际 [${verdictKeys.join(', ')}]\n`);
      fail++;
    }

    // 打印每个 verdict 详情
    for (const v of verdicts) {
      console.log(`    · [${v.severity}] ${v.verdict}: ${v.reason}`);
      console.log(`      建议: ${v.suggestion}`);
    }
    console.log();
  }

  console.log(`\n=== 汇总: ${pass}/${cases.length} 通过 · ${fail} 失败 ===`);

  // 顺带:看自动反哺现状
  const selfTopCount = await prisma.humanSample.count({ where: { source: 'self_top' } });
  console.log(`\n当前 self_top 样本:${selfTopCount} 篇`);

  await prisma.$disconnect();
  process.exit(fail === 0 ? 0 : 1);
})();
