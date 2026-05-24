// 2026-05-16 v1 · 正文去套路化验证脚本
//
// 用法:
//   cd /Users/weiqi/xiaohongshu/system-v3
//   npx tsx scripts/verify-diversity.ts <postId>
//
// 做什么:
//   1. 读 post 的 brief / theme / skeleton
//   2. 调 generateFromTopic 3 次(同 brief),打印 3 篇 body 前 80 字 + 命中锚点
//   3. 抓账号最近 5 篇 published body,做开头相似度 Jaccard 矩阵
//   4. 标记重复度 ≥ 0.5 的 pair

import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { generateFromTopic } from '../lib/ai';
import type { ThemeId, Skeleton } from '../lib/types';

const prisma = new PrismaClient();

function extractAnchorTriple(text: string): {
  time?: string;
  device?: string;
  place?: string;
} {
  const time = text.match(
    /上?周[一二三四五六日天]|昨[晚天]|今[早天晚]|凌晨|中午|下午|晚上|早上|\d{1,2}[点:：]\d{0,2}/,
  )?.[0];
  const device = text.match(
    /(MacBook|iPhone|iPad|华为|联想|戴尔|笔记本|Claude|GPT|ChatGPT|Notion|飞书|钉钉|腾讯会议|Excel|PPT|Word|Cursor|VS Code)/i,
  )?.[0];
  const place = text.match(
    /(咖啡[店厅馆]|公司|家里|工位|地铁|高铁|食堂|酒店|出差|公园|办公室)/,
  )?.[0];
  return { time, device, place };
}

function jaccard(a: string, b: string): number {
  const tokA = new Set(a.match(/[一-龥a-zA-Z0-9]+/g) ?? []);
  const tokB = new Set(b.match(/[一-龥a-zA-Z0-9]+/g) ?? []);
  if (tokA.size === 0 || tokB.size === 0) return 0;
  let inter = 0;
  for (const t of tokA) if (tokB.has(t)) inter++;
  return inter / (tokA.size + tokB.size - inter);
}

async function main() {
  const postId = process.argv[2];
  if (!postId) {
    console.error('Usage: npx tsx scripts/verify-diversity.ts <postId>');
    process.exit(1);
  }

  const post = await prisma.post.findUnique({
    where: { id: postId },
    select: {
      id: true,
      accountId: true,
      title: true,
      theme: true,
      skeleton: true,
      brief: true,
    },
  });
  if (!post) {
    console.error(`Post ${postId} not found`);
    process.exit(1);
  }

  console.log(`=== 测试 post ${postId} · 同 brief 跑 3 次看开头是否多样化 ===\n`);

  // 拿历史开头(给 generateFromTopic 注入)
  const recent = await prisma.post.findMany({
    where: {
      accountId: post.accountId,
      status: 'published',
      id: { not: postId },
    },
    orderBy: { publishedAt: 'desc' },
    take: 5,
    select: { body: true },
  });
  const recentOpenings = recent
    .map((p) => (p.body ?? '').slice(0, 100))
    .filter((s) => s.length > 0);

  console.log(`【历史已发开头 ${recentOpenings.length} 篇】注入 prompt 让 LLM 避免复用`);
  recentOpenings.forEach((s, i) => console.log(`  ${i + 1}. ${s.slice(0, 60)}…`));

  const topic =
    typeof post.brief === 'object' && post.brief !== null && 'topic' in post.brief
      ? String((post.brief as Record<string, unknown>).topic)
      : post.title;
  const theme = post.theme as ThemeId;
  const skeleton = (post.skeleton as Skeleton | null) ?? undefined;

  console.log(`\n【topic】${topic}\n【theme】${theme} · 【skeleton】${skeleton ?? '(无)'}\n`);

  const runs: { body: string; openingFormula: ReturnType<typeof extractAnchorTriple>; opening80: string }[] = [];
  for (let i = 1; i <= 3; i++) {
    console.log(`\n--- Run ${i}/3 (生成中,30-60 秒) ---`);
    const t0 = Date.now();
    try {
      const result = await generateFromTopic(topic, theme, 5, skeleton, recentOpenings);
      const dt = Date.now() - t0;
      const opening80 = result.body.slice(0, 80);
      const formula = extractAnchorTriple(result.body.slice(0, 150));
      const formulaSlots = (formula.time ? 1 : 0) + (formula.device ? 1 : 0) + (formula.place ? 1 : 0);
      runs.push({ body: result.body, openingFormula: formula, opening80 });
      console.log(`  耗时 ${dt}ms · critic.totalScore=${result.critic?.totalScore ?? 'N/A'}`);
      console.log(`  开头 80 字: ${opening80.replace(/\n/g, ' ')}…`);
      console.log(`  锚点 triple: 时间=${formula.time ?? '-'} 设备=${formula.device ?? '-'} 地点=${formula.place ?? '-'}`);
      console.log(`  套路 slot: ${formulaSlots}/3 ${formulaSlots >= 2 ? '⚠️ 仍用套路' : '✓ 不套路'}`);
    } catch (e) {
      console.error(`  ❌ generateFromTopic 失败: ${e instanceof Error ? e.message : e}`);
    }
  }

  if (runs.length >= 2) {
    console.log('\n--- 3 次之间 Jaccard 相似度矩阵(开头 100 字 token 集合) ---');
    for (let i = 0; i < runs.length; i++) {
      for (let j = i + 1; j < runs.length; j++) {
        const sim = jaccard(runs[i].body.slice(0, 100), runs[j].body.slice(0, 100));
        const flag = sim >= 0.5 ? ' ⚠️ 高相似' : sim >= 0.3 ? ' ⚠ 中相似' : ' ✓ 低相似';
      console.log(`  run${i + 1} vs run${j + 1}: ${sim.toFixed(3)}${flag}`);
      }
    }

    console.log('\n--- 跟历史 5 篇相似度(任一 ≥ 0.5 算撞 history) ---');
    for (let i = 0; i < runs.length; i++) {
      const maxSim = Math.max(0, ...recentOpenings.map((h) => jaccard(runs[i].body.slice(0, 100), h)));
      const flag = maxSim >= 0.5 ? ' ⚠️ 撞 history' : ' ✓ ok';
      console.log(`  run${i + 1} vs history max: ${maxSim.toFixed(3)}${flag}`);
    }
  }

  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  prisma.$disconnect();
  process.exit(1);
});
