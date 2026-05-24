// 2026-05-20 v10 vs v9 实测对比
// 选 post-54(case_study / image_ai · 跨部门口头确认留痕)做 dry-run:
//   1. 读老 v9 生成的 body
//   2. 调 v10 generateFromTopic(注入 humanSamplesBlock)生成新 body
//   3. 不写库 · 只打印对比 + 跑 sameness-detector 量化差异

import { PrismaClient } from '@prisma/client';
import { generateFromTopic } from '../lib/ai';
import { pickSamplesForPrompt, formatSamplesAsFewShot } from '../lib/human-samples';
import { pickVertical } from '../lib/vertical-module';
import {
  detectOpeningSameness,
  detectAnchorSameness,
  detectEndingSameness,
} from '../lib/sameness-detector';
import type { Skeleton } from '../lib/types';

const TEST_POST_ID = 'post-54';
const prisma = new PrismaClient();

function stats(body: string) {
  const paragraphs = body.split(/\n\s*\n/).filter(Boolean);
  const sentences = body
    .split(/[。!?！？\n]/)
    .map((s) => s.trim())
    .filter(Boolean);
  const sentLens = sentences.map((s) => [...s].length);
  const paraLens = paragraphs.map((p) => [...p].length);
  const shortSentences = sentLens.filter((l) => l <= 8).length;
  return {
    总字数: [...body].length,
    段落数: paragraphs.length,
    最短段落: Math.min(...paraLens),
    最长段落: Math.max(...paraLens),
    段落字数中位: paraLens.sort((a, b) => a - b)[Math.floor(paraLens.length / 2)],
    句子数: sentences.length,
    短句数: shortSentences,
    短句占比: `${((shortSentences / sentences.length) * 100).toFixed(1)}%`,
    平均句长: Math.round(sentLens.reduce((s, x) => s + x, 0) / sentences.length),
  };
}

function countTokens(body: string, tokens: string[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const t of tokens) {
    const re = new RegExp(t, 'g');
    const m = body.match(re);
    out[t] = m ? m.length : 0;
  }
  return out;
}

