// 手动触发 xhs-trend cron 任务(开发/调试用)
// 用法:npx tsx scripts/trigger-xhs-trend-now.ts
import { runXhsTrendRefreshNow } from '../src/server/lib/cron';

async function main() {
  console.log('[dev-trigger] 开始跑 xhs-trend 刷新任务…');
  const t0 = Date.now();
  await runXhsTrendRefreshNow();
  console.log(`[dev-trigger] 完成 · 耗时 ${Math.round((Date.now() - t0) / 1000)}s`);
  process.exit(0);
}

main().catch((e) => {
  console.error('[dev-trigger] 失败:', e);
  process.exit(1);
});
