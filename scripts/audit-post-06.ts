import { readFileSync } from 'fs';
import { buildDict, detectBanned, EMPTY_OVERRIDE } from '../lib/banned-words';

const dict = buildDict(EMPTY_OVERRIDE);

const files = [
  { label: 'body.txt', path: '/sessions/confident-zealous-noether/mnt/奇哥讲AI/post-06/body.txt' },
  { label: 'cards-text.md', path: '/sessions/confident-zealous-noether/mnt/奇哥讲AI/post-06/cards-text.md' },
  { label: 'tags.txt', path: '/sessions/confident-zealous-noether/mnt/奇哥讲AI/post-06/tags.txt' },
];

let totalBlock = 0;
let totalWarn = 0;

for (const {label, path} of files) {
  const text = readFileSync(path, 'utf-8');
  const hits = detectBanned(text, dict);
  const blocks = hits.filter(h => h.severity === 'block');
  const warns = hits.filter(h => h.severity === 'warn');
  totalBlock += blocks.length;
  totalWarn += warns.length;

  const badge = blocks.length === 0 ? '✅' : '❌';
  console.log(`${badge} ${label}`);
  console.log(`   block: ${blocks.length}  ${blocks.map(h => `${h.word}[${h.category}]`).join(', ')}`);
  console.log(`   warn:  ${warns.length}   ${warns.map(h => `${h.word}[${h.category}]`).join(', ')}`);
  console.log('');
}

console.log(`总计: block=${totalBlock}, warn=${totalWarn}`);
if (totalBlock === 0) {
  console.log('✅ 发布拦截清零，可以一键生成');
}
if (totalWarn === 0) {
  console.log('✅ 敏感提示清零，发布页不会出现限流提示');
}
