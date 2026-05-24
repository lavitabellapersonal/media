// 2026-05-20 v10 · 读 seeds/human-samples.json 入库 HumanSample 表
//
// 跑法:
//   cd /Users/weiqi/xiaohongshu/system-v3
//   npx tsx scripts/seed-human-samples.ts
//
// 幂等:用 (source + title) 做去重 key · 重复跑不会重复入库

import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';

interface SeedRow {
  title: string;
  body: string;
  vertical: string;
  skeleton?: string;
  openingStyle?: string;
  notes?: string;
}

const prisma = new PrismaClient();

(async () => {
  const file = path.join(process.cwd(), 'seeds', 'human-samples.json');
  const raw = fs.readFileSync(file, 'utf8');
  const rows = JSON.parse(raw) as SeedRow[];
  console.log(`读 ${rows.length} 篇种子 · 准备入库...`);

  let created = 0;
  let skipped = 0;

  for (const row of rows) {
    // 去重 key:source + title(seed 种子的 title 应唯一)
    const existing = await prisma.humanSample.findFirst({
      where: { source: 'seed', title: row.title },
    });
    if (existing) {
      // 已存在 · 跳过(若要 update · 改成 prisma.humanSample.update)
      skipped++;
      continue;
    }
    await prisma.humanSample.create({
      data: {
        accountId: null, // seed 全局共享
        source: 'seed',
        vertical: row.vertical,
        skeleton: row.skeleton ?? null,
        openingStyle: row.openingStyle ?? null,
        title: row.title,
        body: row.body,
        ces: null,
        saves: null,
        notes: row.notes ?? null,
        manualVerified: true, // seed 默认已审核 · 直接参与 few-shot
        enabled: true,
      },
    });
    created++;
  }

  // 验证写入结果
  const total = await prisma.humanSample.count();
  const verticals = await prisma.humanSample.groupBy({
    by: ['vertical'],
    _count: true,
  });
  const skeletons = await prisma.humanSample.groupBy({
    by: ['skeleton'],
    _count: true,
  });
  const openings = await prisma.humanSample.groupBy({
    by: ['openingStyle'],
    _count: true,
  });

  console.log();
  console.log(`✓ 新增 ${created} 篇 · 跳过 ${skipped} 篇(已存在)`);
  console.log(`✓ DB 总计 ${total} 篇 HumanSample`);
  console.log();
  console.log('vertical 分布:');
  for (const v of verticals) console.log(`  ${v.vertical}: ${v._count}`);
  console.log('skeleton 分布:');
  for (const s of skeletons) console.log(`  ${s.skeleton ?? '(null)'}: ${s._count}`);
  console.log('openingStyle 分布:');
  for (const o of openings) console.log(`  ${o.openingStyle ?? '(null)'}: ${o._count}`);

  await prisma.$disconnect();
})();
