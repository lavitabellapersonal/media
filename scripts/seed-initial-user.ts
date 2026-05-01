// Phase 3 · 初始化 user weiqi 并把现有无主 Account 归到这个用户
// 幂等：重复跑不会报错
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const DEFAULT_USERNAME = 'weiqi';
const DEFAULT_PASSWORD = '123456';
const DEFAULT_DISPLAY_NAME = '魏奇';

async function main() {
  const prisma = new PrismaClient();
  try {
    let user = await prisma.user.findUnique({ where: { username: DEFAULT_USERNAME } });
    if (!user) {
      const passwordHash = await bcrypt.hash(DEFAULT_PASSWORD, 10);
      user = await prisma.user.create({
        data: {
          username: DEFAULT_USERNAME,
          passwordHash,
          displayName: DEFAULT_DISPLAY_NAME,
        },
      });
      console.log(`✅ 创建 user: ${user.username} (${user.id})`);
    } else {
      console.log(`ℹ️  user 已存在: ${user.username} (${user.id})`);
    }

    // 把所有 userId=null 的 Account 归到 weiqi 名下
    // 注意：tighten_account_userid migration 之后 userId 是 NOT NULL，这里用 $executeRaw 规避 Prisma 类型
    // migration 前第一次跑时这行有效；之后跑只会匹配 0 行
    const updated = await prisma.$executeRaw`
      UPDATE "Account" SET "userId" = ${user.id} WHERE "userId" IS NULL
    `;
    if (updated > 0) {
      console.log(`✅ 回填 ${updated} 个 Account 到 user ${user.username}`);
    } else {
      console.log('ℹ️  没有 userId=null 的 Account，跳过回填');
    }

    // 验证
    const accounts = await prisma.account.findMany({
      where: { userId: user.id },
      select: { id: true, name: true, isDefault: true },
    });
    console.log(`\n当前 ${user.username} 名下 ${accounts.length} 个 Account:`);
    for (const a of accounts) {
      console.log(`  - ${a.id} | ${a.name}${a.isDefault ? ' (default)' : ''}`);
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch(e => {
  console.error('❌ seed 失败:', e);
  process.exit(1);
});
