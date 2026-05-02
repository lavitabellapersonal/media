// 统一 tool registry：把所有分类合到一个 record，喂给 streamText({tools})
import type { AgentCtx } from './types';
import { buildQueryTools } from './tools/query';
import { buildWriteTools } from './tools/write';
import { buildPublishTools } from './tools/publish';
import { buildInteractionTools } from './tools/interaction';

export const HIGH_RISK_TOOLS = ['markPublished'] as const;

/**
 * 给 agent 看的全量 tool registry
 *
 * 数量统计：
 *   - query: 5 个 (listRecentPublishedPosts, getPost, accountStats, getDailyInsight, getCurrentAccount)
 *   - write: 5 个 (createBrief, generatePost, runCritic, applyCriticDiff, updatePostField)
 *   - publish: 4 个 (selectTheme, packageZip, revealInFinder, markPublished)
 *   - interaction: 1 个 (askUserToConfirm)
 *   合计 15 个
 */
export function buildToolRegistry(ctx: AgentCtx) {
  return {
    ...buildQueryTools(ctx),
    ...buildWriteTools(ctx),
    ...buildPublishTools(ctx),
    ...buildInteractionTools(ctx),
  };
}

export type ToolRegistry = ReturnType<typeof buildToolRegistry>;
export type ToolName = keyof ToolRegistry;
