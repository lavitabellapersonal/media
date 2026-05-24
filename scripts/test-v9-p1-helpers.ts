// 2026-05-20 v9 P1 helpers 验证
//   - P1.7 cesScore 计算 + 分级
//   - P1.9 account-history Top10/Bottom10 输出
//   - P1.10 vertical-module 路由 + prompt 段落

import { PrismaClient } from '@prisma/client';
import { computeCESFromRaw, cesGrade } from '../lib/metrics';
import {
  getAccountTopPosts,
  getAccountBottomPosts,
  formatHistoryAsPrompt,
} from '../lib/account-history';
import { pickVertical, formatVerticalAsPrompt, VERTICAL_MODULES } from '../lib/vertical-module';

const prisma = new PrismaClient();

(async () => {
  console.log('=== v9 P1 helpers 验证 ===\n');

  // P1.7 · CES 计算 + 分级
  console.log('--- P1.7 · CES 计算 + 分级 ---');
  const samples = [
    { likes: 1, saves: 0, comments: 0, shares: 0, follows: 0 },   // 普通
    { likes: 50, saves: 100, comments: 80, shares: 20, follows: 30 }, // 优质
    { likes: 500, saves: 1000, comments: 300, shares: 100, follows: 100 }, // 小爆款
  ];
  for (const s of samples) {
    const ces = computeCESFromRaw(s);
    const g = cesGrade(ces);
    console.log(`  ${JSON.stringify(s)} → CES=${ces} → ${g.emoji} ${g.label}`);
  }
  console.log();

  // P1.9 · Top 10 / Bottom 10 反灌
  console.log('--- P1.9 · Top10/Bottom10 反灌 ---');
  const post = await prisma.post.findUnique({
    where: { id: 'post-56' },
    include: { account: true },
  });
  if (!post) {
    console.error('post-56 不存在');
    process.exit(1);
  }
  const top = await getAccountTopPosts(prisma, post.accountId, 5);
  const bottom = await getAccountBottomPosts(prisma, post.accountId, 5);
  console.log(`  Top 5 个(按 cesScore desc):`);
  for (const [i, p] of top.entries()) {
    console.log(`    ${i + 1}. CES ${Math.round(p.cesScore)} | ${p.skeleton ?? '?'} | ${p.title}`);
  }
  console.log(`  Bottom 5 个(按 cesScore asc):`);
  for (const [i, p] of bottom.entries()) {
    console.log(`    ${i + 1}. CES ${Math.round(p.cesScore)} | ${p.skeleton ?? '?'} | ${p.title}`);
  }
  console.log();

  console.log('  formatHistoryAsPrompt 输出预览(注入 LLM prompt 的内容):');
  const histBlock = formatHistoryAsPrompt({ topPosts: top, bottomPosts: bottom });
  console.log(histBlock.slice(0, 600) + '...');
  console.log();

  // P1.10 · 赛道路由 + vertical prompt
  console.log('--- P1.10 · 赛道路由 + vertical prompt ---');
  console.log(`  account.niches: ${JSON.stringify(post.account.niches)}`);
  const vertical = pickVertical(post.account.niches);
  console.log(`  路由结果: ${vertical} (${VERTICAL_MODULES[vertical].emoji} ${VERTICAL_MODULES[vertical].label})`);
  console.log();
  console.log('  formatVerticalAsPrompt 输出(注入 proposeTitles):');
  console.log(formatVerticalAsPrompt(vertical));
  console.log();

  // 测其他 niches 的路由
  console.log('--- 路由匹配测试 ---');
  const testCases: Array<{ niches: string[]; expected: string }> = [
    { niches: ['美妆 / 护肤'], expected: 'beauty' },
    { niches: ['日本旅行攻略'], expected: 'travel' },
    { niches: ['减脂餐 / 烤箱菜谱'], expected: 'food' },
    { niches: ['穿搭 / OOTD'], expected: 'fashion' },
    { niches: ['辅食 / 育儿'], expected: 'baby' },
    { niches: ['家居改造'], expected: 'home' },
    { niches: ['健身打卡'], expected: 'fitness' },
    { niches: ['AI 写周报'], expected: 'knowledge_ai' },
    { niches: ['随便瞎写'], expected: 'generic' },
  ];
  let allOk = true;
  for (const { niches, expected } of testCases) {
    const got = pickVertical(niches);
    const ok = got === expected;
    allOk = allOk && ok;
    console.log(`  ${ok ? '✓' : '✗'} ${niches} → ${got} (expected ${expected})`);
  }

  await prisma.$disconnect();
  console.log(allOk ? '\n✅ P1 helpers 全测过' : '\n⚠️ P1 helpers 有失败');
})();
