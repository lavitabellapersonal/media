// 2026-05-29 hotfix X · ops 应急改密(给忘密码 / 被锁的用户重置成临时密码)
//
// 用法:
//   npx tsx -r dotenv/config scripts/admin-reset-password.ts <username> [tempPassword]
//   - 不给 tempPassword 则随机生成 12 位
//
// 说明:
//   - 仅 ops 应急用(功能上线前解锁卡住的用户 / 长期兜底)
//   - 临时密码经微信/电话发给用户 → 提示 ta 登录后到「🔒 修改密码」立即改掉
//   - bcrypt 10 轮 · 与 src/server/lib/auth.ts hashPassword 一致
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

function randomTempPassword(len = 12): string {
  const alphabet = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789'; // 去易混淆
  const bytes = crypto.randomBytes(len);
  let out = '';
  for (let i = 0; i < len; i++) out += alphabet[bytes[i] % alphabet.length];
  return out;
}

async function main() {
  const username = process.argv[2];
  const tempPassword = process.argv[3] || randomTempPassword();
  if (!username) {
    console.error('用法: npx tsx -r dotenv/config scripts/admin-reset-password.ts <username> [tempPassword]');
    process.exit(1);
  }

  const prisma = new PrismaClient();
  try {
    const user = await prisma.user.findUnique({
      where: { username },
      select: { id: true, username: true, displayName: true },
    });
    if (!user) {
      console.error(`❌ 用户不存在: ${username}`);
      process.exit(1);
    }
    const passwordHash = await bcrypt.hash(tempPassword, 10);
    await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });

    console.log('✅ 已重置密码');
    console.log(`   用户: @${user.username}${user.displayName ? ` (${user.displayName})` : ''} · ${user.id}`);
    console.log(`   临时密码: ${tempPassword}`);
    console.log('   ⚠️ 通过微信/电话发给用户 · 提示 ta 登录后到「🔒 修改密码」立即改掉');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error('❌ reset 失败:', e);
  process.exit(1);
});
