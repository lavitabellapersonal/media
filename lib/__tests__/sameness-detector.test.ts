import { describe, it, expect } from 'vitest';
import {
  detectOpeningSameness,
  detectAnchorSameness,
  detectEndingSameness,
} from '../sameness-detector';

describe('sameness-detector · 样板感检测(纯规则)', () => {
  it('无历史可对比 → score 0', () => {
    expect(detectOpeningSameness('随便什么开头', []).score).toBe(0);
    expect(detectAnchorSameness('随便', []).score).toBe(0);
    expect(detectEndingSameness('随便', []).score).toBe(0);
  });

  it('开头命中 v9 已知模板(试了 N 次)→ 标 issue', () => {
    const r = detectOpeningSameness('我试了 3 次才搞定这个配置', ['一个完全不同风格的开头叙述']);
    expect(r.hits.length).toBeGreaterThan(0);
    expect(r.score).toBeGreaterThan(0);
  });

  it('锚点命中 ≥3 个 v9 高频 token → 标 issue', () => {
    // 上周三 + 公司工位 + 联想笔记本 = 3 个 COMMON_TOKENS
    const r = detectAnchorSameness('上周三在公司工位掏出联想笔记本开始干活', ['最近的一篇随笔']);
    expect(r.hits.length).toBeGreaterThan(0);
  });

  it('结尾命中 v9 高频模板(评论区聊)→ 标 issue', () => {
    const r = detectEndingSameness('所以你也是这样吗?评论区聊', ['aaa', 'bbb', 'ccc']);
    expect(r.hits.length).toBeGreaterThan(0);
  });

  it('内容多样化 → 低分(< 0.6 阈值)', () => {
    const r = detectOpeningSameness('阳光明媚的早晨适合慢慢读一本书', [
      '昨天加班到很晚',
      '股市最近波动很大',
      '新买的相机手感不错',
    ]);
    expect(r.score).toBeLessThan(0.6);
  });
});
