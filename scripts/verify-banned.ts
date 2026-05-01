import { buildDict, detectBanned, EMPTY_OVERRIDE } from '../lib/banned-words';

const dict = buildDict(EMPTY_OVERRIDE);

const testCases: Array<{text: string; expect: string}> = [
  // —— 应该不拦（新修复的误伤场景）——
  { text: 'CES = 点赞×1 + 收藏×1 + 评论×4', expect: '0 block（名词用法）' },
  { text: '高收藏笔记，点赞数据很漂亮', expect: '0 block' },
  { text: '复制走用了再回来点赞', expect: '0 block（非显式祈使）' },
  { text: '画面质感最好', expect: '0 block（SAFE: 质感最好）' },
  { text: '艺术感最强但中文弱', expect: '0 block（SAFE: 感最强）' },
  { text: 'Canva 最好用', expect: '0 block（SAFE: 最好用）' },
  { text: '挑最好的', expect: '0 block（SAFE: 最好的）' },
  { text: '氛围感最强的一张', expect: '0 block（SAFE: 感最强）' },

  // —— 应该拦（真正违禁，保留能力）——
  { text: '求点赞求收藏', expect: '≥1 block' },
  { text: '关注我私信我加我微信', expect: '≥1 block' },
  { text: '双击屏幕扣666', expect: '≥1 block' },
  { text: '全网最好的产品', expect: '≥1 block（全网最低/顶级/...类硬词）' },
  { text: '效果最强的面膜', expect: '≥1 block（最强，无白名单）' },
  { text: '宇宙级最强抗老精华', expect: '≥1 block（宇宙级）' },
  { text: '点赞+收藏这一套', expect: '≥1 block（点赞+收藏 组合诱导）' },
];

let pass = 0;
let fail = 0;
for (const {text, expect} of testCases) {
  const hits = detectBanned(text, dict);
  const blocks = hits.filter(h => h.severity === 'block');
  const warns = hits.filter(h => h.severity === 'warn');

  // 简单判定：期望字串里包含 "0 block" 表示期望无 block，否则期望 ≥1
  const wantZero = expect.startsWith('0 block');
  const passed = wantZero ? blocks.length === 0 : blocks.length >= 1;
  if (passed) pass++; else fail++;

  const badge = passed ? '✅' : '❌';
  console.log(`${badge} "${text}"`);
  console.log(`   block(${blocks.length}): ${blocks.map(h => `${h.word}[${h.category}]`).join(', ') || '(none)'}`);
  if (warns.length) {
    console.log(`   warn(${warns.length}):  ${warns.map(h => `${h.word}[${h.category}]`).join(', ')}`);
  }
  console.log(`   期望: ${expect}`);
  console.log('');
}

console.log(`\n结果: ${pass} pass, ${fail} fail`);
process.exit(fail > 0 ? 1 : 0);
