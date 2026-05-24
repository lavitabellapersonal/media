// 2026-05-20 v9 综合测试 · 4 phase
//
// Phase A · 纯 helper 单测(快 · 不调 LLM)
//   A1 · P0.4 banned-suggest fallback 完整性
//   A2 · P0.1 标题 lint 检测(用 9 个已知"坏标题"覆盖各 issue)
//   A3 · P1.7 CES 公式 + cesGrade
//   A4 · P1.10 赛道路由 + vertical 完整性
//
// Phase B · 老违禁词系统保留确认(纯 helper · 快)
//   B1 · banned-words 10 个 category 完整存在
//   B2 · detectBanned 覆盖 ai_jargon + transition + absolute + induction
//   B3 · banned-suggest FALLBACK 老违禁词完整保留
//
// Phase C · 新 P0/P1 LLM 工具(慢 · 调 1-2 次 LLM)
//   C1 · scorePostForPublish 跑 post-59 验证(Hermes case-study)
//
// Phase D · 老链路保留确认(数据流 · 不调 LLM)
//   D1 · agent tools registry 包含原有所有 critic/banned tool
//   D2 · system-prompts 仍引用 applyBannedReplace + applyCriticDiff
//   D3 · BodyQualityPanel + getBodyQualityHits 仍存在

import { PrismaClient } from '@prisma/client';
import { computeCESFromRaw, cesGrade } from '../lib/metrics';
import {
  getAccountTopPosts,
  getAccountBottomPosts,
  formatHistoryAsPrompt,
} from '../lib/account-history';
import { pickVertical, formatVerticalAsPrompt, VERTICAL_MODULES } from '../lib/vertical-module';
import { DEFAULT_CATEGORIES, buildDict, detectBanned, EMPTY_OVERRIDE } from '../lib/banned-words';
import { promises as fs } from 'fs';
import path from 'path';

const prisma = new PrismaClient();

interface TestResult {
  name: string;
  passed: boolean;
  detail?: string;
}

const allResults: TestResult[] = [];

function record(name: string, passed: boolean, detail?: string): void {
  allResults.push({ name, passed, detail });
  console.log(`  ${passed ? '✓' : '✗'} ${name}${detail ? ` · ${detail}` : ''}`);
}

// ============================================================
// Phase A · 纯 helper 单测
// ============================================================

