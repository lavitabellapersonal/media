// Prisma Client 单例 —— dev 模式下 Next.js 热重载会反复创建连接导致"Too many clients"
import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

// 2026-05-30 · 显式 connection_limit:本机 host postgres 跟 dify/deerflow/livekit 等共住,
//   Prisma 默认池是 cpu*2+1(多核可能 17+),会跟邻居抢连接。显式限到 10(可用 PRISMA_CONNECTION_LIMIT 调)。
//   已在 DATABASE_URL 里写了 connection_limit 的话就不覆盖。
function buildDatasourceUrl(): string | undefined {
  const base = process.env.DATABASE_URL;
  if (!base) return undefined;
  if (/[?&]connection_limit=/.test(base)) return base;
  const limit = process.env.PRISMA_CONNECTION_LIMIT || '10';
  const sep = base.includes('?') ? '&' : '?';
  return `${base}${sep}connection_limit=${limit}`;
}

const _datasourceUrl = buildDatasourceUrl();

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(_datasourceUrl ? { datasourceUrl: _datasourceUrl } : {}),
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
