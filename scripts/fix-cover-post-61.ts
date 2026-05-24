// 2026-05-21 紧急修复 · 给 post-61 生封面
//   1. 调 LLM 出一段 coverImagePrompt(看 brief + title · 出 100-200 字 prompt)
//   2. 写 post.coverImagePrompt
//   3. 调 generateVideoImages 跑 gpt-image-2(~30-60s)
//   4. 验证 post.coverImageUrl 写库

import { PrismaClient } from '@prisma/client';
import { chatJSON } from '../lib/llm-chat';
import { buildShortVideoTools } from '../src/agents/tools/video-short';

const TEST_POST_ID = 'post-61';
const prisma = new PrismaClient();

(async () => {
  console.log('🔧 修复 post-61 封面 ...\n');

  const post = await prisma.post.findUnique({ where: { id: TEST_POST_ID } });
  if (!post) {
    console.error('❌ post-61 不存在');
    process.exit(1);
  }
  console.log(`📌 post: ${post.id} · ${post.title}`);
  console.log(`   videoType: ${post.videoType} · skeleton: ${post.skeleton}`);
  console.log(`   coverImageUrl 当前: ${post.coverImageUrl ?? '(无)'}\n`);

  // ============================================================
  // Step 1 · LLM 出 coverImagePrompt
  // ============================================================
  console.log('📝 Step 1 · 调 LLM 出 coverImagePrompt(看 title + brief)...');
  const briefObj = post.brief as Record<string, unknown> | null;
  const topic = String(briefObj?.topic ?? post.title);
  const angle = String(briefObj?.angle ?? '');
  const points = Array.isArray(briefObj?.points) ? (briefObj.points as unknown[]).map(String) : [];

  const account = await prisma.account.findUnique({
    where: { id: post.accountId },
    select: { name: true, slogan: true, voice: true },
  });

  const promptInput = `你给小红书做 AI 封面图 prompt。

【账号】${account?.name ?? ''} · ${account?.slogan ?? ''}
【调性】${account?.voice ?? ''}

【笔记标题】${post.title}
【主题】${topic}
${angle ? `【角度】${angle}` : ''}
${points.length ? `【要点】\n${points.map((p) => `- ${p}`).join('\n')}` : ''}

任务:出 1 段中文 100-200 字 gpt-image-2 prompt · 生成小红书爆款封面。

要求:
1. **3:4 竖向构图**(小红书双列瀑布流标准)
2. **顶部 1/3 留白**(给标题 overlay 用 · 标题不画到图里)
3. **画面要有故事感**(不是抽象插画 · 是有具体场景的写实/半写实风)
4. **配色简洁有冲击力**(避免紫粉渐变 · 推荐红黑 / 黄黑 / 蓝白对比)
5. **主体居中或居中偏下**(给文字让位)
6. **不要画大字**(标题用 overlay · 画面里不要写中文)
7. **风格关键词**:简洁/职场感/真实/数字化感

输出严格 JSON:
{
  "coverImagePrompt": "..."
}`;

  const result = await chatJSON<{ coverImagePrompt: string }>({
    system: '你是小红书封面图导演 · 精通 gpt-image-2 prompt 写作 · 输出严格 JSON',
    user: promptInput,
    maxTokens: 800,
  });
  const coverPrompt = String(result.coverImagePrompt ?? '').trim();
  if (!coverPrompt || coverPrompt.length < 30) {
    console.error('❌ LLM 没出有效 coverImagePrompt');
    process.exit(1);
  }
  console.log(`   ✓ 生成 coverImagePrompt(${coverPrompt.length} 字):\n   ${coverPrompt}\n`);

  // ============================================================
  // Step 2 · 写库
  // ============================================================
  await prisma.post.update({
    where: { id: TEST_POST_ID },
    data: { coverImagePrompt: coverPrompt },
  });
  console.log(`📝 Step 2 · 已写 post.coverImagePrompt\n`);

  // ============================================================
  // Step 3 · 调 generateVideoImages
  // ============================================================
  console.log(`🎨 Step 3 · 调 generateVideoImages(gpt-image-2 · 30-60s) ...`);
  const ctx = {
    prisma,
    accountId: post.accountId,
    userId: 'fix-cover',
    runId: `fix-${Date.now()}`,
    sessionId: `fix-${Date.now()}`,
    currentStepIndex: 0,
  } as never;
  const tools = buildShortVideoTools(ctx);
  const t0 = Date.now();
  const renderResult = (await (tools.generateVideoImages as unknown as { execute: (i: unknown) => Promise<unknown> })
    .execute({ postId: TEST_POST_ID, batchSize: 2 })) as Record<string, unknown>;
  const elapsed = ((Date.now() - t0) / 1000).toFixed(1);

  if (renderResult.ok === false) {
    console.error(`❌ generateVideoImages 失败:`, JSON.stringify(renderResult).slice(0, 300));
    process.exit(1);
  }
  console.log(`   ✓ 跑完 ${elapsed}s`);
  console.log(`   结果摘要:`, {
    successCount: renderResult.successCount,
    failCount: renderResult.failCount,
    coverImageUrl: renderResult.coverImageUrl,
  });

  // ============================================================
  // Step 4 · 验证
  // ============================================================
  const updated = await prisma.post.findUnique({
    where: { id: TEST_POST_ID },
    select: { coverImageUrl: true, coverImagePrompt: true },
  });
  console.log(`\n✅ 修复完成:`);
  console.log(`   post-61.coverImageUrl: ${updated?.coverImageUrl ?? '(仍空)'}`);
  console.log(`   post-61.coverImagePrompt: ${updated?.coverImagePrompt ? '已写入 ✓' : '(空)'}`);

  await prisma.$disconnect();
})();