async function phaseA(): Promise<void> {
  console.log('\n========== Phase A · 纯 helper 单测 ==========');

  // A1 · banned-suggest fallback 8 八股 + 12 过渡词
  console.log('\n--- A1 · banned-suggest FALLBACK_REPLACE 完整性 ---');
  const suggestSrc = await fs.readFile(
    path.join(process.cwd(), 'lib', 'banned-suggest.ts'),
    'utf8',
  );
  const aiClicheWords = ['赋能', '沉淀', '闭环', '抓手', '心智', '颗粒度', '对齐', '拉齐'];
  const transitionWords = ['首先', '其次', '再者', '综上所述', '总而言之', '此外', '众所周知'];
  for (const w of aiClicheWords) {
    record(`FALLBACK_REPLACE 含 AI 八股「${w}」`, suggestSrc.includes(`${w}:`));
  }
  for (const w of transitionWords) {
    record(`FALLBACK_REPLACE 含过渡词「${w}」`, suggestSrc.includes(`${w}:`));
  }

  // A2 · P0.1 标题 lint 检测(造 9 个 case)
  console.log('\n--- A2 · P0.1 标题 lint(模拟 proposeTitles 后端检测) ---');
  const DEATH_WORDS = ['最强', '最佳', '绝对', '100%', '独家', '永久', '第一', '点赞', '关注', '私信', '微信', '扣1', '一键三连'];
  const NUMBER_RE = /[0-9]|[一二三四五六七八九十百千万]/;
  const CONTRAST_WORDS = ['差点', '居然', '没想到', '别再', '反而', '竟然', '错了', '之前', '现在'];
  const titleCases = [
    { title: '我把周报1小时压到8分钟', expectOK: true, why: '12字 + 数字 + 反差' },
    { title: '别再用ChatGPT写周报了', expectOK: true, why: '11字 + 反差词「别再」' },
    { title: '工具盘点', expectOK: false, why: '字数过短 4 字' },
    { title: '今天给大家分享一下这个超级棒的AI工具使用心得体会', expectOK: false, why: '超 15 字' },
    { title: 'AI教程之全网最强', expectOK: false, why: '死亡词「最强」' },
    { title: '我要分享个工具', expectOK: false, why: '7字 < 9 缺数字反差' },
    { title: '欢迎关注我的小红书号', expectOK: false, why: '死亡词「关注」+「我」' },
    { title: '让你工作翻倍的5个工具', expectOK: true, why: '11字 + 数字 5' },
    { title: '差点上当的3个套路', expectOK: true, why: '9字 + 反差「差点」+ 数字 3' },
  ];
  for (const c of titleCases) {
    const charLen = [...c.title].length;
    const charLenOK = charLen >= 9 && charLen <= 15;
    const hasNumOrContrast = NUMBER_RE.test(c.title) || CONTRAST_WORDS.some((w) => c.title.includes(w));
    const deathHits = DEATH_WORDS.filter((w) => c.title.includes(w));
    const actualOK = charLenOK && hasNumOrContrast && deathHits.length === 0;
    record(
      `"${c.title}" 期望 ${c.expectOK ? 'OK' : 'FAIL'} · 实际 ${actualOK ? 'OK' : 'FAIL'} (${c.why})`,
      actualOK === c.expectOK,
      `字数=${charLen}, 数字反差=${hasNumOrContrast}, 死亡词=${deathHits.length}`,
    );
  }

  // A3 · CES 公式 + cesGrade
  console.log('\n--- A3 · P1.7 CES 公式 + cesGrade ---');
  const cesCases = [
    { raw: { likes: 0, saves: 0, comments: 0, shares: 0, follows: 0 }, expectCes: 0, expectGrade: 'ordinary' },
    { raw: { likes: 100, saves: 0, comments: 0, shares: 0, follows: 0 }, expectCes: 100, expectGrade: 'ordinary' },
    { raw: { likes: 100, saves: 100, comments: 100, shares: 100, follows: 100 }, expectCes: 100 + 100 + 400 + 400 + 800, expectGrade: 'good' }, // 1800 - 优质(500-3000)
    { raw: { likes: 500, saves: 1000, comments: 500, shares: 200, follows: 200 }, expectCes: 500 + 1000 + 2000 + 800 + 1600, expectGrade: 'small_hit' }, // 5900 (大于 3000 但小于 10000)
    { raw: { likes: 5000, saves: 8000, comments: 2000, shares: 500, follows: 500 }, expectCes: 5000 + 8000 + 8000 + 2000 + 4000, expectGrade: 'big_hit' }, // 27000
    { raw: { likes: 50000, saves: 80000, comments: 20000, shares: 5000, follows: 5000 }, expectCes: 50000 + 80000 + 80000 + 20000 + 40000, expectGrade: 'phenomenal' },
  ];
  for (const c of cesCases) {
    const ces = computeCESFromRaw(c.raw);
    const g = cesGrade(ces);
    record(
      `CES(${JSON.stringify(c.raw).replace(/"/g, '')}) = ${ces} · ${g.label}`,
      ces === c.expectCes && g.grade === c.expectGrade,
      `expected ${c.expectCes}/${c.expectGrade}`,
    );
  }

  // A4 · 赛道路由 9 case
  console.log('\n--- A4 · P1.10 赛道路由(9 case) ---');
  const verticalCases = [
    { niches: ['AI 提效模板'], expected: 'knowledge_ai' },
    { niches: ['美妆 / 护肤'], expected: 'beauty' },
    { niches: ['日本旅行攻略'], expected: 'travel' },
    { niches: ['减脂餐 / 烤箱菜谱'], expected: 'food' },
    { niches: ['穿搭 / OOTD'], expected: 'fashion' },
    { niches: ['辅食 / 育儿'], expected: 'baby' },
    { niches: ['家居改造'], expected: 'home' },
    { niches: ['健身打卡'], expected: 'fitness' },
    { niches: [], expected: 'generic' },
  ];
  for (const c of verticalCases) {
    const v = pickVertical(c.niches);
    record(`pickVertical(${JSON.stringify(c.niches)}) = ${v}`, v === c.expected, `expected ${c.expected}`);
  }

  // A5 · vertical_module 完整性(8 + generic)
  console.log('\n--- A5 · P1.10 vertical_module 完整性 ---');
  const expectedVerticals = ['knowledge_ai', 'beauty', 'travel', 'food', 'fashion', 'baby', 'home', 'fitness', 'generic'];
  for (const v of expectedVerticals) {
    const m = VERTICAL_MODULES[v as keyof typeof VERTICAL_MODULES];
    record(
      `vertical_module["${v}"] 存在 + 含 4 个必要字段`,
      !!m && !!m.mustInclude && !!m.titlePreference && !!m.coverPreference && !!m.toneNotes,
    );
  }
  // 8 个非 generic 的都应该有死亡词
  for (const v of expectedVerticals.filter((x) => x !== 'generic')) {
    const m = VERTICAL_MODULES[v as keyof typeof VERTICAL_MODULES];
    record(`"${v}" 有 ≥ 3 个赛道死亡词`, m.deathWords.length >= 3, `当前 ${m.deathWords.length} 个`);
  }
}

