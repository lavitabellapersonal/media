// 客户端工具：读写 cookie currentAccountId
'use client';

const COOKIE_KEY = 'currentAccountId';

export function getCurrentAccountIdClient(): string | null {
  if (typeof document === 'undefined') return null;
  const m = document.cookie.match(new RegExp(`(?:^|;\\s*)${COOKIE_KEY}=([^;]+)`));
  return m ? decodeURIComponent(m[1]) : null;
}

export function setCurrentAccountIdClient(id: string) {
  if (typeof document === 'undefined') return;
  // 1 年有效期，全站 path
  document.cookie = `${COOKIE_KEY}=${encodeURIComponent(id)}; path=/; max-age=${60 * 60 * 24 * 365}`;
}

export function clearCurrentAccountIdClient() {
  if (typeof document === 'undefined') return;
  document.cookie = `${COOKIE_KEY}=; path=/; max-age=0`;
}
