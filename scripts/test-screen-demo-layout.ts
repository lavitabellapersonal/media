// 2026-05-24 v13 · screen_demo 自适应布局 detect 测试
//
// 测 detectScreenDemoLayout 在 8 种典型帧内容下输出正确 layoutVariant

import { detectScreenDemoLayout } from '../lib/video/hyperframes';
import type { ShortVideoFrame } from '../lib/video/hyperframes';

interface TestCase {
  name: string;
  input: Partial<ShortVideoFrame>;
  expect: string;
}

const longSub = '这里展示完整的真实对话内容包含详细的提示词和最终输出结果以及关键步骤说明 ABCDEFGHIJ'; // 47 字
const cases: TestCase[] = [
  {
    name: '三件套(默认)',
    input: {
      bigText: '我让 AI 处理白忙活',
      smallText: '5 分钟搞定 3 件事',
      windowChrome: { type: 'mac_browser', title: 'ChatGPT' },
    },
    expect: 'classic-three',
  },
  {
    name: '只有 title(无 subtitle)',
    input: {
      bigText: '我的方法',
      windowChrome: { type: 'mac_browser', title: 'ChatGPT' },
    },
    expect: 'title-window',
  },
  {
    name: '只有 subtitle(无 title)',
    input: {
      smallText: 'ChatGPT 直接接管',
      windowChrome: { type: 'mac_chat', title: 'ChatGPT' },
    },
    expect: 'subtitle-window',
  },
  {
    name: '纯演示(无标题无说明)',
    input: { windowChrome: { type: 'mac_browser', title: 'ChatGPT' } },
    expect: 'window-fullscreen',
  },
  {
    name: '封面帧(只 title 没 window)',
    input: { bigText: '我没把表丢给 AI 反而快了' },
    expect: 'title-only-cover',
  },
  {
    name: '文字强调(title + subtitle 没 window)',
    input: { bigText: '反而快了', smallText: '5 分钟出结果' },
    expect: 'text-emphasis',
  },
  {
    name: '长标题 20+ 字',
    input: {
      bigText: '老板说研究一下 我上次白忙活了 2 小时',
      smallText: 'AI 接管',
      windowChrome: { type: 'mac_chat', title: 'ChatGPT' },
    },
    expect: 'long-title',
  },
  {
    name: '长说明 47 字',
    input: {
      bigText: '聊天助手',
      smallText: longSub,
      windowChrome: { type: 'mac_chat', title: 'ChatGPT' },
    },
    expect: 'long-subtitle',
  },
];

console.log('=== screen_demo 自适应布局 detect 测试(8 case) ===\n');
let pass = 0;
let fail = 0;
for (const c of cases) {
  const r = detectScreenDemoLayout(c.input as ShortVideoFrame);
  const ok = r === c.expect;
  console.log(`${ok ? '✓' : '✗'} [${c.name}] expect=${c.expect} actual=${r}`);
  ok ? pass++ : fail++;
}
console.log(`\n=== ${pass}/${cases.length} 通过 · ${fail} 失败 ===`);
process.exit(fail === 0 ? 0 : 1);
