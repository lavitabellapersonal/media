// GigaCoder via Vercel AI SDK 的 OpenAI provider
import { createOpenAI } from '@ai-sdk/openai';

let cached: ReturnType<typeof createOpenAI> | null = null;

export function getGigaCoderProvider() {
  if (cached) return cached;
  const baseURL = process.env.XHS_API_BASE;
  const apiKey = process.env.XHS_API_KEY;
  if (!baseURL || !apiKey) {
    throw new Error('XHS_API_BASE or XHS_API_KEY missing in env');
  }
  cached = createOpenAI({
    baseURL,
    apiKey,
    // 重要：GigaCoder 唯一可用模型 gpt-5.5 走 /v1/chat/completions
    // @ai-sdk/openai 默认就是 chat completions
  });
  return cached;
}

export const DEFAULT_MODEL_ID = process.env.AGENT_LLM_MODEL || 'gpt-5.5';

/** 获取默认 LanguageModel（强制走 chat/completions，不用 /responses）
 *  GigaCoder 在 /responses 上跑 multi-turn 时要求 store=true；
 *  我们走 chat/completions 简单稳定。
 */
export function getDefaultModel() {
  return getGigaCoderProvider().chat(DEFAULT_MODEL_ID);
}
