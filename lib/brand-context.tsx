// 2026-05-25 v3 hotfix H1 · 签名档动态化
//
// 问题:
//   215 个图卡组件都 `import { BRAND }` 把「奇哥讲AI」硬写进图卡。
//   6 个真实用户共用同一签名,完全不对。
//
// 设计:
//   1. 保留 lib/templates.ts 的 BRAND 常量做 fallback (避免破老调用方/SSR)
//   2. 新增 BrandContext + BrandProvider + useBrand hook
//   3. ChatPreview / /render 入口处包 BrandProvider({ brand: accountToBrand(account) })
//   4. 215 个图卡组件改 `import { BRAND }` → `import { useBrand }`
//      把 `BRAND.xxx` 改成 `brand.xxx` (函数体内先 const brand = useBrand())
//
// 映射规则 (Account.name="岩土圈", slogan="..."):
//   brand.name   = Account.name           "岩土圈"
//   brand.handle = '@' + Account.name     "@岩土圈"
//   brand.slogan = Account.slogan         (原样)
//   brand.footer = `${name} ｜ ${slogan}` "岩土圈 ｜ ..."

'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { BRAND } from './templates';

export interface Brand {
  name: string;
  slogan: string;
  handle: string;
  footer: string;
}

const BrandContext = createContext<Brand | null>(null);

export function BrandProvider({ brand, children }: { brand: Brand; children: ReactNode }) {
  return <BrandContext.Provider value={brand}>{children}</BrandContext.Provider>;
}

/**
 * 优先返回当前 Account 的 brand 信息
 * fallback 到 lib/templates.ts 的 BRAND 常量
 * (避免老组件 / SSR 没包 provider 时挂掉)
 */
export function useBrand(): Brand {
  const ctx = useContext(BrandContext);
  if (ctx) return ctx;
  return {
    name: BRAND.name,
    slogan: BRAND.slogan,
    handle: BRAND.handle,
    footer: BRAND.footer,
  };
}

/**
 * Account → Brand 转换
 * Account.name + slogan 是必填字段(schema 已有,bridge 期未 drop)
 */
export function accountToBrand(
  account: { name: string; slogan?: string | null } | null | undefined,
): Brand {
  if (!account) {
    // fallback 到全局常量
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