(async () => {
  console.log('============================================================');
  console.log('  v10 vs v9 实测对比 · post-54 · dry-run(不写库)');
  console.log('============================================================\n');

  const post = await prisma.post.findUnique({ where: { id: TEST_POST_ID } });
  if (!post) {
    console.error('❌ post-54 不存在');
    process.exit(1);
  }
  const oldBody = post.body;
  console.log(`📌 测试 post: ${post.id} · ${post.title}`);
  console.log(`   skeleton: ${post.skeleton} · contentForm: ${post.contentForm}`);
  console.log(`   brief.topic: ${(post.brief as { topic?: string })?.topic}`);
  console.log(`   v9 旧 body 字数: ${[...oldBody].length}\n`);

  // 取账号 + niches 路由 vertical
  const account = await prisma.account.findUnique({
    where: { id: post.accountId },
    select: { niches: true, name: true },
  });
  const vertical = pickVertical(account?.niches ?? []);
  console.log(`📂 路由 vertical: ${vertical}`);

  // 取 v10 样本块
  const samples = await pickSamplesForPrompt({
    prisma,
    accountId: post.accountId,
    vertical,
    skeleton: post.skeleton ?? undefined,
    count: 2,
  });
  console.log(`📚 注入 ${samples.length} 篇真实样本:`);
  for (const s of samples) {
    console.log(`   · [${s.skeleton}/${s.openingStyle}] ${s.title}`);
  }
  const humanSamplesBlock = formatSamplesAsFewShot(samples);
  console.log(`   样本块字数: ${humanSamplesBlock.length}\n`);

  // 取 recentOpenings · 排除自己
  const recentPosts = await prisma.post.findMany({
    where: {
      accountId: post.accountId,
      body: { not: '' },
      NOT: { id: TEST_POST_ID },
    },
    orderBy: { updatedAt: 'desc' },
    take: 5,
    select: { body: true },
  });
  const recentOpenings = recentPosts.map((p) => (p.body ?? '').slice(0, 100)).filter(Boolean);
  console.log(`📝 注入 ${recentOpenings.length} 篇 recent openings 给 LLM 看「不要复用什么」\n`);

  console.log('🚀 调 generateFromTopic(v10 · 含 humanSamplesBlock + softer prompt) ...\n');

  // 构 richTopic(同 generatePost 的逻辑)
  const briefObj = post.brief as Record<string, unknown> | null;
  const topic = String(briefObj?.topic ?? post.title);
  const angle = String(briefObj?.angle ?? '');
  const points = Array.isArray(briefObj?.points) ? (briefObj.points as unknown[]).map(String) : [];
  const audience = String(briefObj?.audience ?? '');
  const richTopic = [
    topic,
    angle ? `角度：${angle}` : '',
    points.length ? `要点：\n${points.map((p) => `- ${p}`).join('\n')}` : '',
    audience ? `受众：${audience}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  const skel = post.skeleton?.replace(/_/g, '-') as Skeleton | undefined;

  const t0 = Date.now();
  const result = await generateFromTopic(
    richTopic,
    'warm-minimal',
    5,
    skel,
    recentOpenings,
    humanSamplesBlock,
  );
  const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
  const newBody = result.body;

  console.log(`✓ 生成耗时 ${elapsed}s · 新 body 字数 ${[...newBody].length} · 重写 ${result.retries} 次\n`);

  // ============================================================
  // 对比报告
  // ============================================================
  console.log('============================================================');
  console.log('  📊 节奏统计对比');
  console.log('============================================================');
  console.log('\nv9 旧 body:');
  console.table(stats(oldBody));
  console.log('\nv10 新 body:');
  console.table(stats(newBody));

  // v9 高频锚点 token 检测
  const v9HighFreqTokens = [
    '上周二',
    '上周三',
    '公司工位',
    '联想笔记本',
    'MacBook',
    '试了',
    '反着来',
    '3 个坑',
    '评论区聊',
    '你那边',
  ];
  console.log('\n============================================================');
  console.log('  🚨 v9 高频 token 命中(越少越好)');
  console.log('============================================================');
  const oldHits = countTokens(oldBody, v9HighFreqTokens);
  const newHits = countTokens(newBody, v9HighFreqTokens);
  const rows = v9HighFreqTokens.map((t) => ({
    token: t,
    'v9 老': oldHits[t],
    'v10 新': newHits[t],
    变化: newHits[t] - oldHits[t] === 0 ? '·' : `${newHits[t] > oldHits[t] ? '+' : ''}${newHits[t] - oldHits[t]}`,
  }));
  console.table(rows);

  // sameness vs recentBodies(看 v10 新 body 是不是跟近期低重合)
  const recentBodies = recentPosts.map((p) => p.body ?? '').filter(Boolean);
  const oSim = detectOpeningSameness(newBody, recentBodies);
  const aSim = detectAnchorSameness(newBody, recentBodies);
  const eSim = detectEndingSameness(newBody, recentBodies);
  console.log('\n============================================================');
  console.log('  🎯 v10 新 body 样板感检测(vs 近 5 篇)');
  console.log('============================================================');
  console.log(`  开头 sameness: ${oSim.score.toFixed(2)} · ${oSim.details}`);
  console.log(`  锚点 sameness: ${aSim.score.toFixed(2)} · ${aSim.details}`);
  console.log(`  结尾 sameness: ${eSim.score.toFixed(2)} · ${eSim.details}`);
  const maxSim = Math.max(oSim.score, aSim.score, eSim.score);
  console.log(`  最大样板感: ${maxSim.toFixed(2)} ${maxSim >= 0.6 ? '⚠️ 命中阈值' : '✓ 通过'}`);

  // 也对比 v9 老 body 的样板感(应该比 v10 更高 · 因为它就是 v9 时代的)
  const oSimOld = detectOpeningSameness(oldBody, recentBodies);
  const aSimOld = detectAnchorSameness(oldBody, recentBodies);
  const eSimOld = detectEndingSameness(oldBody, recentBodies);
  console.log('\n(对照)v9 老 body 样板感:');
  console.log(`  开头 ${oSimOld.score.toFixed(2)} · 锚点 ${aSimOld.score.toFixed(2)} · 结尾 ${eSimOld.score.toFixed(2)}`);

  // critic 评分
  if (result.critic) {
    console.log('\n============================================================');
    console.log('  📈 v10 critic 综合评分');
    console.log('============================================================');
    const c = result.critic;
    console.log(`  总分: ${c.totalScore}/100`);
    console.log(`  各维度: ${JSON.stringify(c.scores)}`);
  }

  // ============================================================
  // 完整 body 对比 · 用户看
  // ============================================================
  console.log('\n============================================================');
  console.log('  📄 v9 老 body(原文)');
  console.log('============================================================');
  console.log(oldBody);
  console.log('\n============================================================');
  console.log('  📄 v10 新 body(本次生成)');
  console.log('============================================================');
  console.log(newBody);

  // selfCheck 数据
  if (result.selfCheck) {
    console.log('\n============================================================');
    console.log('  🔍 v10 selfCheck(LLM 自己标的)');
    console.log('============================================================');
    console.log(JSON.stringify(result.selfCheck, null, 2));
  }

  await prisma.$disconnect();
  console.log('\n✅ dry-run 完成 · 老 post 数据未变');
})();
