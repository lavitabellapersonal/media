// node-cron 任务集合 · dev/prod server 启动时注册（instrumentation.ts 里调 register）
//
// 已注册任务:
//   1. registerDailyReminder · 每日 9:00 提醒发布(发 OS 通知)
//   2. registerXhsTrendRefresh · 2026-05-17 v3 选题升级 · 每 2 天 9:00 自动刷新所有账号小红书热点
import cron from 'node-cron';
import { prisma } from '../db';
import { osNotify } from '@/lib/notify';

let registered = false;
let trendRegistered = false;

function startOfYesterday(): Date {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  d.setHours(0, 0, 0, 0);
  return d;
}

function startOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

async function dailyReminderTask() {
  const yesterday = startOfYesterday();
  const today = startOfToday();

  try {
    // 查"昨天发布了至少 1 篇的账号"
    const posts = await prisma.post.findMany({
      where: {
        status: 'published',
        publishedAt: { gte: yesterday, lt: today },
      },
      include: { account: true },
    });

    if (posts.length === 0) {
      // eslint-disable-next-line no-console
      console.log('[cron] 9am 检查：昨天未发布笔记，跳过通知');
      return;
    }

    const byAccount = new Map<string, { name: string; count: number }>();
    for (const p of posts) {
      const cur = byAccount.get(p.accountId) ?? { name: p.account.name, count: 0 };
      cur.count += 1;
      byAccount.set(p.accountId, cur);
    }

    for (const [, info] of byAccount) {
      // 2026-05-25 hotfix H1 · 通知标题动态用账号名,不再硬编码「奇哥讲AI」
      osNotify(
        `🔔 ${info.name} · 该上传昨日数据了`,
        `${info.name}：昨天发了 ${info.count} 篇笔记，记得到 /next 上传小红书后台截图`,
        '点击切到浏览器',
      );
    }

    // eslint-disable-next-line no-console
    console.log(`[cron] 9am 通知已发送，涉及 ${byAccount.size} 个账号 · ${posts.length} 篇笔记`);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[cron] 9am 任务失败：', err);
  }
}

export function registerDailyReminder() {
  if (registered) return;
  if (process.env.DAILY_REMINDER_ENABLED === 'false') {
    // eslint-disable-next-line no-console
    console.log('[cron] DAILY_REMINDER_ENABLED=false，跳过注册');
    return;
  }

  const expr = process.env.DAILY_REMINDER_CRON || '0 9 * * *';
  cron.schedule(expr, () => {
    void dailyReminderTask();
  });

  registered = true;
  // eslint-disable-next-line no-console
  console.log(`[cron] 每日提醒已注册（${expr}）· 平台：${process.platform}`);
}

/** 手动触发任务（调试用） */
export async function runReminderNow() {
  await dailyReminderTask();
}

// ============================================================================
// 2026-05-17 v3 选题升级 · 后台自动刷新小红书热点
// ============================================================================
//
// 目的:解决用户痛点
//   1. agent searchExternalHotTopics 慢(5 分钟)→ 走缓存秒返
//   2. 「📌 小红书热点」面板数据陈旧 → 每日自动刷新
//   3. 选题套路化 → 全平台热门 Top 20 给所有账号共享 · 不只贴自己 niche
//
// 行为(2026-05-24 v11 重写 · 从 per-account 改成 global):
//   - 默认每天 9:00 跑(XHS_TREND_REFRESH_CRON 可改)
//   - **全局 1 次** · 不再 per-account 跑(SaaS 多账号场景下省 LLM/Tavily 调用)
//   - 4 个通用 query · Tavily 并发拿 · 合并去重 · 按 score 取 Top 20
//   - 写一条 XhsTrendSnapshot(accountId=null · source='daily_global')
//   - 所有账号 agent 调 listXhsTrendSnapshots 时优先读这条全局快照
//
async function xhsTrendRefreshTask() {
  // 动态 import 避免启动期循环依赖
  const { refreshGlobalDailyXhsTrends } = await import(
    '@/lib/external-search/xhs-trends-refresh'
  );

  const t0 = Date.now();
  // eslint-disable-next-line no-console
  console.log('[cron] xhs-trend daily global 开始 · 抓 Top 20 热点');

  try {
    const r = await refreshGlobalDailyXhsTrends(prisma, { topN: 20 });
    if (r.ok) {
      // eslint-disable-next-line no-console
      console.log(
        `[cron] xhs-trend daily ✅ ${r.titleCount} titles · 耗时 ${Math.round((Date.now() - t0) / 1000)}s`,
      );
      // eslint-disable-next-line no-console
      console.log(`[cron] xhs-trend daily · Top 5:`);
      for (const [i, t] of r.topTitles.slice(0, 5).entries()) {
        // eslint-disable-next-line no-console
        console.log(`  ${i + 1}. ${t}`);
      }
    } else {
      // eslint-disable-next-line no-console
      console.error(`[cron] xhs-trend daily ⚠️ ${r.message}`);
    }
  } catch (e) {
    // eslint-disable-next-line no-console
    console.error('[cron] xhs-trend daily 异常:', e);
  }
}

export function registerXhsTrendRefresh() {
  if (trendRegistered) return;
  if (process.env.XHS_TREND_REFRESH_ENABLED === 'false') {
    // eslint-disable-next-line no-console
    console.log('[cron] XHS_TREND_REFRESH_ENABLED=false,跳过注册');
    return;
  }

  // 2026-05-24 v11 · 默认改成每天 9:00 跑(从 '0 9 */2 * *' 改成 '0 9 * * *')
  const expr = process.env.XHS_TREND_REFRESH_CRON || '0 9 * * *';
  if (!cron.validate(expr)) {
    // eslint-disable-next-line no-console
    console.error(`[cron] XHS_TREND_REFRESH_CRON='${expr}' 不合法,跳过注册`);
    return;
  }
  cron.schedule(expr, () => {
    void xhsTrendRefreshTask();
  });

  trendRegistered = true;
  // eslint-disable-next-line no-console
  console.log(`[cron] 热点刷新已注册(${expr}) · 全局每日 Top 20`);
}

/** 手动触发任务(调试用 / 验证脚本) */
export async function runXhsTrendRefreshNow() {
  await xhsTrendRefreshTask();
}
