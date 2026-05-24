// 2026-05-24 v13 P0.1 · Storage 模块统一入口
//
// 调用方:
//   import { getStorage, resolveAssetUrl } from '@/lib/storage';
//
//   // 写文件:
//   const { key, url } = await getStorage().upload('posts/post-x/cover.png', buf, { contentType: 'image/png' });
//
//   // 渲染时拿 URL:
//   const url = await resolveAssetUrl(post.coverImageUrl, { signed: post.status === 'draft' });

import type { StorageAdapter, GetUrlOptions } from './types';
import { LocalStorageAdapter } from './local';
import { AliyunOssStorageAdapter } from './aliyun-oss';

let _storage: StorageAdapter | null = null;

/** 单例 · 根据 env STORAGE_DRIVER 实例化(默认 local) */
export function getStorage(): StorageAdapter {
  if (_storage) return _storage;
  const driver = process.env.STORAGE_DRIVER ?? 'local';
  switch (driver) {
    case 'aliyun-oss': {
      const missing: string[] = [];
      const accessKeyId = process.env.ALIYUN_OSS_ACCESS_KEY_ID;
      const accessKeySecret = process.env.ALIYUN_OSS_ACCESS_KEY_SECRET;
      const bucket = process.env.ALIYUN_OSS_BUCKET;
      const region = process.env.ALIYUN_OSS_REGION;
      if (!accessKeyId) missing.push('ALIYUN_OSS_ACCESS_KEY_ID');
      if (!accessKeySecret) missing.push('ALIYUN_OSS_ACCESS_KEY_SECRET');
      if (!bucket) missing.push('ALIYUN_OSS_BUCKET');
      if (!region) missing.push('ALIYUN_OSS_REGION');
      if (missing.length > 0) {
        throw new Error(`STORAGE_DRIVER=aliyun-oss 但缺 env: ${missing.join(', ')}`);
      }
      _storage = new AliyunOssStorageAdapter({
        accessKeyId: accessKeyId!,
        accessKeySecret: accessKeySecret!,
        bucket: bucket!,
        region: region!,
        cdnDomain: process.env.ALIYUN_OSS_CDN_DOMAIN,
        internal: process.env.ALIYUN_OSS_INTERNAL === 'true',
      });
      break;
    }
    case 'local':
    default:
      _storage = new LocalStorageAdapter();
      break;
  }
  // eslint-disable-next-line no-console
  console.log(`[storage] driver=${_storage.driver}`);
  return _storage;
}

/**
 * 把 DB 字段里的 key/path 解析成可访问 URL
 * 兼容历史数据:
 *   - "/image2/post-x/0.png"     (老:相对 public 的路径 · 带前导 /)
 *   - "image2/post-x/0.png"      (新:storage key)
 *   - "https://cdn.../...png"    (老:完整 URL · 直接返回)
 *   - "/uploads/..."             (用户上传素材 · 同样处理)
 *
 * 用法:
 *   await resolveAssetUrl(post.coverImageUrl)
 *   await resolveAssetUrl(post.coverImageUrl, { signed: true, expiresInSec: 3600 })
 */
export async function resolveAssetUrl(
  keyOrUrl: string | null | undefined,
  opts?: GetUrlOptions,
): Promise<string | null> {
  if (!keyOrUrl) return null;
  // 已经是完整 URL · 直接返回
  if (keyOrUrl.startsWith('http://') || keyOrUrl.startsWith('https://')) {
    return keyOrUrl;
  }
  return getStorage().getUrl(keyOrUrl, opts);
}

/** 同步版本 · 给 React 组件 SSR 用(本地模式不需要 await) */
export function resolveAssetUrlSync(keyOrUrl: string | null | undefined): string | null {
  if (!keyOrUrl) return null;
  if (keyOrUrl.startsWith('http://') || keyOrUrl.startsWith('https://')) {
    return keyOrUrl;
  }
  // local 模式下直接拼路径(同步)
  if ((process.env.STORAGE_DRIVER ?? 'local') === 'local') {
    return keyOrUrl.startsWith('/') ? keyOrUrl : `/${keyOrUrl}`;
  }
  // 云存储模式下 · 同步版本不能给 signed URL · 只能给 public URL
  // 调用方必须确认是 public · 否则用 async resolveAssetUrl
  // eslint-disable-next-line no-console
  console.warn(
    '[resolveAssetUrlSync] 云存储模式下用同步版本 · 只能拼 public URL · 没 signed · 调用方确认 public',
  );
  return keyOrUrl.startsWith('/') ? keyOrUrl : `/${keyOrUrl}`;
}

export type { StorageAdapter, UploadOptions, GetUrlOptions, UploadResult } from './types';
export { LocalStorageAdapter } from './local';
export { AliyunOssStorageAdapter } from './aliyun-oss';