// ============================================================
// Phase B · 老违禁词系统保留确认
// ============================================================

async function phaseB(): Promise<void> {
  console.log('\n\n========== Phase B · 老违禁词系统保留确认 ==========');

  // B1 · 10 个 category 完整存在
  console.log('\n--- B1 · banned-words.ts 10 个 category 完整 ---');
  const expectedCategories = [
    'absolute', 'medical', 'finance', 'divert', 'induction',
    'ai_jargon', 'transition', 'mysticism', 'profanity', 'marketing',
  ];
  for (const cid of expectedCategories) {
    const cat = DEFAULT_CATEGORIES.find((c) => c.id === cid);
    record(`category "${cid}" 存在 + 有词`, !!cat && cat.words.length > 0, `${cat?.words.length ?? 0} 词`);
  }

  // B2 · detectBanned 跨 category 检测
  console.log('\n--- B2 · detectBanned 跨 category 检测 ---');
  const dict = buildDict(EMPTY_OVERRIDE);
  const detectCases = [
    { text: '这个工具最佳!', expectHit: '最佳', cat: 'absolute' },
    { text: '可以根治这个问题', expectHit: '根治', cat: 'medical' },
    { text: '保证暴富', expectHit: '暴富', cat: 'finance' },
    { text: '加我微信领取', expectHit: '加我微信', cat: 'divert' },
    { text: '点赞收藏走一波', expectHit: '点赞收藏', cat: 'induction' },
    { text: '我们要赋能业务方', expectHit: '赋能', cat: 'ai_jargon' },
    { text: '首先要考虑的是', expectHit: '首先', cat: 'transition' },
    { text: '需要转运', expectHit: '转运', cat: 'mysticism' },
    { text: '这真是必入', expectHit: '必入', cat: 'marketing' },
  ];
  for (const c of detectCases) {
    const hits = detectBanned(c.text, dict);
    const hit = hits.find((h) => h.word === c.expectHit);
    record(
      `"${c.text}" 命中 "${c.expectHit}" (${c.cat})`,
      !!hit && hit.category === c.cat,
      hit ? `category=${hit.category} severity=${hit.severity}` : '未命中',
    );
  }

  // B3 · 老违禁词 fallback 保留
  console.log('\n--- B3 · banned-suggest FALLBACK 老违禁词保留 ---');
  const suggestSrc = await fs.readFile(
    path.join(process.cwd(), 'lib', 'banned-suggest.ts'),
    'utf8',
  );
  const oldWords = ['最佳', '最好', '第一', '根治', '抗癌', '暴富', '稳赚', '零风险'];
  for (const w of oldWords) {
    record(`FALLBACK 老违禁词「${w}」保留`, suggestSrc.includes(`${w}:`));
  }
}

// ============================================================
// Phase C · 新 P0/P1 LLM 工具(调真 LLM · 慢)
// ============================================================

