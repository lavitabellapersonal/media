// Phase 3 · Next.js Edge Middleware：未登录重定向到 /login
// 注：Edge 运行时不能用 crypto / bcryptjs，这里只做"cookie 存在性"粗判，
// 真正的签名验证发生在 tRPC 内。Middleware 只是"把未登录用户拦到 /login"的第一道门。
import { NextRequest, NextResponse } from 'next/server';

const PUBLIC_PREFIXES = [
  '/login',
  '/_next',
  '/favicon.ico',
];

// tRPC 下的公开 procedure（注册/登录/me/logout 自己）
const PUBLIC_TRPC = [
  '/api/trpc/auth.',
];

function isPublic(pathname: string): boolean {
  if (PUBLIC_PREFIXES.some(p => pathname === p || pathname.startsWith(p + '/') || pathname.startsWith(p))) {
    return true;
  }
  if (PUBLIC_TRPC.some(p => pathname.startsWith(p))) return true;
  // 静态图片（img / svg / png 等）
  if (/\.(ico|png|jpg|jpeg|svg|webp|gif)$/i.test(pathname)) return true;
  return false;
}

export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  if (isPublic(pathname)) return NextResponse.next();

  const cookie = req.cookies.get('xhs_session');
  if (!cookie?.value) {
    const loginUrl = new URL('/login', req.url);
    loginUrl.searchParams.set('from', pathname + search);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  // 放行所有静态资源（_next / public）；只拦页面和 /api
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
