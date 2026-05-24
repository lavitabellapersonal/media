// Next.js instrumentation hook：app boot 时运行一次
// 用来注册 cron 任务
// https://nextjs.org/docs/app/building-your-application/optimizing/instrumentation
//
// 2026-05-24 v13 P0.3 · 多实例部署 cron 单实例守卫
//   - 本地 dev 默认跑(NODE_ENV != production)
//   - 生产环境只有 ROLE=worker 的 container 跑
//   - 生产环境 web container 默认 ROLE=web · 跳过 cron
//   - docker-compose 配:web 服务 N 副本 · worker 服务 1 副本(ROLE=worker)

export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;

  // v13 · 多实例部署守卫
  const isProd = process.env.NODE_ENV === 'production';
  const role = process.env.ROLE ?? 'web';
  if (isProd && role !== 'worker') {
    // eslint-disable-next-line no-console
    console.log(
      `[instrumentation] ROLE=${role} · 非 worker 实例 · 跳过 cron 注册(防止多实例重复跑)`,
    );
    return;
  }

  const { registerDailyReminder, registerXhsTrendRefresh } = await import(
    './src/server/lib/cron'
  );
  // eslint-disable-next-line no-console
  console.log(`[instrumentation] cron 注册中(ROLE=${role}, prod=${isProd})...`);
  registerDailyReminder();
  registerXhsTrendRefresh();
}
