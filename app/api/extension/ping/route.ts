// 2026-05-23 v11 P2 · 浏览器扩展用的「测试连接」端点
//
// 用法:
//   POST /api/extension/ping
//   Authorization: Bearer xhs_ext_xxxxx
//   → 200 { ok: true, user: { id, username, displayName }, account: { id, name } }
//   → 401 { ok: false, error: 'invalid_token' }
//
// 为什么单独建路由而不走 trpc:
//   1. 简化:扩展只需要一个 fetch · 不用 trpc envelope
//   2. CORS 友好:这条路径明确给扩展用 · OPTIONS preflight 单独处理
//   3. 比 trpc.auth.me 多返回 account · 一次拿全

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/src/server/db';
import { readBearerToken, hashApiToken } from '@/src/server/lib/auth';

export const runtime = 'nodejs';

// 全局允许扩展 origin · 包括 chrome-extension:// 和未来的 v3 web SaaS origin
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Access-Control-Max-Age': '86400',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  const token = readBearerToken(authHeader);
  if (!token) {
    return NextResponse.json(
      { ok: false, error: 'missing_or_invalid_bearer_token' },
      { status: 401, headers: CORS_HEADERS },
    );
  }

  const tokenHash = hashApiToken(token);
  const apiToken = await prisma.apiToken.findUnique({
    where: { tokenHash },
    select: { id: true, userId: true, label: true, revoked: true },
  });
  if (!apiToken || apiToken.revoked) {
    return NextResponse.json(
      { ok: false, error: 'token_revoked_or_invalid' },
      { status: 401, headers: CORS_HEADERS },
    );
  }

  // 拿 user + default account
  const user = await prisma.user.findUnique({
    where: { id: apiToken.userId },
    select: { id: true, username: true, displayName: true },
  });
  if (!user) {
    return NextResponse.json(
      { ok: false, error: 'user_not_found' },
      { status: 401, headers: CORS_HEADERS },
    );
  }
  const account =
    (await prisma.account.findFirst({
      where: { userId: user.id, isDefault: true },
      select: { id: true, name: true },
      orderBy: { updatedAt: 'desc' },
    })) ??
    (await prisma.account.findFirst({
      where: { userId: user.id },
      select: { id: true, name: true },
      orderBy: { updatedAt: 'desc' },
    }));

  // 标 lastUsedAt
  await prisma.apiToken
    .update({ where: { id: apiToken.id }, data: { lastUsedAt: new Date() } })
    .catch(() => {});

  return NextResponse.json(
    {
      ok: true,
      user,
      account,
      tokenLabel: apiToken.label,
    },
    { status: 200, headers: CORS_HEADERS },
  );
}

// 也支持 GET(便于浏览器直接测)
export async function GET(req: NextRequest) {
  return POST(req);
}
