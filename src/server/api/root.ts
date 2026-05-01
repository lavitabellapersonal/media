// 根 router：聚合所有子 router
// Day 1-7 会陆续挂 accounts / posts / ai / bannedWords / metrics / insights / publish
import { createTRPCRouter } from './trpc';
import { systemRouter } from './routers/system';
import { accountsRouter } from './routers/accounts';
import { postsRouter } from './routers/posts';
import { aiRouter } from './routers/ai';
import { insightsRouter } from './routers/insights';
import { publishRouter } from './routers/publish';
import { bannedWordsRouter } from './routers/bannedWords';
import { authRouter } from './routers/auth';

export const appRouter = createTRPCRouter({
  auth: authRouter,
  system: systemRouter,
  accounts: accountsRouter,
  posts: postsRouter,
  ai: aiRouter,
  insights: insightsRouter,
  publish: publishRouter,
  bannedWords: bannedWordsRouter,
});

export type AppRouter = typeof appRouter;