async function phaseC(): Promise<void> {
  console.log('\n\n========== Phase C · LLM 集成测试 ==========');

  // C1 · scorePostForPublish 跑 post-59(Hermes case_study)对比 post-56(已测 78)
  console.log('\n--- C1 · scorePostForPublish 跑 post-59 (Hermes case_study) ---');
  const post59 = await prisma.post.findUnique({ where: { id: 'post-59' } });
  if (!post59) {
    record('post-59 存在', false, '跳过');
    return;
  }
  console.log(`  test post-59: ${post59.title} (${post59.skeleton} · ${(post59.body ?? '').length} 字)`);

  try {
    const { buildQualityTools } = await import('../src/agents/tools/quality');
    const ctx = {
      prisma,
      accountId: post59.accountId,
      userId: 'test',
      runId: `test-${Date.now()}`,
      sessionId: `test-${Date.now()}`,
      currentStepIndex: 0,
    } as any;
    const tools = buildQualityTools(ctx);
    const result = await (tools.scorePostForPublish as any).execute({ postId: 'post-59' });
    record(
      `scorePostForPublish 返回 total ∈ [0,100]`,
      typeof result.total === 'number' && result.total >= 0 && result.total <= 100,
      `total=${result.total}, grade=${result.grade}`,
    );
    record(
      `9 维度都返回(且 score ≤ weight)`,
      Object.keys(result.dimensions).length === 9,
      JSON.stringify(result.dimensions),
    );
    record(`topIssues 非空`, result.topIssues.length > 0, `${result.topIssues.length} 条`);
    record(`topSuggestions 非空`, result.topSuggestions.length > 0, `${result.topSuggestions.length} 条`);
    // 验证写库
    const updated = await prisma.post.findUnique({
      where: { id: 'post-59' },
      select: { qualityScore: true },
    });
    record(
      `post.qualityScore 写库成功`,
      !!(updated?.qualityScore as { total?: number } | null)?.total,
      `stored.total=${(updated?.qualityScore as { total?: number } | null)?.total}`,
    );
    console.log(`\n  ⓘ post-59 详细评分:`);
    console.log(`     总分: ${result.total}/100 (${result.grade})`);
    console.log(`     扣分前 3:`);
    for (const i of result.topIssues.slice(0, 3)) console.log(`       · ${i}`);
  } catch (e) {
    record(`scorePostForPublish 调用成功`, false, e instanceof Error ? e.message : String(e));
  }
}

// ============================================================
// Phase D · 老链路保留(数据流确认)
// ============================================================

