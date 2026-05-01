// Next.js instrumentation hook：app boot 时运行一次
// 用来注册 cron 任务（dev + prod 都跑）
// https://nextjs.org/docs/app/building-your-application/optimizing/instrumentation

export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { registerDailyReminder } = await import('./src/server/lib/cron');
    registerDailyReminder();
  }
}
