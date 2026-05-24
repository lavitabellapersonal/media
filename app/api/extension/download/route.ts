// 2026-05-23 v11 · 动态打包 chrome-extension/ 成 zip 给用户下载
//
// 用法:在 /help/extension 页面点「下载插件」按钮
//   → GET /api/extension/download
//   → 实时读 chrome-extension/ 目录 + archiver 打包 + 返回 zip stream
//
// 版本号从 chrome-extension/manifest.json 自动取
// 文件名:xhs-helper-v{version}.zip(给用户清晰看)

import { NextResponse } from 'next/server';
import archiver from 'archiver';
import fs from 'fs';
import path from 'path';

export const runtime = 'nodejs';

export async function GET() {
  const extDir = path.resolve(process.cwd(), 'chrome-extension');

  // 检查目录存在
  if (!fs.existsSync(extDir)) {
    return NextResponse.json(
      { error: 'chrome-extension 目录不存在' },
      { status: 500 },
    );
  }

  // 读 manifest 拿版本号
  let version = '0.0.0';
  try {
    const manifestPath = path.join(extDir, 'manifest.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    version = manifest.version ?? '0.0.0';
  } catch {
    // 用默认版本
  }

  const archive = archiver('zip', { zlib: { level: 9 } });

  // 把 chrome-extension/ 整个目录(排除 .DS_Store / .git)塞进 zip
  archive.glob('**/*', {
    cwd: extDir,
    ignore: ['.DS_Store', '**/.DS_Store', '.git/**'],
  });

  // 等 archive 完成
  archive.finalize();

  // archive 是 Node Readable · 转 Web ReadableStream
  // Next.js 16 接受 Web ReadableStream / Buffer · 这里用 Buffer 模式(扩展很小 ~50KB)
  const chunks: Buffer[] = [];
  for await (const chunk of archive) {
    chunks.push(chunk as Buffer);
  }
  const buffer = Buffer.concat(chunks);

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="xhs-helper-v${version}.zip"`,
      'Content-Length': String(buffer.byteLength),
      'Cache-Control': 'no-cache, no-store',
    },
  });
}
