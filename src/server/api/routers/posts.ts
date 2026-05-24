// posts router
import { TRPCError } from '@trpc/server';
import { Prisma, PostStatus } from '@prisma/client';
import { z } from 'zod';
import {
  createBriefInputSchema,
  generateInputSchema,
  listPostsInputSchema,
  metricsUpsertInputSchema,
  postIdSchema,
  updatePostInputSchema,
} from '@/src/schemas/post';
import { createTRPCRouter, accountProcedure, publicProcedure } from '../trpc';
import { nextPostId } from '../../lib/post-id';
import { toPrismaSkeleton, toV01Skeleton } from '../../lib/skeleton-map';
import { generateFromTopic, recognizeMetricsFromImage } from '@/lib/ai';
import { computeCES, computeCESFromRaw } from '@/lib/metrics';
import type { Skeleton as V01Skeleton, ThemeId } from '@/lib/types';

export const postsRouter = createTRPCRouter({
  /** 列出当前账号的 posts */
  list: accountProcedure
    .input(listPostsInputSchema)
    .query(async ({ ctx, input }) => {
      return ctx.prisma.post.findMany({
        where: {
          accountId: ctx.accountId,
          ...(input.status ? { status: input.status as PostStatus } : {}),
        },
        orderBy: { updatedAt: 'desc' },
        take: input.limit,
        include: { metrics: true },
      });
    }),

  /** 取单个 post */
  get: publicProcedure
    .input(postIdSchema)
    .query(async ({ ctx, input }) => {
      const post = await ctx.prisma.post.findUnique({
        where: { id: input.id },
        include: { metrics: true },
      });
      if (!post) throw new TRPCError({ code: 'NOT_FOUND', message: 'post 不存在' });
      return post;
    }),

  /** 选题确认：创建 status=brief 的空 post，返回 id */
  createBrief: accountProcedure
    .input(createBriefInputSchema)
    .mutation(async ({ ctx, input }) => {
      const id = await nextPostId();
      const post = await ctx.prisma.post.create({
        data: {
          id,
          accountId: ctx.accountId,
          title: input.brief.topic,                 // 先用 topic 占位
          theme: input.theme,
          body: '',
          tags: [],
          info: null,
          status: PostStatus.brief,
          skeleton: toPrismaSkeleton(input.brief.skeleton ?? null),
          cards: [],                                 // Json 字段
          brief: input.brief as Prisma.InputJsonValue,
          buildsOn: input.buildsOn ?? null,
          aigcLabeled: false,
        },
      });
      return { id: post.id };
    }),

  /** AI 生成：读 brief → 调 runWithQualityGate → 写回 title/cards/body/tags/selfCheck/critic */
  generate: accountProcedure
    .input(generateInputSchema)
    .mutation(async ({ ctx, input }) => {
      const post = await ctx.prisma.post.findUnique({ where: { id: input.postId } });
      if (!post) throw new TRPCError({ code: 'NOT_FOUND', message: 'post 不存在' });
      if (post.accountId !== ctx.accountId) {
        throw new TRPCError({ code: 'FORBIDDEN', message: '该 post 不属于当前账号' });
      }
      const brief = post.brief as Record<string, unknown> | null;
      if (!brief || typeof brief !== 'object' || !('topic' in brief)) {
        throw new TRPCError({ code: 'PRECONDITION_FAILED', message: '该 post 没有 brief，无法生成' });
      }

      // 构造 topic 文本
      const topic = String(brief.topic ?? post.title ?? '');
      const angle = String((brief as Record<string, unknown>).angle ?? '');
      const pointsRaw = (brief as Record<string, unknown>).points;
      const points = Array.isArray(pointsRaw) ? pointsRaw.map(String) : [];
      const audience = String((brief as Record<string, unknown>).audience ?? '');
      const richTopic = [
        topic,
        angle ? `角度：${angle}` : '',
        points.length ? `要点：\n${points.map(p => `- ${p}`).join('\n')}` : '',
        audience ? `受众：${audience}` : '',
      ].filter(Boolean).join('\n\n');

      const skeletonV01 = input.skeletonOverride ?? toV01Skeleton(post.skeleton);
      const theme = post.theme as ThemeId;

      const result = await generateFromTopic(
        richTopic,
        theme,
        input.cardCount,
        (skeletonV01 as V01Skeleton | undefined) ?? undefined,
      );

      // 写回 DB
      const updated = await ctx.prisma.post.update({
        where: { id: input.postId },
        data: {
          title: result.title,
          body: result.body,
          tags: result.tags,
          cards: result.cards as unknown as Prisma.InputJsonValue,
          skeleton: toPrismaSkeleton((result.skeleton as string | undefined) ?? skeletonV01),
          selfCheck: result.selfCheck
            ? (result.selfCheck as unknown as Prisma.InputJsonValue)
            : Prisma.JsonNull,
          critic: result.critic
            ? (result.critic as unknown as Prisma.InputJsonValue)
            : Prisma.JsonNull,
          status: PostStatus.draft,
          // AI 生成的内容按法规必须在发布时标注 AIGC；默认自动勾，用户仍可在编辑器手动取消
          aigcLabeled: true,
        },
      });

      return {
        post: updated,
        retries: result.retries,
        critic: result.critic ?? null,
      };
    }),

  /** 更新 post（title / body / tags / status / cards 等）*/
  update: accountProcedure
    .input(updatePostInputSchema)
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.prisma.post.findUnique({ where: { id: input.id } });
      if (!existing) throw new TRPCError({ code: 'NOT_FOUND', message: 'post 不存在' });
      if (existing.accountId !== ctx.accountId) {
        throw new TRPCError({ code: 'FORBIDDEN', message: '该 post 不属于当前账号' });
      }

      const data: Prisma.PostUpdateInput = {};
      if (input.title !== undefined) data.title = input.title;
      if (input.body !== undefined) data.body = input.body;
      if (input.tags !== undefined) data.tags = input.tags;
      if (input.info !== undefined) data.info = input.info;
      if (input.theme !== undefined) data.theme = input.theme;
      if (input.status !== undefined) data.status = input.status as PostStatus;
      if (input.skeletonClear) data.skeleton = null;
      else if (input.skeleton !== undefined) data.skeleton = toPrismaSkeleton(input.skeleton);
      if (input.publishedAt !== undefined) {
        data.publishedAt = input.publishedAt ? new Date(input.publishedAt) : null;
      }
      if (input.postNotes !== undefined) data.postNotes = input.postNotes;
      if (input.buildsOn !== undefined) data.buildsOn = input.buildsOn;
      if (input.aigcLabeled !== undefined) data.aigcLabeled = input.aigcLabeled;
      if (input.cards !== undefined) data.cards = input.cards as Prisma.InputJsonValue;
      if (input.brief !== undefined) data.brief = input.brief as Prisma.InputJsonValue;
      if (input.selfCheck !== undefined) data.selfCheck = input.selfCheck as Prisma.InputJsonValue;
      if (input.critic !== undefined) data.critic = input.critic as Prisma.InputJsonValue;

      // 标记为 published 时自动补 publishedAt
      if (input.status === 'published' && !existing.publishedAt && !input.publishedAt) {
        data.publishedAt = new Date();
      }

      return ctx.prisma.post.update({ where: { id: input.id }, data });
    }),

  /** 删除 post */
  delete: accountProcedure
    .input(postIdSchema)
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.prisma.post.findUnique({ where: { id: input.id } });
      if (!existing) throw new TRPCError({ code: 'NOT_FOUND', message: 'post 不存在' });
      if (existing.accountId !== ctx.accountId) {
        throw new TRPCError({ code: 'FORBIDDEN', message: '该 post 不属于当前账号' });
      }
      await ctx.prisma.post.delete({ where: { id: input.id } });
      return { ok: true as const, deletedId: input.id };
    }),

  /** Day 4: 应用一条 critic diff 建议（在 body / title / tag 上 replace-first） */
  applyDiff: accountProcedure
    .input(z.object({
      postId: z.string(),
      anchor: z.enum(['title', 'body']).default('body'),
      before: z.string().min(1),
      after: z.string(),
    }))
    .mutation(async ({ ctx, input }) => {
      const post = await ctx.prisma.post.findUnique({ where: { id: input.postId } });
      if (!post) throw new TRPCError({ code: 'NOT_FOUND', message: 'post 不存在' });
      if (post.accountId !== ctx.accountId) {
        throw new TRPCError({ code: 'FORBIDDEN', message: '该 post 不属于当前账号' });
      }
      const field = input.anchor;                    // 'title' | 'body'
      const current = post[field] as string;
      if (!current.includes(input.before)) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: `${field} 里找不到"${input.before.slice(0, 20)}…"，可能已被其他改动覆盖`,
        });
      }
      const next = current.replace(input.before, input.after);
      const updated = await ctx.prisma.post.update({
        where: { id: input.postId },
        data: {
          [field]: next,
          status: 'polishing' as const,
        },
      });
      return updated;
    }),

  /** Phase 2.5 · 从 Excel 解析后的 rows 批量导入：
   *  - 按 title 相似度自动匹配本账号下的 post
   *  - 未匹配的（当 autoCreateUnmatched=true 时）自动创建 status=published 的壳 post，写入 metrics
   *  - 已匹配的 upsert metrics
   *  返回 { matched, created, skipped, details }  */
  bulkImportMetrics: accountProcedure
    .input(z.object({
      rows: z.array(z.object({
        title: z.string().optional(),
        publishedAt: z.string().optional(),
        impressions: z.number().optional(),
        views: z.number().optional(),
        coverCtr: z.number().optional(),
        likes: z.number().optional(),
        comments: z.number().optional(),
        saves: z.number().optional(),
        follows: z.number().optional(),
        shares: z.number().optional(),
        avgWatchSeconds: z.number().optional(),
      })),
      autoCreateUnmatched: z.boolean().default(true),
      matchThreshold: z.number().min(0).max(1).default(0.5),
    }))
    .mutation(async ({ ctx, input }) => {
      const posts = await ctx.prisma.post.findMany({
        where: { accountId: ctx.accountId },
        select: { id: true, title: true },
      });

      // 2-gram 相似度
      const bigrams = (s: string) => {
        const out = new Set<string>();
        for (let i = 0; i < s.length - 1; i++) out.add(s.slice(i, i + 2));
        return out;
      };
      const sim = (a: string, b: string): number => {
        if (!a || !b) return 0;
        if (a === b) return 1;
        if (a.includes(b) || b.includes(a)) return 0.9;
        const A = bigrams(a), B = bigrams(b);
        if (A.size === 0 || B.size === 0) return 0;
        let hit = 0;
        for (const g of A) if (B.has(g)) hit++;
        return hit / Math.max(A.size, B.size);
      };

      const details: Array<{
        title?: string;
        action: 'matched' | 'created' | 'skipped';
        postId?: string;
        reason?: string;
      }> = [];
      const snapshotRows: Array<{
        postId: string;
        title: string;
        impressions?: number; views?: number; coverCtr?: number;
        likes?: number; comments?: number; saves?: number;
        follows?: number; shares?: number; avgWatchSeconds?: number;
        ces: number;
      }> = [];
      let matched = 0, created = 0, skipped = 0;

      for (const row of input.rows) {
        if (!row.title) {
          skipped++;
          details.push({ action: 'skipped', reason: 'no title' });
          continue;
        }
        // 找最佳匹配
        let best: { id: string; score: number } | null = null;
        for (const p of posts) {
          const s = sim(row.title, p.title);
          if (!best || s > best.score) best = { id: p.id, score: s };
        }

        let postId: string;
        if (best && best.score >= input.matchThreshold) {
          postId = best.id;
          // 关键修复：Excel 里有的笔记 = 小红书上确实已发布；
          // 若本地 post 还是 draft/polishing/ready，则升级为 published 并回填 publishedAt
          const existing = await ctx.prisma.post.findUnique({
            where: { id: postId },
            select: { status: true, publishedAt: true },
          });
          if (existing && existing.status !== 'published' && existing.status !== 'archived') {
            const pubDate = row.publishedAt ? new Date(row.publishedAt) : null;
            await ctx.prisma.post.update({
              where: { id: postId },
              data: {
                status: PostStatus.published,
                publishedAt: existing.publishedAt
                  ?? (pubDate && !Number.isNaN(pubDate.getTime()) ? pubDate : new Date()),
              },
            });
          } else if (existing && !existing.publishedAt && row.publishedAt) {
            // 已是 published 但没 publishedAt，补一下
            const pubDate = new Date(row.publishedAt);
            if (!Number.isNaN(pubDate.getTime())) {
              await ctx.prisma.post.update({
                where: { id: postId },
                data: { publishedAt: pubDate },
              });
            }
          }
          matched++;
          details.push({ title: row.title, action: 'matched', postId });
        } else if (input.autoCreateUnmatched) {
          // 创建 published 壳 post
          const id = await nextPostId();
          const publishedAt = row.publishedAt ? new Date(row.publishedAt) : new Date();
          const newPost = await ctx.prisma.post.create({
            data: {
              id,
              accountId: ctx.accountId,
              title: row.title,
              theme: 'warm-minimal',
              body: '',
              tags: [],
              cards: [],
              status: PostStatus.published,
              publishedAt: Number.isNaN(publishedAt.getTime()) ? new Date() : publishedAt,
              aigcLabeled: false,
            },
          });
          postId = newPost.id;
          posts.push({ id: newPost.id, title: newPost.title });   // 让后续行能匹配到
          created++;
          details.push({ title: row.title, action: 'created', postId });
        } else {
          skipped++;
          details.push({ title: row.title, action: 'skipped', reason: 'no match, autoCreate=false' });
          continue;
        }

        // 快照行（不论 matched/created 都记）
        snapshotRows.push({
          postId,
          title: row.title,
          impressions: row.impressions,
          views: row.views,
          coverCtr: row.coverCtr,
          likes: row.likes,
          comments: row.comments,
          saves: row.saves,
          follows: row.follows,
          shares: row.shares,
          avgWatchSeconds: row.avgWatchSeconds,
          ces: computeCES({
            impressions: row.impressions,
            views: row.views,
            coverCtr: row.coverCtr,
            likes: row.likes,
            comments: row.comments,
            saves: row.saves,
            follows: row.follows,
            shares: row.shares,
            avgWatchSeconds: row.avgWatchSeconds,
            recordedAt: new Date().toISOString(),
          }),
        });

        // 2026-05-20 v9 P1.7 · upsert metrics 时计算 cesScore
        const cesScore = computeCESFromRaw({
          likes: row.likes,
          saves: row.saves,
          comments: row.comments,
          shares: row.shares,
          follows: row.follows,
        });
        await ctx.prisma.postMetrics.upsert({
          where: { postId },
          create: {
            postId,
            impressions: row.impressions ?? null,
            views: row.views ?? null,
            coverCtr: row.coverCtr ?? null,
            likes: row.likes ?? null,
            comments: row.comments ?? null,
            saves: row.saves ?? null,
            follows: row.follows ?? null,
            shares: row.shares ?? null,
            avgWatchSeconds: row.avgWatchSeconds ?? null,
            cesScore,
            source: 'excel',
          },
          update: {
            impressions: row.impressions ?? undefined,
            views: row.views ?? undefined,
            coverCtr: row.coverCtr ?? undefined,
            likes: row.likes ?? undefined,
            comments: row.comments ?? undefined,
            saves: row.saves ?? undefined,
            follows: row.follows ?? undefined,
            shares: row.shares ?? undefined,
            avgWatchSeconds: row.avgWatchSeconds ?? undefined,
            cesScore,
            source: 'excel',
            recordedAt: new Date(),
          },
        });
      }

      // Phase B · 保存今日快照（按本地日期 YYYY-MM-DD）
      const today = new Date();
      const dateKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
      let snapshotSaved = false;
      // 容错：若 dev server 还没重启，metricsSnapshot 可能尚未存在于 prisma client；不能让这影响主流程
      const snapshotClient = (ctx.prisma as unknown as {
        metricsSnapshot?: {
          upsert: (args: unknown) => Promise<unknown>;
        };
      }).metricsSnapshot;
      if (snapshotClient) {
        try {
          await snapshotClient.upsert({
            where: { accountId_date: { accountId: ctx.accountId, date: dateKey } },
            create: {
              accountId: ctx.accountId,
              date: dateKey,
              rows: snapshotRows as unknown as Prisma.InputJsonValue,
            },
            update: {
              rows: snapshotRows as unknown as Prisma.InputJsonValue,
            },
          });
          snapshotSaved = true;
        } catch (e) {
          console.warn('[bulkImportMetrics] snapshot write failed (non-fatal):', e);
        }
      } else {
        console.warn('[bulkImportMetrics] prisma.metricsSnapshot is undefined — 需要重启 dev server 让新 migration 生效');
      }

      return {
        matched, created, skipped,
        total: input.rows.length,
        details,
        snapshotDate: dateKey,
        snapshotSaved,
      };
    }),

  /** Phase 2 · 账号均值统计（用于复盘页对比） */
  accountStats: accountProcedure
    .input(z.object({ excludePostId: z.string().optional() }).default({}))
    .query(async ({ ctx, input }) => {
      const posts = await ctx.prisma.post.findMany({
        where: {
          accountId: ctx.accountId,
          status: 'published',
          ...(input.excludePostId ? { id: { not: input.excludePostId } } : {}),
        },
        include: { metrics: true },
        orderBy: { publishedAt: 'desc' },
        take: 20,
      });
      const withMetrics = posts.filter(p => p.metrics);
      const n = withMetrics.length;
      if (n === 0) {
        return {
          count: 0,
          avgCES: 0, avgLikes: 0, avgSaves: 0, avgComments: 0,
          avgShares: 0, avgFollows: 0, avgImpressions: 0, avgViews: 0,
        };
      }
      const sum = (k: 'likes' | 'saves' | 'comments' | 'shares' | 'follows' | 'impressions' | 'views') =>
        withMetrics.reduce((s, p) => s + (p.metrics?.[k] ?? 0), 0);
      const ces = withMetrics.reduce((s, p) => {
        const m = p.metrics!;
        return s + (m.likes ?? 0) + (m.saves ?? 0)
          + (m.comments ?? 0) * 4 + (m.shares ?? 0) * 4
          + (m.follows ?? 0) * 8;
      }, 0);
      return {
        count: n,
        avgCES: Math.round(ces / n),
        avgLikes: Math.round(sum('likes') / n),
        avgSaves: Math.round(sum('saves') / n),
        avgComments: Math.round(sum('comments') / n),
        avgShares: Math.round(sum('shares') / n),
        avgFollows: Math.round(sum('follows') / n),
        avgImpressions: Math.round(sum('impressions') / n),
        avgViews: Math.round(sum('views') / n),
      };
    }),

  /** Phase 1.5 · OCR 批量识别一张数据截图，返回 rows（不落库，让用户先映射 post） */
  recognizeMetrics: accountProcedure
    .input(z.object({ imageBase64: z.string().min(1) }))
    .mutation(async ({ input }) => {
      // imageBase64 期望形如 "data:image/png;base64,xxxx" 或纯 base64
      const dataUrl = input.imageBase64.startsWith('data:')
        ? input.imageBase64
        : `data:image/png;base64,${input.imageBase64}`;
      const rows = await recognizeMetricsFromImage(dataUrl);
      return { rows };
    }),

  /** upsert metrics（OCR / 手动都走这里） */
  upsertMetrics: accountProcedure
    .input(metricsUpsertInputSchema)
    .mutation(async ({ ctx, input }) => {
      const post = await ctx.prisma.post.findUnique({ where: { id: input.postId } });
      if (!post) throw new TRPCError({ code: 'NOT_FOUND', message: 'post 不存在' });
      if (post.accountId !== ctx.accountId) {
        throw new TRPCError({ code: 'FORBIDDEN', message: '该 post 不属于当前账号' });
      }

      const { postId, source, ...numericFields } = input;

      // 2026-05-20 v9 P1.7 · 计算 cesScore
      const cesScore = computeCESFromRaw({
        likes: numericFields.likes ?? undefined,
        saves: numericFields.saves ?? undefined,
        comments: numericFields.comments ?? undefined,
        shares: numericFields.shares ?? undefined,
        follows: numericFields.follows ?? undefined,
      });

      return ctx.prisma.postMetrics.upsert({
        where: { postId },
        create: {
          postId,
          ...numericFields,
          cesScore,
          source: source ?? 'manual',
        },
        update: {
          ...numericFields,
          cesScore,
          source: source ?? undefined,
          recordedAt: new Date(),
        },
      });
    }),
});

void z;   // 避免未使用警告
