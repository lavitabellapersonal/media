// 2026-05-24 v13 P0.1 · Storage adapter 抽象层
//
// 设计目标:
//   - 本地 dev 走 LocalStorageAdapter(写到 public/)
//   - 生产走 AliyunOssStorageAdapter(写到阿里 OSS)
//   - 渲染层 / 写文件层都通过 getStorage() 调用 · 不直连 fs / oss
//   - DB 字段(Post.imageUrls / videoUrl / coverImageUrl / voiceNarrationUrl)存「key」
//     · 兼容老数据:key 是 "/image2/post-x/0.png" 这种以 / 开头的(local 模式直接用)
//     · 新数据:key 是 "posts/post-x/cards/0.png" 这种不带前导 /

/** key 命名规范(新数据 · 旧数据继续兼容)
 *   posts/{postId}/cover.png                     · 封面
 *   posts/{postId}/cards/{idx}.png               · 图卡(image_cards / image_ai)
 *   posts/{postId}/video.mp4                     · 视频成片
 *   posts/{postId}/frames/{idx}.png              · 视频帧底图
 *   posts/{postId}/audio/narration.mp3           · 配音
 *   uploads/{accountId}/{assetId}.{ext}          · 用户上传素材(v12 时启用)
 */

export interface UploadOptions {
  /** MIME type · 不传则按扩展名猜 */
  contentType?: string;
  /**
   * 公开访问(已发布的图)vs 私有访问(草稿)
   * - true:object 设公开 · getUrl 不需要 signed
   * - false(默认):object 私有 · getUrl 需要 signed
   */
  public?: boolean;
}

export interface GetUrlOptions {
  /** 是否生成 signed URL(只对私有 object 才需要) */
  signed?: boolean;
  /** signed URL 过期秒数 · 默认 3600(1h) */
  expiresInSec?: number;
}

export interface UploadResult {
  /** 实际存储的 key(可能跟传入的 key 不同 · 比如自动补 prefix) */
  key: string;
  /** 立即可访问的 URL(public 直链 / signed URL / 本地 path) */
  url: string;
}

/**
 * 存储 adapter 接口 · 所有实现都遵循
 */
export interface StorageAdapter {
  /** 上传文件 · 返回 { key, url } */
  upload(key: string, buf: Buffer, opts?: UploadOptions): Promise<UploadResult>;
  /** 拿 URL(可 signed) */
  getUrl(key: string, opts?: GetUrlOptions): Promise<string>;
  /** 删文件 */
  delete(key: string): Promise<void>;
  /** 文件存在? */
  exists(key: string): Promise<boolean>;
  /** 当前 driver 名(便于调试 / log) */
  readonly driver: 'local' | 'aliyun-oss' | 'tencent-cos' | 's3';
}
