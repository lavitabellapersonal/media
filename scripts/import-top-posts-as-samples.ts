// 2026-05-22 v11 P0.A · 把账号 Top 历史笔记入 HumanSample(source='self_top')
//
// 作用:让 LLM 看自家账号过去表现好的笔记当 few-shot 样本
// 跟 seed-human-samples.ts(全局共享通用样本)是互补关系:
//   - seed:全局 · 不分账号 · accountId=null
//   - self_top:本账号 · 看自己历史 · accountId=<具体>
//
// 跑法:
//   cd /Users/weiqi/xiaohongshu/system-v3
//   npx tsx scripts/import-top-posts-as-samples.ts
//
// 标准:
//   - CES > 30(高互动)
//   - body 非空(image_cards 笔记 body 是空的 · 跳过)
//   - 自动识别 vertical / skeleton / openingStyle(可粗略 · 后续可手工调)

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// 粗判开头风格(看前 30 字)· 跟 v10 sameness-detector 的 5 种保持一致
function detectOpeningStyle(body: string): string | null {
  const head = body.slice(0, 30);
  if (/^\d|^[一二三四五六七八九十]/.test(head)) return '数字钩子';
  if (/差点|居然|没想到|反而|竟然|真的|笑死|破防/.test(head)) return '反差吐槽';
  if (/^[别不要].{0,3}[在][没X]?/.test(head) || /^别.{0,5}了/.test(head)) return '痛点提问';
  if (/你/.test(head) && /[?？]/.test(head)) return '痛点提问';
  if (/上(周|月|个|次)|今[早天晚]|昨晚|早上|下午|晚上|凌晨/.test(head)) return '场景叙事';
  if (/^[把让用]/.test(head) || /^第.次/.test(head)) return '直接动作';
  return '场景叙事';
}

// 粗判 vertical(从标题 + body 关键词)· 默认 knowledge_ai
function detectVertical(text: string): string {
  const t = text.toLowerCase();
  if (/ai|chatgpt|claude|cursor|工具|prompt|excel|周报|汇报|职场|简历|面试|岗位|jd/.test(t)) {
    return 'knowledge_ai';
  }
  if (/美妆|护肤|彩妆|口红|底妆|气垫|防晒/.test(t)) return 'beauty';
  if (/旅行|出行|攻略|目的地/.test(t)) return 'travel';
  if (/美食|食谱|烹饪|菜谱|减脂餐|早餐/.test(t)) return 'food';
  if (/穿搭|ootd|搭配|连衣裙/.test(t)) return 'fashion';
  return 'knowledge_ai';
}

(async () => {
  // 1. 找 CES > 30 + body 非空 + status=published 的笔记
  const posts = await prisma.post.findMany({
    where: {
      status: 'published',
      body: { not: '' },
      metrics: { is: { cesScore: { gt: 30 } } },
    },
    include: { metrics: true },
    orderBy: { publishedAt: 'desc' },
  });

  // 进一步 filter:body 长度 ≥ 200 字(图卡笔记 body 空)
  const candidates = posts.filter((p) => (p.body ?? '').length >= 200);

  console.log(`找到 ${posts.length} 篇 CES > 30 已发布笔记 · 其中 ${candidates.length} 篇 body ≥ 200 字`);

  let created = 0;
  let skipped = 0;
  for (const post of candidates) {
    // 去重:source='self_top' + title 唯一
    const existing = await prisma.humanSample.findFirst({
      where: { source: 'self_top', title: post.title, accountId: post.accountId },
    });
    if (existing) {
      console.log(`  ↩ skip "${post.title}"(已存在 sample ${existing.id.slice(-12)})`);
      skipped++;
      continue;
    }

    const vertical = detectVertical(post.title + ' ' + post.body.slice(0, 200));
    const openingStyle = detectOpeningStyle(post.body);
    const ces = post.metrics?.cesScore ?? 0;

    const sample = await prisma.humanSample.create({
      data: {
        accountId: post.accountId, // 本账号专属
        source: 'self_top',
        vertical,
        skeleton: post.skeleton ?? null, // post.skeleton 字段(prisma 已存)
        openingStyle,
        title: post.title,
        body: post.body.slice(0, 1500), // 截 1500 字
        ces,
        saves: post.metrics?.saves ?? null,
        notes: `自动反哺 · 来源 post.id=${post.id} · CES=${Math.round(ces)}`,
        manualVerified: true, // 已被数据证明 · 直接参与 few-shot
        enabled: true,
      },
    });
    console.log(
      `  ✓ created "${sample.title}" · vertical=${vertical} · skeleton=${sample.skeleton} · ` +
        `opening=${openingStyle} · CES=${Math.round(ces)} · body ${sample.body.length} 字`,
    );
    created++;
  }

  // 验证
  const totalSelfTop = await prisma.humanSample.count({ where: { source: 'self_top' } });
  console.log(`\n✓ 新增 ${created} · 跳过 ${skipped}(已存在)· 当前 self_top 样本总计 ${totalSelfTop} 篇`);

  await prisma.$disconnect();
})();
