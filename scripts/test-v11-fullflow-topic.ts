// 2026-05-24 v11 端到端测试 · 全链路选题流程
//
// 模拟 agent 工作流:
//   1. 取最新 global daily Top 20(模拟 listXhsTrendSnapshots 调用)
//   2. 取账号历史 published(模拟 listRecentPublishedPosts)
//   3. 把热点 + 历史拼到 LLM prompt(模拟 agent 写 userMessage)
//   4. LLM 出 6 候选 · 检查:
//        a) 视角差异化(7 种里覆盖 ≥ 4)
//        b) 跨垂直引用(应该有候选明确借鉴 global daily 的非本账号 niche 热点 · 比如健身/美妆)
//        c) 工具实战占比 ≤ 50%

import { PrismaClient } from '@prisma/client';
import { callChatAPI } from '../lib/ai';

const prisma = new PrismaClient();

const FULL_FLOW_PROMPT = `你是「奇哥讲AI」账号的内容策略师。你的任务是结合**账号定位、历史发布数据、小红书今日全平台 Top 热点**,提出下一期的 6 个候选选题。

## ★ 输入会包含 3 块

1. **账号定位**:positioning / niches / 受众 / 调性
2. **历史 Top 笔记**:你账号过去表现最好的笔记(学钩子结构,不抄主题)
3. **今日小红书全平台 Top 20**:跨垂直的热门标题(从美妆/健身/职场/旅行/...各类目)

## ★ 视角(angle)差异化硬约束

6 个候选必须用**不同视角**(不能 3 个以上是同一种)。7 种视角任选:

1. 🛠 **tool_realworld** 工具实战:「我用 X 做了 Y」第一人称 + 教操作
2. 📖 **story_reflection** 复盘故事:弱工具 · 情绪/教训为主
3. 🧠 **methodology** 方法论 / 框架:脱离工具 · 讲底层原理
4. 📊 **industry_observation** 行业观察:数据 + 观点 · 谈趋势不教用法
5. 🆚 **comparison** 横向对比 / 评测:多对象 · 教「选哪个」
6. ⚠️ **counter_consensus** 反共识 / 警示:「别再 X 了」「大家说 X · 其实 Y」
7. 💬 **qa_interactive** 真实问答 / 互动:Q&A 结构 · 引发评论

**6 个候选必须覆盖至少 4 种不同视角** · **不允许 3 个以上是 tool_realworld**

## ★ 跨垂直信号利用

今日 Top 20 里有美妆/健身/旅行/家居等其他类目热点 · 你账号定位是「职场 AI」 · 但可以:
- **借鉴句式结构**(比如健身的「三个月瘦22斤」可以学成「三个月省 X 小时」)
- **借鉴情绪锚点**(美妆的「平价 20 块」可以学成「免费 / 0 成本工具」)
- **借鉴反差词**(「躺着就能练」可以学成「不开会议就能跟进」)

每个候选输出时 · 如果有借鉴 Top 20 某条 · 必须显式标 📌 借鉴热点:《xxx》— 借鉴它的 [句式/反差词/情绪]

## ★ 输出严格 JSON · 不要 markdown

{
  "patterns": "你账号 TOP 笔记规律(1-2 句)",
  "topicNarrowness": "对比上次窄选题(全是「我用 AI 在职场做 X」)· 这次怎么避免",
  "proposals": [
    {
      "topic": "标题(具体场景 + 数字 / 反差)",
      "angle_category": "tool_realworld",
      "angle": "切入角度(2-3 句)",
      "borrowed_from_hotspot": "📌 借鉴热点《xxx》— 借鉴 [句式/情绪]   (可选,如果有借鉴)",
      "rationale": "为什么推这个 · 引用历史 or 热点"
    }
  ]
}

⚠️ proposals **必须 6 个** · angle_category 字段必填 · 至少覆盖 4 种 · ≤ 3 个 tool_realworld。`;

