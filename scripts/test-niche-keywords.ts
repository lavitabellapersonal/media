// 验证 niche-keywords lib · 一次性 LLM 算宽泛词集
// 用法:npx tsx scripts/test-niche-keywords.ts <accountId?>
import { PrismaClient } from '@prisma/client';
import {
  getOrComputeNicheKeywords,
  recomputeNicheKeywords,
} from '../lib/account/niche-keywords';

async function main() {
  const prisma = new PrismaClient();
  const accountIdArg = process.argv[2];

  const account = accountIdArg
    ? await prisma.account.findUnique({ where: { id: accountIdArg } })
    : await prisma.account.findFirst({
        where: { niches: { isEmpty: false } },
        orderBy: { createdAt: 'desc' },
      });

  if (!account) {
    console.error('找不到账号');
    process.exit(1);
  }
  console.log(`账号:${account.name} (${account.id})`);
  console.log(`niches:${JSON.stringify(account.niches)}`);

  console.log('\n--- 强制重算 ---');
  const fresh = await recomputeNicheKeywords(prisma, account.id);
  console.log('source:', fresh.source);
  for (const [niche, kws] of Object.entries(fresh.keywords)) {
    console.log(`  ${niche} (${kws.length}): ${kws.slice(0, 12).join(', ')}${kws.length > 12 ? ' ...' : ''}`);
  }

  console.log('\n--- 第二次拉(应该 cache hit) ---');
  const cached = await getOrComputeNicheKeywords(prisma, account.id);
  console.log('source:', cached.source, '· ageMs:', cached.ageMs);

  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
