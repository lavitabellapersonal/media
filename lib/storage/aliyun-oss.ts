// 2026-05-24 v13 P0.1 · 阿里云 OSS 存储 adapter
//
// 生产用 · 写到阿里 OSS bucket
//
// 启用步骤:
//   1. npm install ali-oss
//   2. .env.production 配:
//      STORAGE_DRIVER=aliyun-oss
//      ALIYUN_OSS_ACCESS_KEY_ID=xxx
//      ALIYUN_OSS_ACCESS_KEY_SECRET=xxx
//      ALIYUN_OSS_BUCKET=xhs-v3-prod
//      ALIYUN_OSS_REGION=oss-cn-hangzhou(华东 1 · 跟 ECS 同区域内网免费)
//      ALIYUN_OSS_CDN_DOMAIN=https://cdn.yourdomain.com(可选 · 自定义 CDN 加速)
//   3. 取消下面 require 的注释(目前是 stub)
//
// 设计:
//   - public object(已发布内容):返回直链 URL(CDN domain 或 bucket domain)
//   - private object(草稿):返回 signed URL(1h 过期)
//   - 上传时根据 opts.public 决定 ACL
//
// 跟 ECS 同区域时:
//   - 内网走 https://{bucket}.{region}-internal.aliyuncs.com(免费)
//   - 外网走 https://{bucket}.{region}.aliyuncs.com(收费)

import type { StorageAdapter, UploadOptions, GetUrlOptions, UploadResult } from './types';

export interface AliyunOssConfig {
  accessKeyId: string;
  accessKeySecret: string;
  bucket: string;
  /** 如 'oss-cn-hangzhou' */
  region: string;
  /** 可选:自定义 CDN 加速域名(public object 用) · 不带尾 / */
  cdnDomain?: string;
  /** 是否走内网 endpoint(ECS 跟 OSS 同区域时省流量) */
  internal?: boolean;
}

export class AliyunOssStorageAdapter implements StorageAdapter {
  readonly driver = 'aliyun-oss' as const;
  private cfg: AliyunOssConfig;
  // OSS client 实例 · 装包后填类型
  private client: unknown = null;

  constructor(cfg: AliyunOssConfig) {
    this.cfg = cfg;
    // ⚠️ 启用 OSS 时取消下面注释 + 装 ali-oss 包
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    // const OSS = require('ali-oss');
    // this.client = new OSS({
    //   accessKeyId: cfg.accessKeyId,
    //   accessKeySecret: cfg.accessKeySecret,
    //   bucket: cfg.bucket,
    //   region: cfg.region,
    //   internal: cfg.internal ?? false,
    //   secure: true, // HTTPS
    // });
  }

  private normalize(key: string): string {
    return key.replace(/^\/+/, '');
  }

  /** public object 直链 · CDN 优先 · 否则 bucket domain */
  private publicUrl(key: string): string {
    const norm = this.normalize(key);
    if (this.cfg.cdnDomain) {
      return `${this.cfg.cdnDomain.replace(/\/+$/, '')}/${norm}`;
    }
    const host = `${this.cfg.bucket}.${this.cfg.region}.aliyuncs.com`;
    return `https://${host}/${norm}`;
  }

  async upload(key: string, buf: Buffer, opts?: UploadOptions): Promise<UploadResult> {
    const norm = this.normalize(key);
    if (!this.client) {
      throw new Error(
        '[AliyunOssStorageAdapter] ali-oss 未启用 · 取消 constructor 里的 require 注释 + npm install ali-oss',
      );
    }
    // const headers: Record<string, string> = {};
    // if (opts?.contentType) headers['Content-Type'] = opts.contentType;
    // if (opts?.public) headers['x-oss-object-acl'] = 'public-read';
    // else headers['x-oss-object-acl'] = 'private';
    // await this.client.put(norm, buf, { headers });
    void opts;
    // 返回 URL:public 直接拼 · private 给 signed
    const url = opts?.public ? this.publicUrl(norm) : await this.getUrl(norm, { signed: true });
    return { key: norm, url };
  }

  async getUrl(key: string, opts?: GetUrlOptions): Promise<string> {
    const norm = this.normalize(key);
    if (opts?.signed) {
      if (!this.client) {
        throw new Error('[AliyunOssStorageAdapter] ali-oss 未启用');
      }
      // const ossClient = this.client as { signatureUrl: (key: string, opts: {expires: number}) => string };
      // return ossClient.signatureUrl(norm, { expires: opts.expiresInSec ?? 3600 });
      throw new Error('[AliyunOssStorageAdapter] signed URL 需启用 ali-oss');
    }
    return this.publicUrl(norm);
  }

  async delete(key: string): Promise<void> {
    const norm = this.normalize(key);
    if (!this.client) {
      throw new Error('[AliyunOssStorageAdapter] ali-oss 未启用');
    }
    // await this.client.delete(norm);
    void norm;
  }

  async exists(key: string): Promise<boolean> {
    const norm = this.normalize(key);
    if (!this.client) {
      throw new Error('[AliyunOssStorageAdapter] ali-oss 未启用');
    }
    // try {
    //   await this.client.head(norm);
    //   return true;
    // } catch { return false; }
    void norm;
    return false;
  }
}
