// 每日 9:00 提醒任务（node-cron）
// dev server 启动时注册一次（instrumentation.ts 里调 register）
import cron from 'node-cron';
import { prisma } from '../db';
import { osNotify } from '@/lib/notify';

let registered = false;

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
      osNotify(
        '🔔 奇哥讲AI · 该上传昨日数据了',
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
