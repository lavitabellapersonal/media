// Phase 3 · 密码哈希 + HMAC 签名 session cookie
// stateless：不建 session 表，cookie 本身包含 {uid, exp}
import crypto from 'crypto';
import bcrypt from 'bcryptjs';

export const SESSION_COOKIE_NAME = 'xhs_session';
export const DEFAULT_TTL_SECONDS = 30 * 24 * 3600;    // 30 天

function getSecret(): Buffer {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) {
    throw new Error('SESSION_SECRET 未配置或 < 32 字节，请在 .env 设置（openssl rand -hex 32）');
  }
  return Buffer.from(s, 'utf8');
}

export async function hashPassword(pw: string): Promise<string> {
  return bcrypt.hash(pw, 10);
}

export async function verifyPassword(pw: string, hash: string): Promise<boolean> {
  try {
    return await bcrypt.compare(pw, hash);
  } catch {
    return false;
  }
}

export interface SessionPayload {
  uid: string;
  exp: number;   // unix seconds
}

function b64urlEncode(buf: Buffer): string {
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64urlDecode(s: string): Buffer {
  const pad = 4 - (s.length % 4);
  const normalized = s.replace(/-/g, '+').replace(/_/g, '/') + (pad < 4 ? '='.repeat(pad) : '');
  return Buffer.from(normalized, 'base64');
}

/** 签发 cookie 值：base64url(JSON).base64url(HMAC_SHA256) */
export function signSession(payload: SessionPayload): string {
  const body = b64urlEncode(Buffer.from(JSON.stringify(payload), 'utf8'));
  const sig = crypto.createHmac('sha256', getSecret()).update(body).digest();
  return `${body}.${b64urlEncode(sig)}`;
}

/** 校验 cookie 值；签名或过期失败 → null */
export function verifySession(token: string | null | undefined): SessionPayload | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  try {
    const expected = crypto.createHmac('sha256', getSecret()).update(body).digest();
    const got = b64urlDecode(sig);
    if (expected.length !== got.length) return null;
    if (!crypto.timingSafeEqual(expected, got)) return null;
    const payload = JSON.parse(b64urlDecode(body).toString('utf8')) as SessionPayload;
    if (typeof payload.uid !== 'string' || typeof payload.exp !== 'number') return null;
    if (Date.now() / 1000 > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

/** 构造 Set-Cookie 字符串 */
export function buildSetCookie(value: string, opts: {
  maxAge?: number;       // 秒；为 0 或负数 = 立即过期（登出）
  path?: string;
  httpOnly?: boolean;
  sameSite?: 'Lax' | 'Strict' | 'None';
  secure?: boolean;
} = {}): string {
  const isProd = process.env.NODE_ENV === 'production';
  const {
    maxAge = DEFAULT_TTL_SECONDS,
    path = '/',
    httpOnly = true,
    // 2026-05-24 v13 P0.4 · prod 模式强制 SameSite=Strict(防 CSRF) · dev 仍 Lax(方便扩展跨域 fetch)
    sameSite = isProd ? 'Strict' : 'Lax',
    // 本地 dev 走 http,不强制 secure;生产 https 强制 Secure
    secure = isProd,
  } = opts;
  const parts = [
    `${SESSION_COOKIE_NAME}=${value}`,
    `Path=${path}`,
    `Max-Age=${maxAge}`,
    `SameSite=${sameSite}`,
  ];
  if (httpOnly) parts.push('HttpOnly');
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

export function buildClearCookie(): string {
  return buildSetCookie('', { maxAge: 0 });
}

/** 从 "cookie: a=b; c=d" 头部提取 xhs_session */
export function readSessionCookie(cookieHeader: string | null | undefined): string | null {
  if (!cookieHeader) return null;
  const m = cookieHeader.match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE_NAME}=([^;]+)`));
  return m ? decodeURIComponent(m[1]) : null;
}

// ============================================================
// 2026-05-23 v11 P2 · API Token(浏览器扩展 / 第三方应用用)
// ============================================================

/** Token 前缀 · 便于用户识别(也防止泄漏到代码里时容易扫到) */
export const API_TOKEN_PREFIX = 'xhs_ext_';

/**
 * 生成一个新 API token(明文)· 调用 createToken 时给用户看一次
 * 格式:xhs_ext_<48 字符 base64url>
 */
export function generateApiToken(): string {
  const bytes = crypto.randomBytes(36); // 36 字节 → base64url 48 字符
  const raw = bytes.toString('base64url');
  return `${API_TOKEN_PREFIX}${raw}`;
}

/** 对 token 做 SHA-256 hash · 存数据库(数据库泄露不会泄露 token) */
export function hashApiToken(token: string): string {
  return crypto.createHash('sha256').update(token, 'utf8').digest('hex');
}

/**
 * 从 Authorization 头部提取 Bearer token
 * 格式:Authorization: Bearer xhs_ext_xxxxxxx
 */
export function readBearerToken(authHeader: string | null | undefined): string | null {
  if (!authHeader) return null;
  const m = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!m) return null;
  const token = m[1].trim();
  if (!token.startsWith(API_TOKEN_PREFIX)) return null;
  return token;
}

// ============================================================
// 2026-05-29 hotfix X · 密码找回(管理员一次性重置链接)
// ============================================================

/** 重置 token 前缀 · 便于识别 */
export const RESET_TOKEN_PREFIX = 'xhs_reset_';
/** 重置链接有效期 · 30 分钟 */
export const RESET_TOKEN_TTL_SECONDS = 30 * 60;

/**
 * 生成一次性密码重置 token(明文)· adminIssueResetLink 返回一次
 * 前端拼进 `${origin}/reset-password?token=<明文>` 发给用户
 * token 的 SHA-256 hash 复用 hashApiToken()(存库不存明文)
 */
export function generateResetToken(): string {
  return `${RESET_TOKEN_PREFIX}${crypto.randomBytes(36).toString('base64url')}`;
}
