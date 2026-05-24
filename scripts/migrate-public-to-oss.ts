// 2026-05-24 v13 P0.1 · 一次性把现有 public/ 用户数据迁移到阿里 OSS
//
// 跑法(部署前 · 在能访问 OSS 的机器上跑):
//   cd /Users/weiqi/xiaohongshu/system-v3
//   STORAGE_DRIVER=aliyun-oss \
//   ALIYUN_OSS_ACCESS_KEY_ID=xxx ALIYUN_OSS_ACCESS_KEY_SECRET=xxx \
//   ALIYUN_OSS_BUCKET=xhs-v3-prod ALIYUN_OSS_REGION=oss-cn-hangzhou \
//   npx tsx scripts/migrate-public-to-oss.ts
//
// 处理范围(全部递归)
//   public/image2/post-*/*.png       → image2/post-*/*.png(OSS)
//   public/video/post-*/cover.png    → video/post-*/cover.png(OSS)
//   public/video/post-*/short.mp4    → video/post-*/short.mp4(OSS)
//   public/audio/post-*/narration.mp3 → audio/post-*/narration.mp3(OSS)
//   public/uploads/**                → uploads/**(OSS)
//
// 验证:每个上传后 storage.exists(key) check · 失败 retry 3 次
// 完成后不删本地文件 · 留 fallback(运维确认后手动 rm -rf)

import fs from 'fs/promises';
import path from 'path';
import { getStorage } from '../lib/storage';

const PUBLIC_ROOT = path.join(process.cwd(), 'public');
const TARGETS = ['image2', 'video', 'audio', 'uploads'] as const;

interface Stats {
  scanned: number;
  uploaded: number;
  skipped: number;
  failed: number;
  totalBytes: number;
}

async function* walk(dir: string): AsyncGenerator<string> {
  let entries: import('fs').Dirent[];
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      yield* walk(full);
    } else if (e.isFile()) {
      yield full;
    }
  }
}

function contentTypeOf(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  const map: Record<string, string> = {
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.mp4': 'video/mp4',
    '.webm': 'video/webm',
    '.mp3': 'audio/mpeg',
    '.wav': 'audio/wav',
  };
  return map[ext] ?? 'application/octet-stream';
}

async function uploadWithRetry(
  storage: ReturnType<typeof getStorage>,
  key: string,
  buf: Buffer,
  contentType: string,
  maxRetry = 3,
): Promise<boolean> {
  for (let i = 0; i < maxRetry; i++) {
    try {
      await storage.upload(key, buf, { contentType });
      // 上传后 verify
      const ok = await storage.exists(key);
      if (ok) return true;
      // eslint-disable-next-line no-console
      console.warn(`  upload 但 exists check 失败 · retry ${i + 1}/${maxRetry}: ${key}`);
    } catch (err) {
      // eslint-disable-next-line no-console
      console.warn(`  upload 失败 · retry ${i + 1}/${maxRetry}: ${key} · ${(err as Error).message?.slice(0, 80)}`);
    }
    await new Promise((r) => setTimeout(r, 1000 * (i + 1))); // 1s/2s/3s 退避
  }
  return false;
}

(async () => {
  const storage = getStorage();
  // eslint-disable-next-line no-console
  console.log(`=== migrate-public-to-oss · driver=${storage.driver} ===\n`);

  if (storage.driver === 'local') {
    // eslint-disable-next-line no-console
    console.error('❌ STORAGE_DRIVER=local · 无需迁移 · 改成 aliyun-oss 再跑');
    process.exit(1);
  }

  const stats: Stats = { scanned: 0, uploaded: 0, skipped: 0, failed: 0, totalBytes: 0 };
  const t0 = Date.now();

  for (const sub of TARGETS) {
    const subDir = path.join(PUBLIC_ROOT, sub);
    try {
      await fs.access(subDir);
    } catch {
      // eslint-disable-next-line no-console
      console.log(`目录不存在 · 跳过: public/${sub}/`);
      continue;
    }
    // eslint-disable-next-line no-console
    console.log(`\n=== 扫描 public/${sub}/ ===`);
    for await (const filePath of walk(subDir)) {
      stats.scanned++;
      const relKey = path.relative(PUBLIC_ROOT, filePath); // 如 "image2/post-49/0.png"
      const filename = path.basename(filePath);
      // 跳过隐藏文件
      if (filename.startsWith('.')) {
        stats.skipped++;
        continue;
      }

      // 已存在 · 跳过
      if (await storage.exists(relKey)) {
        stats.skipped++;
        if (stats.scanned % 50 === 0) {
          // eslint-disable-next-line no-console
          console.log(`  [${stats.scanned}] 已存在 · 跳过: ${relKey}`);
        }
        continue;
      }

      const buf = await fs.readFile(filePath);
      const ok = await uploadWithRetry(storage, relKey, buf, contentTypeOf(filename));
      if (ok) {
        stats.uploaded++;
        stats.totalBytes += buf.byteLength;
        // eslint-disable-next-line no-console
        console.log(`  ✓ ${relKey} (${(buf.byteLength / 1024).toFixed(1)} KB)`);
      } else {
        stats.failed++;
        // eslint-disable-next-line no-console
        console.error(`  ✗ ${relKey} · 重试 3 次失败`);
      }
    }
  }

  const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
  // eslint-disable-next-line no-console
  console.log(`\n═══════════════════════════════════════`);
  // eslint-disable-next-line no-console
  console.log(`  迁移完成 · ${elapsed}s`);
  // eslint-disable-next-line no-console
  console.log(`═══════════════════════════════════════`);
  // eslint-disable-next-line no-console
  console.log(`  扫描:    ${stats.scanned}`);
  // eslint-disable-next-line no-console
  console.log(`  上传:    ${stats.uploaded}`);
  // eslint-disable-next-line no-console
  console.log(`  跳过:    ${stats.skipped}(已存在 / 隐藏)`);
  // eslint-disable-next-line no-console
  console.log(`  失败:    ${stats.failed}`);
  // eslint-disable-next-line no-console
  console.log(`  总流量:  ${(stats.totalBytes / 1024 / 1024).toFixed(2)} MB`);
  // eslint-disable-next-line no-console
  console.log('');
  // eslint-disable-next-line no-console
  console.log('⚠️ 本地 public/ 没删 · 验证 OSS 数据 OK 后再手动:');
  // eslint-disable-next-line no-console
  console.log('   rm -rf public/image2 public/video public/audio public/uploads');
  process.exit(stats.failed === 0 ? 0 : 1);
})();
