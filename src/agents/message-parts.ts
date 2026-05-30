// 2026-05-25 v3 Phase B 件套 ① · 用户消息 multimodal 部分共用类型
//
// 设计:
//   - 前端 ChatStream 选完图片转 base64 dataUrl, 组装 MessagePart[] 发给 tRPC
//   - tRPC sendMessage 接收 parts, 存到 AgentStep.output.parts
//   - runAgent 接收 userParts, 转 AI SDK UserContent[] 给 LLM
//   - serializeStepsToMessages 历史回放时, 优先读 parts 转 multimodal content
//
// 限制:
//   - 单 part 体积上限暂用 zod 校验 dataUrl <= 6MB (大约 4.5MB 原图 base64)
//   - 不强制限 parts 数量, 但 LLM token 成本会暴涨, 前端做 UX 提示
//
// 兼容性:
//   - 用户决策 1 保留 OCR 旧链路给「📊 导入指标截图」用 (不走 parts)
//   - 普通图片附件走 parts → multimodal → GigaCoder chat/completions

import { z } from 'zod';
import type { TextPart, ImagePart, FilePart } from '@ai-sdk/provider-utils';

// ============================================================
// 类型 + zod schema
// ============================================================

export interface MessagePartText {
  kind: 'text';
  text: string;
}

export interface MessagePartImage {
  kind: 'image';
  /** data: URL · 形如 data:image/png;base64,xxx */
  dataUrl: string;
  /** MIME · 形如 image/png · image/jpeg */
  mime: string;
  /** 文件名(可选) · 仅作 UI 展示 */
  filename?: string;
}

/** 未来扩展位:application/pdf 等 */
export interface MessagePartFile {
  kind: 'file';
  dataUrl: string;
  mime: string;
  filename: string;
}

export type MessagePart = MessagePartText | MessagePartImage | MessagePartFile;

const MAX_DATAURL_BYTES = 6 * 1024 * 1024; // 6MB

export const MessagePartSchema: z.ZodType<MessagePart> = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('text'),
    text: z.string().min(1).max(8000),
  }),
  z.object({
    kind: z.literal('image'),
    dataUrl: z
      .string()
      .regex(/^data:image\/[a-zA-Z+]+;base64,/, 'dataUrl 必须是 data:image/...;base64,...')
      .max(MAX_DATAURL_BYTES, 'image dataUrl 超过 6MB 上限'),
    mime: z.string().regex(/^image\//),
    filename: z.string().max(200).optional(),
  }),
  z.object({
    kind: z.literal('file'),
    dataUrl: z.string().max(MAX_DATAURL_BYTES),
    mime: z.string().min(1),
    filename: z.string().max(200),
  }),
]);

/** 附件总量上限 · 防多图 base64 撑爆 tRPC body(单 part 已限 6MB,这里再限总和) */
export const MAX_TOTAL_PARTS_BYTES = 24 * 1024 * 1024; // 24MB(base64 字符串总长度)

/** 估算 parts 总字节(dataUrl 字符串长度 ≈ 传输字节;text 计 length) */
export function totalPartsBytes(parts: MessagePart[]): number {
  return parts.reduce((sum, p) => {
    if ('dataUrl' in p) return sum + p.dataUrl.length;
    if (p.kind === 'text') return sum + p.text.length;
    return sum;
  }, 0);
}

export const MessagePartsSchema = z
  .array(MessagePartSchema)
  .min(1)
  .max(20)
  .refine((parts) => totalPartsBytes(parts) <= MAX_TOTAL_PARTS_BYTES, {
    message: '附件总量超过 24MB 上限 · 请减少图片数量或先压缩',
  });

// ============================================================
// 转 AI SDK UserContent
// ============================================================

/**
 * dataUrl → base64 only (剥前缀)
 */
function dataUrlToBase64(dataUrl: string): string {
  const i = dataUrl.indexOf(',');
  return i >= 0 ? dataUrl.slice(i + 1) : dataUrl;
}

/**
 * 把 MessagePart[] 转成 AI SDK 的 UserContent 数组
 * (chat/completions multimodal · 已 curl 验证 gpt-5.5 支持)
 */
export function messagePartsToModelContent(
  parts: MessagePart[],
): Array<TextPart | ImagePart | FilePart> {
  const out: Array<TextPart | ImagePart | FilePart> = [];
  for (const p of parts) {
    if (p.kind === 'text') {
      out.push({ type: 'text', text: p.text });
    } else if (p.kind === 'image') {
      // AI SDK ImagePart.image 接受 base64 string · provider 内部转 OpenAI {image_url:{url}}
      // 为了让 GigaCoder 收到完整 data: URL 格式 · 这里传 dataUrl 整体 · @ai-sdk/openai 会识别
      out.push({
        type: 'image',
        image: p.dataUrl, // dataUrl 包含 mime 前缀, ai-sdk 会识别
        mediaType: p.mime,
      });
    } else if (p.kind === 'file') {
      out.push({
        type: 'file',
        data: dataUrlToBase64(p.dataUrl),
        mediaType: p.mime,
        filename: p.filename,
      });
    }
  }
  return out;
}

/**
 * 把 parts 浓缩成文本预览 (落 AgentStep.output 的 fallback text · trace viewer 文本列表用)
 */
export function messagePartsToText(parts: MessagePart[]): string {
  return parts
    .map((p) => {
      if (p.kind === 'text') return p.text;
      if (p.kind === 'image') return `[image: ${p.filename ?? p.mime}]`;
      if (p.kind === 'file') return `[file: ${p.filename}]`;
      return '';
    })
    .filter(Boolean)
    .join('\n');
}
