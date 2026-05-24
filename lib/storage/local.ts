// 2026-05-24 v13 P0.1 · 本地存储 adapter
//
// 本地 dev 用 · 写到 public/ 目录 · Next.js 自动 HTTP 服务
//
// ⚠️ 注意:本地模式下文件公开访问(Next.js public/ 默认行为)
// 草稿文件如果想"准私有"(防 URL 枚举)· 走 cuid 路径足够防普通用户 · 但不防爬虫
// 真要严格 · 必须 prod 切 aliyun-oss + signed URL

import fs from 'fs/promises';
import fssync from 'fs';
import path from 'path';
import type { StorageAdapter, UploadOptions, GetUrlOptions, UploadResult } from './types';

export class LocalStorageAdapter implements StorageAdapter {
  readonly driver = 'local' as const;
  private root: string;

  constructor(opts: { root?: string } = {}) {
    this.root = opts.root ?? path.join(process.cwd(), 'public');
  }

  /** 把 key 规范化为相对路径(去掉前导 /) */
  private normalize(key: string): string {
    return key.replace(/^\/+/, '');
  }

  async upload(key: string, buf: Buffer, _opts?: UploadOptions): Promise<UploadResult> {
    const norm = this.normalize(key);
    const full = path.join(this.root, norm);
    await fs.mkdir(path.dirname(full), { recursive: true });
    await fs.writeFile(full, buf);
    return { key: norm, url: `/${norm}` };
  }

  async getUrl(key: string, _opts?: GetUrlOptions): Promise<string> {
    const norm = this.normalize(key);
    return `/${norm}`;
  }

  async delete(key: string): Promise<void> {
    const norm = this.normalize(key);
    const full = path.join(this.root, norm);
    await fs.unlink(full).catch(() => {});
  }

  async exists(key: string): Promise<boolean> {
    const norm = this.normalize(key);
    const full = path.join(this.root, norm);
    return new Promise((resolve) => {
      fssync.access(full, (err) => resolve(!err));
    });
  }
}
