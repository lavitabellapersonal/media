// 2026-05-24 v13 P0.2 · CLI 创建邀请码(bootstrap)
//
// 用途:
//   - 部署后第一次 · 没 admin 也能生成邀请码(不依赖 admin UI)
//   - 也可用作 docker exec ... 后的运维操作
//
// 跑法:
//   cd /Users/weiqi/xiaohongshu/system-v3
//   npx tsx scripts/admin-create-invite.ts --note "张三 · 13800138000" --days 7
//   npx tsx scripts/admin-create-invite.ts                   # 默认 7 天 · 无 note

import { PrismaClient } from '@prisma/client';

const args = process.argv.slice(2);
let note: string | undefined;
let days = 7;

for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--note' && args[i + 1]) {
    note = args[++i];
  } else if (a === '--days' && args[i + 1]) {
    days = parseInt(args[++i], 10);
    if (isNaN(days) || days < 1) {
      console.error('❌ --days 必须 ≥ 1');
      process.exit(1);
    }
  } else if (a === '--help' || a === '-h') {
    console.log('用法:');
    console.log('  npx tsx scripts/admin-create-invite.ts [--note "<备注>"] [--days N]');
    console.log('默认:days=7 · 无 note');
    process.exit(0);
  }
}

const prisma = new PrismaClient();

(async () => {
  // 取第一个 user 作为 createdBy(bootstrap 场景没 admin · 兜底用首个用户)
  const firstUser = await prisma.user.findFirst({
    orderBy: { createdAt: 'asc' },
    select: { id: true, username: true },
  });
  if (!firstUser) {
    console.error('❌ 数据库里没用户 · 先跑 scripts/seed-initial-user.ts');
    process.exit(1);
  }

  // 生成 code(同 trpc 逻辑)
  const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // 去 0/O/1/l/I
  const randPart = (n: number) =>
    Array.from({ length: n }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('');
  let code = '';
  for (let attempt = 0; attempt < 5; attempt++) {
    code = `XHS-${randPart(4)}-${randPart(4)}`;
    const dup = await prisma.inviteCode.findUnique({ where: { code } });
    if (!dup) break;
    code = '';
  }
  if (!code) {
    console.error('❌ 生成邀请码碰撞 5 次 · 请重试');
    process.exit(1);
  }

  const expiresAt = new Date(Date.now() + days * 24 * 3600_000);
  const created = await prisma.inviteCode.create({
    data: {
      code,
      createdByUserId: firstUser.id,
      expiresAt,
      note: note ?? null,
    },
  });

  console.log('');
  console.log('═══════════════════════════════════════');
  console.log('  ✅ 邀请码已生成');
  console.log('═══════════════════════════════════════');
  console.log('');
  console.log(`  邀请码:  ${created.code}`);
  console.log(`  过期时间:${created.expiresAt.toISOString()} (${days} 天后)`);
  console.log(`  备注:    ${created.note ?? '(无)'}`);
  console.log(`  创建者:  @${firstUser.username}`);
  console.log('');
  console.log('  把上面的邀请码发给团队成员 · 注册时填入');
  console.log('  注册地址:http://your-domain/login (点「注册」tab)');
  console.log('');

  await prisma.$disconnect();
})();
