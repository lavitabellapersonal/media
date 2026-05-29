// Phase 3 · Next.js Edge Middleware：未登录重定向到 /login
// 注：Edge 运行时不能用 crypto / bcryptjs，这里只做"cookie 存在性"粗判，
// 真正的签名验证发生在 tRPC 内。Middleware 只是"把未登录用户拦到 /login"的第一道门。
//
// 2026-05-23 v11 P2 · 加 Bearer token 识别 + CORS for /api/trpc/* + /api/extension/*
//   - 有 Authorization: Bearer xhs_ext_xxx 头部 = 跳过 cookie check(token 认证在 trpc 内做)
//   - /api/extension/* 全部放行 middleware(各 route 自己做 token 验证)
//   - /api/trpc/* OPTIONS preflight 直接返回 CORS headers
import { NextRequest, NextResponse } from 'next/server';

const PUBLIC_PREFIXES = [
  '/login',
  // 2026-05-29 hotfix X · 密码找回页 · 必须免登录可达
  '/forgot-password',
  '/reset-password',
  '/_next',
  '/favicon.ico',
  // /render/[postId]/[cardIdx] 是 puppeteer 截图的内部路由,不暴露给用户
  // 不放行的话 puppeteer 会被重定向到 /login,5 张图卡截图全变成登录页(致命 bug)
  '/render',
  // 2026-05-23 v11 P2 · 浏览器扩展专用 API · 各 route 自己做 token 验证
  '/api/extension',
];

// tRPC 下的公开 procedure（注册/登录/me/logout 自己）
const PUBLIC_TRPC = [
  '/api/trpc/auth.',
];

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type, x-trpc-source',
  'Access-Control-Max-Age': '86400',
};

function isPublic(pathname: string): boolean {
  if (PUBLIC_PREFIXES.some(p => pathname === p || pathname.startsWith(p + '/') || pathname.startsWith(p))) {
    return true;
  }
  if (PUBLIC_TRPC.some(p => pathname.startsWith(p))) return true;
  // 静态图片（img / svg / png 等）
  if (/\.(ico|png|jpg|jpeg|svg|webp|gif)$/i.test(pathname)) return true;
  return false;
}

function hasBearerToken(req: NextRequest): boolean {
  const auth = req.headers.get('authorization') ?? '';
  return /^Bearer\s+xhs_ext_/.test(auth);
}

function withCors(res: NextResponse): NextResponse {
  for (const [k, v] of Object.entries(CORS_HEADERS)) {
    res.headers.set(k, v);
  }
  return res;
}

export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  // 2026-05-24 v13 P0.4 · 生产环境强制 HTTPS 重定向(走反代时看 x-forwarded-proto)
  // 2026-05-27 hotfix R · 内部 host(127.0.0.1 / localhost / [::1]) 跳过 redirect
  //   原因: puppeteer 渲染图卡时 page.goto('http://127.0.0.1:3344/render/...') 是内部直连,
  //   没经 nginx 不带 x-forwarded-proto,但又是 http,被 308 redirect 到 https://localhost:3344,
  //   而 3344 上跑的是 plaintext HTTP -> Chromium 收非 TLS 数据 ERR_SSL_PROTOCOL_ERROR.
  //   外部 https 仍由 nginx 强制,本判断不削弱外部安全.
  if (process.env.NODE_ENV === 'production') {
    const proto = req.headers.get('x-forwarded-proto');
    const host = req.headers.get('host') ?? '';
    const isInternalHost = /^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(host);
    if (proto === 'http' && !isInternalHost) {
      const httpsUrl = new URL(req.url);
      httpsUrl.protocol = 'https:';
      return NextResponse.redirect(httpsUrl.toString(), 308);
    }
  }

  // 2026-05-23 v11 P2 · OPTIONS preflight 给 /api/trpc/* 和 /api/extension/*
  if (req.method === 'OPTIONS' && (pathname.startsWith('/api/trpc') || pathname.startsWith('/api/extension'))) {
    return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
  }

  if (isPublic(pathname)) {
    // /api/trpc/auth.* 也加 CORS · 让扩展能调登录(虽然扩展不应该调登录 · 但保留兼容)
    if (pathname.startsWith('/api/trpc') || pathname.startsWith('/api/extension')) {
      return withCors(NextResponse.next());
    }
    return NextResponse.next();
  }

  // 2026-05-23 v11 P2 · 有 Bearer token 的请求跳过 cookie check(token 验证在 trpc 内做)
  if (hasBearerToken(req)) {
    if (pathname.startsWith('/api/trpc')) {
      return withCors(NextResponse.next());
    }
    return NextResponse.next();
  }

  const cookie = req.cookies.get('xhs_session');
  if (!cookie?.value) {
    // API 请求(非页面)· 返回 401 JSON 而不是重定向(扩展抓不到 redirect)
    if (pathname.startsWith('/api/')) {
      return withCors(
        NextResponse.json(
          { error: 'unauthorized', message: '请先登录或提供 Bearer token' },
          { status: 401 },
        ),
      );
    }
    const loginUrl = new URL('/login', req.url);
    loginUrl.searchParams.set('from', pathname + search);
    return NextResponse.redirect(loginUrl);
  }

  // 已登录的 trpc 请求也加 CORS(同浏览器扩展 fetch 时 origin 是 chrome-extension://)
  if (pathname.startsWith('/api/trpc')) {
    return withCors(NextResponse.next());
  }
  return NextResponse.next();
}

export const config = {
  // 放行所有静态资源（_next / public）；只拦页面和 /api
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
