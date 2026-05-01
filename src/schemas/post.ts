// Zod schemas for Post CRUD + Brief
import { z } from 'zod';

export const SKELETON_VALUES = ['hpss-i', 'list', 'anti-tutorial', 'case-study'] as const;
export const skeletonSchema = z.enum(SKELETON_VALUES);

export const POST_STATUS_VALUES = [
  'brief', 'draft', 'polishing', 'ready', 'published', 'archived',
] as const;
export const postStatusSchema = z.enum(POST_STATUS_VALUES);

/** Brief 结构：选题确认后沉淀成这个 */
export const briefSchema = z.object({
  topic: z.string().min(1),
  angle: z.string().default(''),
  points: z.array(z.string()).default([]),
  audience: z.string().default(''),
  style: z.string().default(''),
  skeleton: skeletonSchema.optional(),
  insights: z.array(z.string()).default([]),   // Day 3 注入
});
export type Brief = z.infer<typeof briefSchema>;

/** 卡片数据（v0.1 CardData 等价形状，直接透传）*/
export const cardDataSchema = z.object({
  id: z.string().optional(),
  type: z.enum(['cover', 'list', 'content', 'comparison', 'cta']),
  data: z.record(z.string(), z.unknown()),
});
export type CardDataSchema = z.infer<typeof cardDataSchema>;

/** selfCheck / critic 存 JSON，不做严格 schema（生成逻辑已经在 lib/ai.ts 保证）*/
export const selfCheckSchema = z.object({
  timeAnchor: z.string().optional(),
  numberAnchor: z.string().optional(),
  brandAnchor: z.string().optional(),
  selfMock: z.string().optional(),
  skeletonUsed: skeletonSchema.optional(),
}).passthrough();

export const criticResultSchema = z.object({
  totalScore: z.number(),
  scores: z.record(z.string(), z.number()).optional(),
  highRiskWords: z.array(z.string()).optional(),
  rewriteSuggestions: z.array(z.string()).optional(),
  rulesPassed: z.array(z.string()).optional(),
  rulesFailed: z.array(z.string()).optional(),
}).passthrough();

// ---------- Inputs ----------

export const postIdSchema = z.object({ id: z.string() });

export const listPostsInputSchema = z.object({
  status: postStatusSchema.optional(),
  limit: z.number().int().min(1).max(200).default(50),
}).default({ limit: 50 });

export const createBriefInputSchema = z.object({
  brief: briefSchema,
  theme: z.string().default('warm-minimal'),
  buildsOn: z.string().optional(),          // 延续自哪篇 post（Phase 2 复盘链路）
});

export const updatePostInputSchema = z.object({
  id: z.string(),
  title: z.string().optional(),
  body: z.string().optional(),
  tags: z.array(z.string()).optional(),
  info: z.string().nullable().optional(),
  theme: z.string().optional(),
  status: postStatusSchema.optional(),
  skeleton: skeletonSchema.nullable().optional(),
  skeletonClear: z.boolean().optional(),       // 显式清除 skeleton
  publishedAt: z.string().datetime().nullable().optional(),
  postNotes: z.string().nullable().optional(),
  buildsOn: z.string().nullable().optional(),
  aigcLabeled: z.boolean().optional(),
  cards: z.array(cardDataSchema).optional(),
  brief: briefSchema.optional(),
  selfCheck: selfCheckSchema.optional(),
  critic: criticResultSchema.optional(),
});

export const generateInputSchema = z.object({
  postId: z.string(),
  skeletonOverride: skeletonSchema.optional(),
  cardCount: z.number().int().min(3).max(10).default(5),
});

export const metricsUpsertInputSchema = z.object({
  postId: z.string(),
  impressions: z.number().int().nullable().optional(),
  views: z.number().int().nullable().optional(),
  coverCtr: z.number().nullable().optional(),
  likes: z.number().int().nullable().optional(),
  comments: z.number().int().nullable().optional(),
  saves: z.number().int().nullable().optional(),
  follows: z.number().int().nullable().optional(),
  shares: z.number().int().nullable().optional(),
  avgWatchSeconds: z.number().nullable().optional(),
  source: z.enum(['manual', 'ocr', 'excel']).optional(),
});
