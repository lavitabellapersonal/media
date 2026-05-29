// image2 生图 lib · 调 GigaCoder /v1/images/generations 用 gpt-image-2 model
// 已实测: 200 OK / 单张 ~55s / 1024×1024 PNG / 约 2MB / 自带 revised_prompt

const API_BASE = process.env.XHS_API_BASE || 'https://www.gigacoder.org/api';
const MODEL = 'gpt-image-2'; // GigaCoder 该 key 下唯一可用的图像模型

export interface Image2GenOpts {
  prompt: string;
  size?: '1024x1024' | '1024x1536' | '1536x1024';
  /** 单张生成的 timeout(ms),默认 180000 = 3 分钟 */
  timeoutMs?: number;
}

export interface Image2GenResult {
  /** 原 base64 PNG bytes(不带 data: 前缀) */
  base64: string;
  /** GigaCoder/OpenAI 改写后的实际 prompt(可记录到 imagePrompts) */
  revisedPrompt: string;
  /** 生成耗时(ms) */
  ms: number;
}

class Image2APIError extends Error {
  constructor(public status: number, public detail: string) {
    super(`Image2 API ${status}: ${detail.slice(0, 200)}`);
    this.name = 'Image2APIError';
  }
}

class Image2NotConfiguredError extends Error {
  code = 'IMAGE2_NOT_CONFIGURED' as const;
}

export function isImage2Configured(): boolean {
  return !!process.env.XHS_API_KEY;
}

/**
 * 生成 1 张图。返回 base64 PNG + 改写后的 prompt。
 * 调用方负责把 base64 写入 disk 文件。
 *
 * 注意:GigaCoder 此模型单张 ~55s,N 张串行调要 N×55s。
 * 不要在请求超时严格的环境(如 Vercel Edge < 60s)直接调,
 * 应该 fire-and-forget + db 状态机 + 前端轮询。
 */
export async function generateImage2(opts: Image2GenOpts): Promise<Image2GenResult> {
  const apiKey = process.env.XHS_API_KEY;
  if (!apiKey) {
    throw new Image2NotConfiguredError(
      'Image2 未配置:请在 .env 设 XHS_API_KEY (GigaCoder key)',
    );
  }
  if (!opts.prompt || !opts.prompt.trim()) {
    throw new Error('image2 prompt 为空');
  }

  const url = `${API_BASE}/v1/images/generations`;
  const body = {
    model: MODEL,
    prompt: opts.prompt.trim(),
    n: 1,
    size: opts.size ?? '1024x1536', // 2026-05-29 rev2.5 · 默认竖图(2:3 贴近小红书 3:4)而非方图
  };

  const t0 = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(
    () => controller.abort(),
    opts.timeoutMs ?? 180_000,
  );

  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) {
    const text = await res.text().catch(() => '<no body>');
    throw new Image2APIError(res.status, text);
  }

  // OpenAI compat 响应: {created, data: [{b64_json, revised_prompt}]}
  const data = (await res.json()) as {
    created?: number;
    data?: Array<{ b64_json?: string; revised_prompt?: string }>;
    error?: unknown;
    code?: string;
  };

  if (data.code || data.error) {
    throw new Image2APIError(
      res.status,
      `code=${data.code} error=${JSON.stringify(data.error).slice(0, 150)}`,
    );
  }

  const item = data.data?.[0];
  if (!item || !item.b64_json) {
    throw new Image2APIError(
      res.status,
      `响应缺 data[0].b64_json: ${JSON.stringify(data).slice(0, 200)}`,
    );
  }

  return {
    base64: item.b64_json,
    revisedPrompt: item.revised_prompt ?? '',
    ms: Date.now() - t0,
  };
}

export { Image2APIError, Image2NotConfiguredError };
