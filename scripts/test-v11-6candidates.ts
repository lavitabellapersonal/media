// 2026-05-24 v11 · 测 6 候选视角差异化(更接近 agent 实际工作流给 5-6 个的场景)
// 临时把 NEXT_EPISODE_PROMPT 的 "恰好 3 个" 改成 "恰好 6 个" · 验证 LLM 在更多候选时还能保持视角分散

import { PrismaClient } from '@prisma/client';
import { callChatAPI } from '../lib/ai';

const prisma = new PrismaClient();

const NEXT_EPISODE_PROMPT_6 = `你是"奇哥讲AI"账号的内容策略师。你的任务是结合**账号人设、历史发布数据表现**,提出下一期的 6 个候选选题。

## 分析思路(重要)
- TOP 笔记是参考样板 — 学它的钩子结构,但**不抄主题**
- CES 比原始阅读数可靠

## ★ 视角(angle)差异化硬约束(2026-05-23 v11)

6 个候选之间必须用**不同视角**(不能 4 个以上是同一种视角)。7 种视角:

1. 🛠 **tool_realworld** 工具实战:「我用 X 做了 Y」第一人称 + 教操作
2. 📖 **story_reflection** 复盘故事:弱工具 · 情绪/教训为主
3. 🧠 **methodology** 方法论 / 框架:脱离具体工具 · 讲底层原理
4. 📊 **industry_observation** 行业观察 / 评论:数据 + 观点 · 谈趋势不教用法
5. 🆚 **comparison** 横向对比 / 评测:多对象 · 教「选哪个」
6. ⚠️ **counter_consensus** 反共识 / 警示:「别再 X 了」「大家说 X · 其实 Y」
7. 💬 **qa_interactive** 真实问答 / 互动:Q&A 结构 · 天然引发评论

**6 个候选必须覆盖至少 4 种不同视角** · **不允许 4 个以上候选都是 tool_realworld 工具实战**

## 输出严格 JSON(不要 markdown):

{
  "analysis": {
    "topPerformers": ["post-xx"],
    "patterns": "1-2 句共性规律"
  },
  "proposals": [
    {
      "topic": "标题",
      "angle_category": "tool_realworld",
      "angle": "切入角度(2-3 句)"
    }
  ]
}

⚠️ angle_category 必填 · 必须是 7 个英文 key 之一:
  - tool_realworld / story_reflection / methodology / industry_observation
  - comparison / counter_consensus / qa_interactive

必须返回**恰好 6 个** proposals · 至少覆盖 4 种不同 angle_category · **不允许 4+ 个 tool_realworld**。`;

(async () => {
  const account = await prisma.account.findFirst({
    where: { isDefault: true },
    select: { name: true, niches: true },
  });
  const posts = await prisma.post.findMany({
    where: { status: 'published' },
    include: { metrics: true },
    orderBy: { publishedAt: 'desc' },
    take: 15,
  });
  const memory = posts.map((p) => ({
    id: p.id,
    title: p.title,
    skeleton: p.skeleton,
    ces: p.metrics?.cesScore ?? 0,
  }));

  console.log('=== 6 候选视角差异化测试 ===');
  console.log('账号:', account?.name);
  console.log();

  const userMessage = `# 账号
${JSON.stringify({ name: account?.name, niches: account?.niches }, null, 2)}

# 近期 ${memory.length} 篇笔记(按 CES 倒序)
${JSON.stringify(memory, null, 2)}

请按 6 个候选输出,严格视角差异化。`;

  console.log('调 LLM(6 候选)...');
  const t0 = Date.now();
  const res = await callChatAPI(NEXT_EPISODE_PROMPT_6, [
    { role: 'user', content: userMessage },
  ]);
  const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(`✓ ${elapsed}s\n`);

  let jsonStr = res.text.trim();
  const m = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (m) jsonStr = m[1].trim();
  if (!jsonStr.startsWith('{')) {
    const x = jsonStr.match(/\{[\s\S]*\}/);
    if (x) jsonStr = x[0];
  }
  const parsed = JSON.parse(jsonStr);
  const proposals = parsed.proposals as Array<{
    topic: string;
    angle_category: string;
    angle: string;
  }>;

  console.log(`=== ${proposals.length} 个候选 ===\n`);
  const counts: Record<string, number> = {};
  for (const [i, p] of proposals.entries()) {
    counts[p.angle_category] = (counts[p.angle_category] ?? 0) + 1;
    console.log(`候选 ${i + 1} · ${p.angle_category}`);
    console.log(`  ${p.topic}`);
    console.log(`  ${p.angle.slice(0, 100)}...`);
    console.log();
  }
  console.log('=== 视角分布 ===');
  for (const [k, v] of Object.entries(counts)) {
    const bar = '█'.repeat(v);
    console.log(`  ${k.padEnd(22)} ${bar} ${v}`);
  }
  const unique = Object.keys(counts).length;
  const toolRealCount = counts.tool_realworld ?? 0;
  console.log(`\n不同视角数: ${unique} / 7`);
  console.log(`工具实战占比: ${toolRealCount} / ${proposals.length}`);
  if (unique >= 4 && toolRealCount < 4) {
    console.log('✅ 通过 · 视角 ≥ 4 种 + 工具实战 < 4 个');
    process.exit(0);
  } else {
    console.log('❌ 失败 · 视角 < 4 种 OR 工具实战 ≥ 4 个');
    process.exit(1);
  }
})();