(async () => {
  console.log('═══════════════════════════════════════════════════');
  console.log('  v11 端到端全流程选题测试');
  console.log('  (Global daily Top 20 + 视角差异化 + 历史反哺)');
  console.log('═══════════════════════════════════════════════════\n');

  // ============ Step 1 · 拿全局 daily Top 20 ============
  const account = await prisma.account.findFirst({
    where: { isDefault: true },
    select: { id: true, name: true, positioning: true, niches: true, audience: true, voice: true },
  });
  if (!account) throw new Error('no default account');

  const since = new Date(Date.now() - 7 * 24 * 3600 * 1000);
  const trendSnap = await prisma.xhsTrendSnapshot.findFirst({
    where: {
      accountId: null,
      source: 'daily_global',
      capturedAt: { gte: since },
    },
    orderBy: { capturedAt: 'desc' },
  });
  if (!trendSnap) {
    console.error('❌ 没有 daily_global snapshot · 先跑 refreshGlobalDailyXhsTrends');
    process.exit(1);
  }
  console.log(`【Step 1】拿到 global daily Top ${trendSnap.titles.length}(${trendSnap.capturedAt.toISOString().slice(0, 16)})`);
  trendSnap.titles.slice(0, 8).forEach((t, i) => console.log(`  ${i + 1}. ${t.slice(0, 70)}`));
  if (trendSnap.titles.length > 8) console.log(`  ... 还有 ${trendSnap.titles.length - 8} 条\n`);

  // ============ Step 2 · 拿账号历史 published ============
  const posts = await prisma.post.findMany({
    where: { accountId: account.id, status: 'published' },
    include: { metrics: true },
    orderBy: { publishedAt: 'desc' },
    take: 15,
  });
  const sortedByCes = posts
    .map((p) => ({ ...p, ces: p.metrics?.cesScore ?? 0 }))
    .sort((a, b) => b.ces - a.ces);
  const top5 = sortedByCes.slice(0, 5);
  console.log(`【Step 2】账号历史 Top 5(按 CES):`);
  top5.forEach((p, i) => console.log(`  ${i + 1}. [CES ${Math.round(p.ces)}] ${p.title}`));
  console.log();

  // ============ Step 3 · 拼 user message ============
  const userMessage = `# 账号定位
- name: ${account.name}
- positioning: ${account.positioning}
- niches: ${account.niches.join(' / ')}
- audience: ${account.audience}
- voice: ${account.voice}

# 历史 Top 5 笔记(按 CES)
${top5.map((p, i) => `${i + 1}. [CES ${Math.round(p.ces)}] ${p.title}`).join('\n')}

# 今日小红书全平台 Top ${trendSnap.titles.length} 热点(跨垂直 · 跟你账号定位可能不直接相关 · 但可借鉴句式/情绪/反差)
${trendSnap.titles.map((t, i) => `${i + 1}. ${t}`).join('\n')}

请按 6 个候选输出 · 严格视角差异化 · 至少 4 种 angle_category · 至少 2 个 borrowed_from_hotspot 来证明你真利用了今日热点。`;

  console.log(`【Step 3】调 LLM(prompt ~${userMessage.length} 字)...`);
  const t0 = Date.now();
  const res = await callChatAPI(FULL_FLOW_PROMPT, [
    { role: 'user', content: userMessage },
  ]);
  console.log(`✓ ${((Date.now() - t0) / 1000).toFixed(1)}s\n`);

  // ============ Step 4 · 解析 + 验证 ============
  let jsonStr = res.text.trim();
  const m = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (m) jsonStr = m[1].trim();
  if (!jsonStr.startsWith('{')) {
    const x = jsonStr.match(/\{[\s\S]*\}/);
    if (x) jsonStr = x[0];
  }
  const parsed = JSON.parse(jsonStr);

  console.log('【Step 4】分析:');
  console.log(`  TOP 笔记规律:${parsed.patterns}`);
  console.log(`  避窄策略:${parsed.topicNarrowness}\n`);

  console.log('═══════ 6 候选 ═══════');
  const angleCounts: Record<string, number> = {};
  let borrowedCount = 0;
  for (const [i, p] of (parsed.proposals as Array<{
    topic: string;
    angle_category: string;
    angle: string;
    borrowed_from_hotspot?: string;
    rationale?: string;
  }>).entries()) {
    angleCounts[p.angle_category] = (angleCounts[p.angle_category] ?? 0) + 1;
    if (p.borrowed_from_hotspot) borrowedCount++;
    console.log(`\n候选 ${i + 1} · ${p.angle_category}`);
    console.log(`  📝 ${p.topic}`);
    console.log(`  💡 ${p.angle.slice(0, 100)}...`);
    if (p.borrowed_from_hotspot) {
      console.log(`  ${p.borrowed_from_hotspot}`);
    }
  }

  console.log('\n═══════ 验证 ═══════');
  console.log('\n视角分布:');
  for (const [k, v] of Object.entries(angleCounts)) {
    const bar = '█'.repeat(v);
    console.log(`  ${k.padEnd(22)} ${bar} ${v}`);
  }

  const uniqueAngles = Object.keys(angleCounts).length;
  const toolRealCount = angleCounts.tool_realworld ?? 0;

  console.log(`\n指标:`);
  console.log(`  不同视角数:        ${uniqueAngles} / 7    ${uniqueAngles >= 4 ? '✅ 通过(≥ 4)' : '❌ 失败'}`);
  console.log(`  tool_realworld 占比: ${toolRealCount} / 6    ${toolRealCount <= 3 ? '✅ 通过(≤ 3)' : '❌ 失败'}`);
  console.log(`  借鉴热点候选数:    ${borrowedCount} / 6    ${borrowedCount >= 2 ? '✅ 通过(≥ 2)' : '⚠️ 警告(< 2 · LLM 没充分用热点)'}`);

  const allPass = uniqueAngles >= 4 && toolRealCount <= 3;
  console.log(`\n${allPass ? '✅ 整体通过' : '❌ 整体失败'}`);
  await prisma.$disconnect();
  process.exit(allPass ? 0 : 1);
})();
