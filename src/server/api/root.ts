// 根 router：聚合所有子 router
// Day 1-7 会陆续挂 accounts / posts / ai / bannedWords / metrics / insights / publish
// v3 智能创作主入口走 agentChat(对应 v2 的 chat router,但跑 Vercel AI SDK)
import { createTRPCRouter } from './trpc';
import { systemRouter } from './routers/system';
import { accountsRouter } from './routers/accounts';
import { postsRouter } from './routers/posts';
import { aiRouter } from './routers/ai';
import { insightsRouter } from './routers/insights';
import { publishRouter } from './routers/publish';
import { bannedWordsRouter } from './routers/bannedWords';
import { authRouter } from './routers/auth';
import { agentChatRouter } from './routers/agentChat';
import { metricsRouter } from './routers/metrics';

export const appRouter = createTRPCRouter({
  auth: authRouter,
  system: systemRouter,
  accounts: accountsRouter,
  posts: postsRouter,
  ai: aiRouter,
  insights: insightsRouter,
  publish: publishRouter,
  bannedWords: bannedWordsRouter,
  agentChat: agentChatRouter,
  // 2026-05-22 v11 P1.D · 笔记数据回流(插件抓 + 7 死法 + 反哺 HumanSample)
  metrics: metricsRouter,
});

export type AppRouter = typeof appRouter;