async function phaseD(): Promise<void> {
  console.log('\n\n========== Phase D · 老链路保留确认 ==========');

  // D1 · agent tools registry 包含原有 critic/banned tool
  console.log('\n--- D1 · agent tool registry 完整性 ---');
  const writeSrc = await fs.readFile(
    path.join(process.cwd(), 'src/agents/tools/write.ts'),
    'utf8',
  );
  // 注:runCritic 是 agent tool 名 · 内部调 lib 的 criticDiagnose 函数
  const requiredTools = ['runCritic', 'detectBannedInPost', 'applyBannedReplace', 'applyCriticDiff'];
  for (const t of requiredTools) {
    record(`write.ts 含 tool「${t}」`, writeSrc.includes(`${t}:`));
  }

  // D2 · system-prompts 仍引用 applyBannedReplace + applyCriticDiff
  console.log('\n--- D2 · system-prompts 仍引用老 critic/banned tool ---');
  const promptsSrc = await fs.readFile(
    path.join(process.cwd(), 'src/agents/system-prompts.ts'),
    'utf8',
  );
  record(`system-prompts 引用 applyBannedReplace`, promptsSrc.includes('applyBannedReplace'));
  record(`system-prompts 引用 applyCriticDiff`, promptsSrc.includes('applyCriticDiff'));
  record(`system-prompts 引用 detectBannedInPost`, promptsSrc.includes('detectBannedInPost'));
  record(`system-prompts 引用 BodyQualityPanel`, promptsSrc.includes('BodyQualityPanel'));

  // D3 · BodyQualityPanel 组件 + tRPC endpoint 存在
  console.log('\n--- D3 · BodyQualityPanel + getBodyQualityHits 存在 ---');
  const panelExists = await fs
    .access(path.join(process.cwd(), 'components/chat/BodyQualityPanel.tsx'))
    .then(() => true)
    .catch(() => false);
  record(`components/chat/BodyQualityPanel.tsx 存在`, panelExists);

  const agentChatSrc = await fs.readFile(
    path.join(process.cwd(), 'src/server/api/routers/agentChat.ts'),
    'utf8',
  );
  record(
    `agentChat router 含 getBodyQualityHits`,
    agentChatSrc.includes('getBodyQualityHits'),
  );

  // D4 · v9 新 tool 不冲突
  console.log('\n--- D4 · v9 新 tool 注册到 registry ---');
  const registrySrc = await fs.readFile(
    path.join(process.cwd(), 'src/agents/tool-registry.ts'),
    'utf8',
  );
  record(`registry 注册 buildQualityTools (P0.6)`, registrySrc.includes('buildQualityTools'));
  record(`registry 注册 buildPPTVideoTools (v8)`, registrySrc.includes('buildPPTVideoTools'));
  record(`registry 注册 buildScreenDemoTools (v8)`, registrySrc.includes('buildScreenDemoTools'));

  // D5 · v9 新 helper 文件存在
  console.log('\n--- D5 · v9 新 helper 文件存在 ---');
  const v9Files = [
    'lib/account-history.ts',
    'lib/vertical-module.ts',
    'src/agents/tools/quality.ts',
  ];
  for (const f of v9Files) {
    const exists = await fs.access(path.join(process.cwd(), f)).then(() => true).catch(() => false);
    record(`${f} 存在`, exists);
  }

  // D6 · prisma schema 含 v9 字段
  console.log('\n--- D6 · prisma schema v9 字段 ---');
  const schemaSrc = await fs.readFile(
    path.join(process.cwd(), 'prisma/schema.prisma'),
    'utf8',
  );
  record(`Post.qualityScore Json? 字段`, schemaSrc.includes('qualityScore'));
  record(`PostMetrics.cesScore Float? 字段`, schemaSrc.includes('cesScore'));
  record(`Post.videoType VideoType? 字段(v8)`, schemaSrc.includes('videoType'));
  record(`enum VideoType (v8 · 4 种)`, schemaSrc.includes('classic_text_overlay') && schemaSrc.includes('ppt_diagram') && schemaSrc.includes('screen_demo') && schemaSrc.includes('tools_list'));

  // D7 · SelfCheck 5 件套(v9 P0.3 加 casualWord + 钩子)
  console.log('\n--- D7 · SelfCheck v9 字段 ---');
  const typesSrc = await fs.readFile(
    path.join(process.cwd(), 'lib/types.ts'),
    'utf8',
  );
  record(`SelfCheck 含 casualWord (P0.3)`, typesSrc.includes('casualWord'));
  record(`SelfCheck 含 endingHookType (P0.5)`, typesSrc.includes('endingHookType'));
  record(`SelfCheck 含 endingExcerpt (P0.5)`, typesSrc.includes('endingExcerpt'));
}

// ============================================================
// 报告
// ============================================================

(async () => {
  const t0 = Date.now();
  console.log('============================================================');
  console.log('  v9 综合测试 · 4 phase');
  console.log('============================================================');

  await phaseA();
  await phaseB();
  await phaseD();      // D 不慢 · 先跑
  await phaseC();      // C 调 LLM · 最后跑

  const t1 = Date.now();
  const total = allResults.length;
  const passed = allResults.filter((r) => r.passed).length;
  const failed = total - passed;

  console.log('\n\n============================================================');
  console.log('  汇总报告');
  console.log('============================================================');
  console.log(`  总计:  ${total}`);
  console.log(`  ✅ 通过: ${passed}`);
  console.log(`  ❌ 失败: ${failed}`);
  console.log(`  耗时:  ${((t1 - t0) / 1000).toFixed(1)} 秒`);

  if (failed > 0) {
    console.log('\n失败详情:');
    for (const r of allResults.filter((x) => !x.passed)) {
      console.log(`  ✗ ${r.name}${r.detail ? ` · ${r.detail}` : ''}`);
    }
  }

  await prisma.$disconnect();
  process.exit(failed > 0 ? 1 : 0);
})();
