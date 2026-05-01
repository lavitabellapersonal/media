// ai router：聊天 + critic 互动诊断
import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import { createTRPCRouter, accountProcedure, publicProcedure } from '../trpc';
import { callChatAPI, planNextEpisode } from '@/lib/ai';
import { criticDiagnose } from '../../lib/critic-diagnose';
import type { AccountProfile, CardData, PostData, PostMetrics as TPostMetrics, Skeleton, ThemeId } from '@/lib/types';
import { toV01Skeleton } from '../../lib/skeleton-map';

const TOPIC_STRATEGIST_PROMPT = `你是「奇哥讲AI」的小红书内容策划师，专门帮助账号找到高潜选题。

## 账号定位（选题必须贴合）
- 定位：**教普通职场人用 AI 提升个人效率，应对 AI 大潮**
- 受众：25-40 岁普通职场人（非技术岗为主）：市场 / 运营 / 产品 / HR / 行政 / 财务 / 销售
- 调性：同事感 + 口语化 + 重实操；每篇必含具体数字和翻车细节；「我替你踩过坑了」
- 主打方向：AI 提效模板（邮件/周报/PPT/开会纪要）/ Excel + AI 偷懒法 / 日常文书 / 信息整理 / 职场人 AI 必修技 / AI 替代风险
- 绝不碰：技术深挖 / 冷启动自媒体 / 玄学鸡汤 / AI 娱乐 / 不给模板的大道理

你的工作流程：
1. 用户给出关键词或兴趣方向
2. 你搜索分析当前职场 AI 话题趋势
3. 提出 3-5 个具体选题，每个含：
   - 标题方向（9-15 字，含数字 / 反常识 / 对比）
   - 核心卖点（哪个具体痛点被解决）
   - 目标受众（哪类职场人）
   - 建议骨架（HPSS-I 教程 / List 清单 / Anti-Tutorial 避坑 / Case-Study 复盘）
4. 根据反馈细化
5. 用户确认后，输出结构化内容大纲

回复风格：
- 像同事聊天，不是顾问讲课
- 每个选题用 emoji + 编号
- 避开极限词、自媒体术语、AI 八股黑话

当用户确认选题后，**必须**输出以下格式（便于系统自动解析为 Brief）：

📋 内容大纲
---
选题：[最终选题标题]
角度：[切入角度和内容方向]
要点：
- [核心要点1]
- [核心要点2]
- [核心要点3]
受众：[目标读者画像]
风格：[语调/骨架建议]
---
`;

const chatMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string(),
});

