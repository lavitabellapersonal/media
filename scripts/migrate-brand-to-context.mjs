#!/usr/bin/env node
// 2026-05-25 hotfix H1 · 一次性批改 200 个图卡组件
// 把 `BRAND.xxx` 改成 `brand.xxx` (走 useBrand context)
//
// 用法: node scripts/migrate-brand-to-context.mjs [--dry-run]

import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const ROOT = path.join(process.cwd(), 'components/templates');
const DRY = process.argv.includes('--dry-run');

// 找所有用 BRAND. 的文件
const found = execSync(`grep -rln "BRAND\\." ${ROOT} || true`, { encoding: 'utf8' })
  .split('\n')
  .map((s) => s.trim())
  .filter(Boolean)
  .filter((f) => f.endsWith('.tsx'));

console.log(`==> ${found.length} 个文件需要处理 (DRY=${DRY})`);

let updated = 0;
let skipped = 0;
const issues = [];

for (const file of found) {
  const src = fs.readFileSync(file, 'utf8');
  let out = src;

  // 1. 确保 'use client' 在顶部 (有可能是空行后才有 import)
  if (!/^['"]use client['"];?/m.test(out.split('\n').slice(0, 3).join('\n'))) {
    out = `'use client';\n` + out;
  }

  // 2. 删 import 里的 BRAND, 保留其它
  // case A: `import { BRAND, THEME_COLORS } from '@/lib/templates';`
  // case B: `import { BRAND } from '@/lib/templates';`
  // case C: `import { THEME_COLORS, BRAND } from '@/lib/templates';`
  out = out.replace(
    /import\s*\{\s*([^}]+?)\s*\}\s*from\s*['"]@\/lib\/templates['"];?/g,
    (_m, members) => {
      const list = members.split(',').map((s) => s.trim()).filter(Boolean);
      const filtered = list.filter((s) => s !== 'BRAND');
      if (filtered.length === 0) return ''; // 完全删除
      return `import { ${filtered.join(', ')} } from '@/lib/templates';`;
    },
  );

  // 3. 加 useBrand import (在 import 区块末尾)
  if (!/from\s*['"]@\/lib\/brand-context['"]/.test(out)) {
    // 找最后一个 import 语句
    const lines = out.split('\n');
    let lastImportIdx = -1;
    for (let i = 0; i < lines.length; i++) {
      if (/^import\s/.test(lines[i])) lastImportIdx = i;
    }
    if (lastImportIdx >= 0) {
      lines.splice(lastImportIdx + 1, 0, `import { useBrand } from '@/lib/brand-context';`);
      out = lines.join('\n');
    } else {
      // 没有 import,放最前
      out = `import { useBrand } from '@/lib/brand-context';\n` + out;
    }
  }

  // 4. 在 export default function XxxCard(...) { 函数体加 const brand = useBrand();
  // 找 `export default function NAME({...}: ...) {`
  let modifiedFn = false;
  out = out.replace(
    /(export\s+default\s+function\s+\w+\([^)]*\)\s*\{\s*\n)/,
    (m) => {
      modifiedFn = true;
      return `${m}  const brand = useBrand();\n`;
    },
  );
  if (!modifiedFn) {
    issues.push({ file, reason: '找不到 export default function 函数体' });
    skipped++;
    continue;
  }

  // 5. 全文 BRAND.xxx → brand.xxx
  // 注意只替换 BRAND.{name/handle/slogan/footer}, 保留 BRAND.defaultTags 之类(其实卡片里没用到)
  out = out.replace(/\bBRAND\.(name|handle|slogan|footer)\b/g, 'brand.$1');

  // 6. 检查没漏的 BRAND.
  if (/\bBRAND\./.test(out)) {
    issues.push({ file, reason: `仍有未替换的 BRAND. 引用` });
  }

  if (out !== src) {
    if (!DRY) fs.writeFileSync(file, out, 'utf8');
    updated++;
  }
}

console.log(`==> ${updated} 个文件已${DRY ? '(dry)' : ''}更新`);
console.log(`==> ${skipped} 个文件跳过`);
if (issues.length > 0) {
  console.log(`\n⚠️ ${issues.length} 个问题:`);
  for (const i of issues) {
    console.log(`  - ${i.file}: ${i.reason}`);
  }
}

// 验证: 全文应该没有 BRAND.{name,handle,slogan,footer} 残留
const remaining = execSync(
  `grep -rE "BRAND\\.(name|handle|slogan|footer)" ${ROOT} || true`,
  { encoding: 'utf8' },
).trim();
if (remaining) {
  console.log(`\n❌ 仍有残留 (前 10 行):`);
  console.log(remaining.split('\n').slice(0, 10).join('\n'));
  process.exit(1);
}
console.log('\n✅ grep 验证: components/templates 下零残留 BRAND.{name|handle|slogan|footer}');
