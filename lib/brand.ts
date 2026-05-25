// 2026-05-25 hotfix H1 · server-safe brand 类型 + 转换函数
// 不带 'use client' · server component (/render) + client (BrandProvider) 都能 import
//
// 客户端 BrandProvider / useBrand hook 在 lib/brand-context.tsx (那个是 'use client')

import { BRAND } from './templates';

export interface Brand {
  name: string;
  slogan: string;
  handle: string;
  footer: string;
}

/**
 * Account → Brand 转换
 * Account.name + slogan 是必填字段(schema 已有)
 */
export function accountToBrand(
  account: { name: string; slogan?: string | null } | null | undefined,
): Brand {
  if (!account) {
    return {
      name: BRAND.name,
      slogan: BRAND.slogan,
      handle: BRAND.handle,
      footer: BRAND.footer,
    };
  }
  const name = account.name;
  const slogan = account.slogan ?? '';
  return {
    name,
    handle: `@${name}`,
    slogan,
    footer: slogan ? `${name} ｜ ${slogan}` : name,
  };
}

/** Brand fallback · 全部字段都从 lib/templates.ts BRAND 取 */
export const FALLBACK_BRAND: Brand = {
  name: BRAND.name,
  slogan: BRAND.slogan,
  handle: BRAND.handle,
  footer: BRAND.footer,
};
