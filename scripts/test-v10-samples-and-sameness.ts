// 2026-05-20 v10 验证 · 样本注入 + 样板感检测
//
// 4 个测试:
//   T1 · pickSamplesForPrompt 能挑出 2 篇符合 vertical 的样本
//   T2 · formatSamplesAsFewShot 拼出的 prompt 段落完整(含「学节奏不学主题」提示)
//   T3 · sameness-detector 能命中 v9 老样本 post-33 的固定锚点组合
//   T4 · sameness-detector 对新生成的(没撞历史的)样本输出低 score

import { PrismaClient } from '@prisma/client';
import { pickSamplesForPrompt, formatSamplesAsFewShot } from '../lib/human-samples';
import {
  detectOpeningSameness,
  detectAnchorSameness,
  detectEndingSameness,
} from '../lib/sameness-detector';

const prisma = new PrismaClient();

interface TR {
  name: string;
  pass: boolean;
  detail?: string;
}
const results: TR[] = [];
const rec = (n: string, p: boolean, d?: string) => {
  results.push({ name: n, pass: p, detail: d });
  console.log(`  ${p ? '✓' : '✗'} ${n}${d ? ` · ${d}` : ''}`);
};

(async () => {
  console.log('=== v10 样本 + 样板感检测验证 ===\n');

  // ============================================================
  // T1 · pickSamplesForPrompt
  // ============================================================
  console.log('--- T1 · pickSamplesForPrompt(vertical=knowledge_ai) ---');
  const post56 = await prisma.post.findUnique({
    where: { id: 'post-56' },
    select: { accountId: true },
  });
  if (!post56) {
    rec('post-56 存在', false, '跳过');
    process.exit(1);
  }

  const samples = await pickSamplesForPrompt({
    prisma,
    accountId: post56.accountId,
    vertical: 'knowledge_ai',
    count: 2,
  });
  rec(`挑出 2 篇样本 · 实际 ${samples.length}`, samples.length === 2);
  rec(`样本 vertical 都是 knowledge_ai`, samples.every((s) => s.vertical === 'knowledge_ai'));
  rec(`样本 source=seed`, samples.every((s) => s.source === 'seed'));
  console.log(`  样本预览:`);
  for (const s of samples) {
    console.log(`    · [${s.skeleton}/${s.openingStyle}] ${s.title} (${s.body.length} 字)`);
  }

  // ============================================================
  // T2 · formatSamplesAsFewShot
  // ============================================================
  console.log('\n--- T2 · formatSamplesAsFewShot ---');
  const block = formatSamplesAsFewShot(samples);
  rec(`输出非空`, block.length > 100, `${block.length} 字`);
  rec(`含「真实爆款样本」`, block.includes('真实爆款样本'));
  rec(`含「学节奏不学主题」`, block.includes('学节奏不学主题'));
  rec(`含「段落长度剧烈波动」`, block.includes('段落长度剧烈波动'));
  rec(`含「不要抄主题/具体词组/品牌名/设备名」`, block.includes('不要抄主题'));
  rec(`样本 1 标题在 block 里`, block.includes(samples[0].title));
  rec(`样本 2 标题在 block 里`, block.includes(samples[1]?.title ?? ''));

  // ============================================================
  // T3 · sameness-detector 命中 v9 老 post-33 模式
  // ============================================================
  console.log('\n--- T3 · sameness-detector 命中 v9 高频模板 ---');
  // post-33 实际 body 含「上周三晚上6点 + 公司楼下咖啡店 + 13寸MacBook + 8 分钟交稿」
  const v9StyleBody = `我把周报从1小时压到8分钟，靠的不是打字快，是先让AI学会我的口气。
上周三晚上6点，我在公司楼下咖啡店拿着13寸MacBook又试了一遍，8分钟交稿。真省事。
你卡住，多半不是不会写。我试了7次后，周报才稳定。这里有3个坑，一个坑是...
你那边写周报卡在哪一步？评论区聊。`;

  // 模拟 recentBodies(假装已经发过 3 篇类似的)
  const recentBodies = [
    '上周二早上，我在公司工位拿着联想笔记本试了一遍。我现在反着来。试了5次，第3版才稳定。你那边遇到过吗？评论区说。',
    '上周三中午，我在公司工位用钉钉拉了个群。试了4次，最后才搞定。这里有3个坑，第一个坑是没对齐。你怎么看？评论区聊。',
    '上周一晚上，我在公司咖啡店打开MacBook。我试了8次，才稳定下来。反着来才有用。你那边卡在哪？评论区。',
  ];

  const opening = detectOpeningSameness(v9StyleBody, recentBodies);
  const anchor = detectAnchorSameness(v9StyleBody, recentBodies);
  const ending = detectEndingSameness(v9StyleBody, recentBodies);

  rec(`v9 风格 body 开头 sameness 高(>=0.5)`, opening.score >= 0.5, `score=${opening.score} · ${opening.details}`);
  rec(`v9 风格 body 锚点 sameness 高(>=0.4)`, anchor.score >= 0.4, `score=${anchor.score} · ${anchor.details}`);
  rec(`v9 风格 body 结尾 sameness 高(>=0.4)`, ending.score >= 0.4, `score=${ending.score} · ${ending.details}`);
  rec(`命中 v9 模板「试了 N 次」`, opening.hits.some((h) => h.includes('v9 模板') && h.includes('试了')) || anchor.hits.some((h) => h.includes('v9')), '应识别');
  rec(`命中 v9 模板「这里有 3 个坑」 或「反着来」`, opening.hits.some((h) => h.includes('v9 模板')) || anchor.hits.length > 0);
  rec(`命中结尾「评论区聊」高频模板`, ending.hits.some((h) => h.includes('评论区') || h.includes('v9')));

  // ============================================================
  // T4 · sameness-detector 对真实人写样本输出低 score
  // ============================================================
  console.log('\n--- T4 · sameness-detector 对真实样本输出低分 ---');
  const humanSample = await prisma.humanSample.findFirst({
    where: { source: 'seed', manualVerified: true },
  });
  if (!humanSample) {
    rec('找到 seed 样本', false);
  } else {
    // 用这个真实样本 body 跟 v9 recentBodies 对比 · 应该 sameness 很低
    const oH = detectOpeningSameness(humanSample.body, recentBodies);
    const aH = detectAnchorSameness(humanSample.body, recentBodies);
    const eH = detectEndingSameness(humanSample.body, recentBodies);
    rec(`真实样本开头 sameness 低(<0.5)`, oH.score < 0.5, `score=${oH.score} · ${oH.details}`);
    rec(`真实样本锚点 sameness 低(<0.5)`, aH.score < 0.5, `score=${aH.score} · ${aH.details}`);
    rec(`真实样本结尾 sameness 低(<0.5)`, eH.score < 0.5, `score=${eH.score} · ${eH.details}`);
  }

  // ============================================================
  // 汇总
  // ============================================================
  const total = results.length;
  const passed = results.filter((r) => r.pass).length;
  const failed = total - passed;
  console.log('\n============================================================');
  console.log(`  汇总: ${passed}/${total} 通过 · ${failed} 失败`);
  console.log('============================================================');
  if (failed > 0) {
    console.log('\n失败详情:');
    for (const r of results.filter((r) => !r.pass)) {
      console.log(`  ✗ ${r.name}${r.detail ? ` · ${r.detail}` : ''}`);
    }
  }

  await prisma.$disconnect();
  process.exit(failed > 0 ? 1 : 0);
})();
