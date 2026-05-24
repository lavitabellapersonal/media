// 统一 tool registry：把所有分类合到一个 record，喂给 streamText({tools})
import type { AgentCtx } from './types';
import { buildQueryTools } from './tools/query';
import { buildWriteTools } from './tools/write';
import { buildPublishTools } from './tools/publish';
import { buildInteractionTools } from './tools/interaction';
import { buildWorkflowTools } from './tools/workflow';
import { buildImage2Tools } from './tools/image2';
import { buildExternalSearchTools } from './tools/search';
import { buildShortVideoTools } from './tools/video-short';
import { buildLongVideoTools } from './tools/video-long';
import { buildPPTVideoTools } from './tools/video-ppt';
import { buildScreenDemoTools } from './tools/video-screen-demo';
import { buildQualityTools } from './tools/quality';
import { buildImportTools } from './tools/import';

export const HIGH_RISK_TOOLS = ['markPublished'] as const;

/**
 * 给 agent 看的全量 tool registry
 *
 * 数量统计(2026-05-12 质量加固后):
 *   - query: 7 个
 *   - write: 8 个 (加 generatePostText + detectBannedInPost + applyBannedReplace)
 *   - publish: 4 个
 *   - interaction: 1 个 (kind 扩到 7 种)
 *   - workflow: 2 个
 *   - image2: 3 个 (planVisualScenes / generateImage2Scene / regenerateImage2)
 *   - search: 2 个
 *   - video-short: 4 个 (generateShortScript / generateVideoImages · 2026-05-17 v2 gpt-image-2 / renderShortVideoHyperframes / generateVoiceForVideo · 2026-05-16 Minimax TTS)
 *   - video-long: 2 个 (generateLongScript / renderLongVideoRemotion)
 *   - import: 5 个 (parseMetricsCsv / parseXhsBatchTitles / listXhsTrendSnapshots / searchXhsViaTavily / expandQueryFromNiches)
 *   合计 38 个
 */
export function buildToolRegistry(ctx: AgentCtx) {
  return {
    ...buildQueryTools(ctx),
    ...buildWriteTools(ctx),
    ...buildPublishTools(ctx),
    ...buildInteractionTools(ctx),
    ...buildWorkflowTools(ctx),
    ...buildImage2Tools(ctx),
    ...buildExternalSearchTools(ctx),
    ...buildShortVideoTools(ctx),
    ...buildLongVideoTools(ctx),
    ...buildPPTVideoTools(ctx),
    ...buildScreenDemoTools(ctx),
    ...buildQualityTools(ctx),
    ...buildImportTools(ctx),
  };
}

export type ToolRegistry = ReturnType<typeof buildToolRegistry>;
export type ToolName = keyof ToolRegistry;