export const aiRouter = createTRPCRouter({
  /** 选题对话（支持 web_search 搜索，自动注入最新 insight 到 system prompt）*/
  chat: accountProcedure
    .input(z.object({
      messages: z.array(chatMessageSchema).min(1),
      useSearch: z.boolean().default(false),
    }))
    .mutation(async ({ ctx, input }) => {
      // 注入最近 1 条 insight（Day 3 闭环核心）
      const latestInsight = await ctx.prisma.dailyInsight.findFirst({
        where: { accountId: ctx.accountId },
        orderBy: { createdAt: 'desc' },
      });

      let prompt = TOPIC_STRATEGIST_PROMPT;
      if (latestInsight) {
        const sug = latestInsight.suggestions as {
          do?: string[]; avoid?: string[]; tryNew?: string[];
        } | null;
        prompt += `\n\n## 最近账号表现 · AI 观察（${latestInsight.date}）\n${latestInsight.summary}\n`;
        if (sug?.do?.length) prompt += `\n**本期继续做**：${sug.do.join(' | ')}`;
        if (sug?.avoid?.length) prompt += `\n**本期避免**：${sug.avoid.join(' | ')}`;
        if (sug?.tryNew?.length) prompt += `\n**本期可尝试**：${sug.tryNew.join(' | ')}`;
        prompt += `\n\n请在给选题建议时明确呼应以上观察（如"延续上期 case-study 骨架"）。`;
      }

      const tools = input.useSearch ? [{ type: 'web_search_preview' }] : undefined;
      try {
        const result = await callChatAPI(prompt, input.messages, tools);
        return result;
      } catch (err) {
        // 搜索失败降级
        if (input.useSearch) {
          const result = await callChatAPI(prompt, input.messages);
          return { ...result, searchUsed: false };
        }
        throw err;
      }
    }),

  /** Day 4: critic 互动诊断 —— 返回可逐条 accept/dismiss 的 diff 建议 */
  diagnose: accountProcedure
    .input(z.object({ postId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const post = await ctx.prisma.post.findUnique({ where: { id: input.postId } });
      if (!post) throw new TRPCError({ code: 'NOT_FOUND', message: 'post 不存在' });
      if (post.accountId !== ctx.accountId) {
        throw new TRPCError({ code: 'FORBIDDEN', message: '该 post 不属于当前账号' });
      }
      return criticDiagnose({
        title: post.title,
        body: post.body,
        tags: post.tags,
      });
    }),

  /** Phase 2 · 基于某篇笔记（含表现数据）+ 本账号历史 TOP/LOW，建议下一期选题 */
  suggestNextEpisodeFromPost: accountProcedure
    .input(z.object({ postId: z.string(), useSearch: z.boolean().default(false) }))
    .mutation(async ({ ctx, input }) => {
      const post = await ctx.prisma.post.findUnique({
        where: { id: input.postId },
        include: { metrics: true },
      });
      if (!post) throw new TRPCError({ code: 'NOT_FOUND', message: 'post 不存在' });
      if (post.accountId !== ctx.accountId) {
        throw new TRPCError({ code: 'FORBIDDEN', message: '该 post 不属于当前账号' });
      }

      const account = await ctx.prisma.account.findUnique({ where: { id: ctx.accountId } });
      if (!account) throw new TRPCError({ code: 'NOT_FOUND', message: '账号不存在' });

      const recent = await ctx.prisma.post.findMany({
        where: { accountId: ctx.accountId, status: 'published' },
        include: { metrics: true },
        orderBy: { publishedAt: 'desc' },
        take: 20,
      });
      // 确保本篇在里面（即使不是 published）
      if (!recent.find(p => p.id === post.id)) {
        recent.unshift(post);
      }

      const toPostData = (p: typeof recent[number]): PostData => ({
        id: p.id,
        title: p.title,
        theme: p.theme as ThemeId,
        cards: (Array.isArray(p.cards) ? p.cards : []) as unknown as CardData[],
        body: p.body,
        tags: p.tags,
        info: p.info ?? '',
        createdAt: p.createdAt.toISOString(),
        updatedAt: p.updatedAt.toISOString(),
        status: p.status === 'published' ? 'published' : 'draft',
        publishedAt: p.publishedAt?.toISOString(),
        skeleton: toV01Skeleton(p.skeleton) as Skeleton | undefined,
        metrics: p.metrics
          ? ({
              impressions: p.metrics.impressions ?? undefined,
              views: p.metrics.views ?? undefined,
              coverCtr: p.metrics.coverCtr ?? undefined,
              likes: p.metrics.likes ?? undefined,
              comments: p.metrics.comments ?? undefined,
              saves: p.metrics.saves ?? undefined,
              follows: p.metrics.follows ?? undefined,
              shares: p.metrics.shares ?? undefined,
              avgWatchSeconds: p.metrics.avgWatchSeconds ?? undefined,
              recordedAt: p.metrics.recordedAt.toISOString(),
            } as TPostMetrics)
          : undefined,
      });

      const profile: AccountProfile = {
        name: account.name,
        slogan: account.slogan,
        positioning: account.positioning,
        audience: account.audience,
        voice: account.voice,
        niches: account.niches,
        avoidList: account.avoidList,
        goals: account.goals,
        updatedAt: account.updatedAt.toISOString(),
      };

      const userInput = `请重点基于 post ${post.id} 《${post.title}》的表现，对比本账号 TOP 笔记，建议 3 个值得做的下一期选题。`;

      return planNextEpisode({
        account: profile,
        recentPosts: recent.map(toPostData),
        userInput,
        useSearch: input.useSearch,
      });
    }),
});

void publicProcedure; // 留一个引用避免未来 tree-shake 警告
