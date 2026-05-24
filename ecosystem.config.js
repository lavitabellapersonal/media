// 2026-05-24 路线 A · PM2 进程定义
//
// 用法（服务器侧）:
//   cd /data/xiaohongshu/app-v3
//   pm2 start ecosystem.config.js
//   pm2 logs xhs-v3
//
// 注意:
// - 单进程 fork 模式（1-5 用户够用，多副本时另设 web/worker 分工）
// - ROLE=worker 让 cron 在本进程跑（dailyReminder + xhsTrendRefresh）
// - .env 走软链 /data/xiaohongshu/shared/.env，PM2 不读 env_file（fork 模式下 process.env 自动继承 shell）
//   shell 启动时应已 source 或 pm2 start 前 export，最简便是用 dotenv 或在 .env 改完后 pm2 restart
// - 真正 atomic 替换 .env 后：pm2 restart xhs-v3 --update-env 把新 env 注入进程
module.exports = {
  apps: [
    {
      name: 'xhs-v3',
      cwd: '/data/xiaohongshu/app-v3',
      script: 'node_modules/.bin/next',
      args: 'start -p 3344',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
        ROLE: 'worker',
        PORT: '3344',
      },
      out_file: '/data/xiaohongshu/shared/logs/xhs-v3-out.log',
      error_file: '/data/xiaohongshu/shared/logs/xhs-v3-error.log',
      merge_logs: true,
      max_memory_restart: '1500M',
      kill_timeout: 10000,
      // .env 通过 dotenv 在 next.config.ts / Next.js 自动加载（项目根目录的 .env / .env.production）
      // 我们部署时把 .env -> 软链 /data/xiaohongshu/shared/.env，Next.js 启动自动读
    },
  ],
};
