// 2026-05-19 v8 · 端到端测试 4 种 videoType 的核心 flow
// 用 post-56 (OpenClaw 故事型 · brief=anti_tutorial · 适合 story / screen_demo / ppt_diagram)
//
// 跑法:
//   cd /Users/weiqi/xiaohongshu/system-v3
//   npx tsx scripts/test-v8-video-types.ts

import { PrismaClient, type Post } from '@prisma/client';
import { buildPPTVideoTools } from '../src/agents/tools/video-ppt';
import { buildScreenDemoTools } from '../src/agents/tools/video-screen-demo';
import type { AgentCtx } from '../src/agents/types';

const TEST_POST_ID = 'post-56';
const prisma = new PrismaClient();

// 构造 mock AgentCtx(只用到 prisma + accountId + runId)
async function makeCtx(post: Post): Promise<AgentCtx> {
  return {
    prisma,
    accountId: post.accountId,
    userId: 'test-user',
    runId: `test-run-${Date.now()}`,
    sessionId: `test-session-${Date.now()}`,
    currentStepIndex: 0,
  } as unknown as AgentCtx;
}

async function testPPT(post: Post): Promise<boolean> {
  console.log('\n========== 测试 1 · ppt_diagram ==========');
  // 改 post 状态为 video + ppt_diagram
  await prisma.post.update({
    where: { id: TEST_POST_ID },
    data: { contentForm: 'video', videoType: 'ppt_diagram' },
  });
  const updated = await prisma.post.findUnique({ where: { id: TEST_POST_ID } });
  console.log('post.videoType:', updated?.videoType);

  const ctx = await makeCtx(updated!);
  const tools = buildPPTVideoTools(ctx);
  console.log('available tools:', Object.keys(tools));

  // 调 generatePPTScript
  try {
    const result = await (tools.generatePPTScript as any).execute({
      postId: TEST_POST_ID,
      targetDurationSec: 75,
      slideCount: 5,
      template: 'minimal',
    });
    console.log('✅ generatePPTScript ok:');
    console.log('  totalDurationSec:', result.totalDurationSec);
    console.log('  slideCount:', result.slideCount);
    console.log('  diagramTypes:', result.diagramTypes);
    console.log('  totalNarrationChars:', result.totalNarrationChars);
    console.log('  expectedNarrationChars:', result.expectedNarrationChars);
    console.log('  slidesPreview[0..2]:', JSON.stringify(result.slidesPreview.slice(0, 3), null, 2));
    return true;
  } catch (e) {
    console.error('❌ generatePPTScript failed:', e instanceof Error ? e.message : e);
    return false;
  }
}

async function testScreenDemo(post: Post): Promise<boolean> {
  console.log('\n========== 测试 2 · screen_demo ==========');
  await prisma.post.update({
    where: { id: TEST_POST_ID },
    data: { contentForm: 'video', videoType: 'screen_demo' },
  });
  const updated = await prisma.post.findUnique({ where: { id: TEST_POST_ID } });
  console.log('post.videoType:', updated?.videoType);

  const ctx = await makeCtx(updated!);
  const tools = buildScreenDemoTools(ctx);
  console.log('available tools:', Object.keys(tools));

  try {
    const result = await (tools.generateScreenDemoScript as any).execute({
      postId: TEST_POST_ID,
      targetDurationSec: 60,
      primaryChrome: 'mac_browser',
      frameCount: 4,
    });
    console.log('✅ generateScreenDemoScript ok:');
    console.log('  totalDurationSec:', result.totalDurationSec);
    console.log('  frameCount:', result.frameCount);
    console.log('  chromeTypes:', result.chromeTypes);
    console.log('  actionCount:', result.actionCount);
    console.log('  overlayCount:', result.overlayCount);
    console.log('  framesPreview[0..2]:', JSON.stringify(result.framesPreview.slice(0, 3), null, 2));
    return true;
  } catch (e) {
    console.error('❌ generateScreenDemoScript failed:', e instanceof Error ? e.message : e);
    return false;
  }
}

(async () => {
  console.log('=== v8 视频架构 · 4 种 videoType 端到端测试 ===');
  console.log('test post:', TEST_POST_ID);

  // 备份原状态(测完恢复)
  const original = await prisma.post.findUnique({ where: { id: TEST_POST_ID } });
  if (!original) {
    console.error('❌ post-56 不存在');
    process.exit(1);
  }
  console.log('original contentForm:', original.contentForm, ' videoType:', original.videoType);

  let allOk = true;
  allOk = (await testPPT(original)) && allOk;
  allOk = (await testScreenDemo(original)) && allOk;

  // 恢复原状态
  await prisma.post.update({
    where: { id: TEST_POST_ID },
    data: {
      contentForm: original.contentForm,
      videoType: original.videoType,
    },
  });
  console.log('\n=== 已恢复 post-56 原状态 ===');

  await prisma.$disconnect();
  console.log(allOk ? '\n✅ ALL TESTS PASSED' : '\n❌ SOME TESTS FAILED');
  process.exit(allOk ? 0 : 1);
})();
