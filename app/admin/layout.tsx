// 2026-05-25 v3 Phase B 件套 ② · admin 路由 server-side gate
// 双保险: layout 这层挡非 admin redirect, isAdminProcedure 在 tRPC 层再校验一次
//
// 注意:
// - middleware 已经挡未登录 redirect /login,这里 session 一定存在
// - 但 middleware 是 edge runtime 不能查 DB,所以 admin 判断只能在 server component 这里做

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { readSessionCookie, verifySession, SESSION_COOKIE_NAME } from '@/src/server/lib/auth';
import { prisma } from '@/src/server/db';

export const dynamic = 'force-dynamic';

const ADMIN_USERNAMES = (process.env.ADMIN_USERNAMES ?? '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

async function requireAdmin(): Promise<void> {
  const c = await cookies();
  const sessToken = readSessionCookie(c.get(SESSION_COOKIE_NAME)?.value ?? null);
  const session = verifySession(sessToken);
  if (!session) {
    // 没登录 (middleware 应该挡了,这里兜底)
    redirect('/login?from=/admin');
  }
  if (ADMIN_USERNAMES.length === 0) {
    // env 没配,谁都不是 admin
    redirect('/');
  }
  const user = await prisma.user.findUnique({
    where: { id: session.uid },
    select: { username: true },
  });
  if (!user || !ADMIN_USERNAMES.includes(user.username)) {
    redirect('/');
  }
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return <>{children}</>;
}
