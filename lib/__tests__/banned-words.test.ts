import { describe, it, expect } from 'vitest';
import {
  detectBanned,
  buildDict,
  getBannedDict,
  EMPTY_OVERRIDE,
  type UserDictOverride,
} from '../banned-words';

function dictWith(
  customWords: UserDictOverride['customWords'],
  over: Partial<UserDictOverride> = {},
) {
  return buildDict({ disabledWords: [], severityOverrides: {}, customWords, ...over });
}

describe('detectBanned · 违禁词检测(发布前安全闸)', () => {
  const base = buildDict(EMPTY_OVERRIDE);

  it('空文本 → 无命中', () => {
    expect(detectBanned('', base)).toEqual([]);
  });

  it('不含目标词 → 不误报该词', () => {
    const dict = dictWith([{ word: '紫薯布丁ZZ', severity: 'block' }]);
    const hits = detectBanned('完全无关的一段正常内容', dict);
    expect(hits.find((h) => h.word === '紫薯布丁ZZ')).toBeUndefined();
  });

  it('block 词被检出 · severity + index 正确', () => {
    const dict = dictWith([{ word: '紫薯布丁ZZ', severity: 'block' }]);
    const hits = detectBanned('开头紫薯布丁ZZ结尾', dict);
    expect(hits.length).toBe(1);
    expect(hits[0].word).toBe('紫薯布丁ZZ');
    expect(hits[0].severity).toBe('block');
    expect(hits[0].index).toBe(2); // '开头' = 2 字
  });

  it('warn 词 severity=warn', () => {
    const dict = dictWith([{ word: '芝麻馅QQ', severity: 'warn' }]);
    expect(detectBanned('芝麻馅QQ', dict)[0]?.severity).toBe('warn');
  });

  it('disabledWords 里的词不检测', () => {
    const dict = dictWith([{ word: '南瓜泥WW', severity: 'block' }], { disabledWords: ['南瓜泥WW'] });
    expect(detectBanned('南瓜泥WW', dict)).toEqual([]);
  });

  it('多个命中按 index 升序排列', () => {
    const dict = dictWith([
      { word: 'BBB', severity: 'block' },
      { word: 'AAA', severity: 'block' },
    ]);
    const hits = detectBanned('xxAAAyyBBB', dict); // AAA@2 · BBB@7
    expect(hits.map((h) => h.word)).toEqual(['AAA', 'BBB']);
    expect(hits[0].index).toBeLessThan(hits[1].index);
  });

  it('内置词库非空且含 block 词', () => {
    expect(base.allWords.length).toBeGreaterThan(0);
    expect(base.allWords.some((w) => w.severity === 'block')).toBe(true);
  });

  it('内置 block 词能在正文里被检出(防词库回归漏拦)', () => {
    const blockWord = base.allWords.find((w) => w.severity === 'block')!.word;
    const hits = detectBanned(`正常内容${blockWord}更多内容`, base);
    expect(hits.some((h) => h.word === blockWord && h.severity === 'block')).toBe(true);
  });

  it('getBannedDict() == buildDict(EMPTY_OVERRIDE)', async () => {
    const d = await getBannedDict();
    expect(d.allWords.length).toBe(base.allWords.length);
  });
});
