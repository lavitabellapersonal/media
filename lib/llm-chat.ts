// 通用 LLM chat 调用工具 — JSON 输出
// 用于:Stage B planVisualScenes / Stage C generateShortScript / Stage D generateLongScript / ...
//
// 走 GigaCoder /v1/chat/completions(跟 v2 chat 模式一致),非流式,直接拿完整 JSON 回应。
// 模型默认 gpt-5.5(env AGENT_LLM_MODEL 配)
// 错误处理:HTTP 非 2xx 抛错;JSON parse 失败重试 1 次(LLM 偶尔输出 markdown 包)

import { getApiKey, API_BASE } from './ai';

const DEFAULT_MODEL = process.env.AGENT_LLM_MODEL || 'gpt-5.5';

export interface ChatJSONOpts {
  system: string;
  user: string;
  model?: string;
  maxTokens?: number;
  temperature?: number;
}

/**
 * 调 LLM 出 JSON。LLM 输出会被 strip markdown code fence + JSON.parse。
 *
 * @returns 解析后的 JSON 对象(类型由调用方泛型指定,本函数不校验内容)
 */
export async function chatJSON<T = unknown>(opts: ChatJSONOpts): Promise<T> {
  const model = opts.model || DEFAULT_MODEL;
  const apiKey = getApiKey();
  const url = `${API_BASE}/v1/chat/completions`;

  const body = {
    model,
    messages: [
      { role: 'system', content: opts.system },
      { role: 'user', content: opts.user },
    ],
    max_tokens: opts.maxTokens ?? 3000,
    temperature: opts.temperature ?? 0.7,
    response_format: { type: 'json_object' as const },
  };

  // 2026-05-29 rev2.2 · retry/退避(429/503/5xx + 网络错误)· GigaCoder 韧性
  const reqBody = JSON.stringify(body);
  const MAX_ATTEMPT = 3;
  let res: Response | null = null;
  for (let attempt = 0; attempt < MAX_ATTEMPT; attempt++) {
    try {
      res = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: reqBody,
      });
    } catch (netErr) {
      if (attempt < MAX_ATTEMPT - 1) {
        await new Promise((r) => setTimeout(r, 500 * 2 ** attempt + Math.random() * 300));
        continue;
      }
      throw netErr;
    }
    if ((res.status === 429 || res.status >= 500) && attempt < MAX_ATTEMPT - 1) {
      await new Promise((r) => setTimeout(r, 500 * 2 ** attempt + Math.random() * 300));
      continue;
    }
    break;
  }

  if (!res) throw new Error('chatJSON 无响应(重试耗尽)');
  if (!res.ok) {
    const text = await res.text();
    throw new Error(
      `chatJSON HTTP ${res.status}: ${text.slice(0, 300)}`,
    );
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error('chatJSON 响应里没有 choices[0].message.content');
  }

  // strip markdown code fence(LLM 偶尔不听 response_format,加 ```json ... ```)
  const cleaned = content
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned) as T;
  } catch (e) {
    throw new Error(
      `chatJSON 输出不是合法 JSON: ${(e as Error).message}\n--- 原文 ---\n${cleaned.slice(0, 500)}`,
    );
  }
}
