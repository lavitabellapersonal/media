// 2026-05-25 hotfix H1 · 签名档动态化 client 部分
//
// 拆分为两个文件:
//   - lib/brand.ts (server-safe): Brand 类型 + accountToBrand 函数 + FALLBACK_BRAND
//   - lib/brand-context.tsx (此文件, 'use client'): BrandProvider + useBrand hook
//
// 用法:
//   server component: import { accountToBrand } from '@/lib/brand'
//                     + import { BrandProvider } from '@/lib/brand-context'
//   client 卡片组件:   import { useBrand } from '@/lib/brand-context'

'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { FALLBACK_BRAND, type Brand } from './brand';

export type { Brand } from './brand';
export { accountToBrand, FALLBACK_BRAND } from './brand';

const BrandContext = createContext<Brand | null>(null);

export function BrandProvider({ brand, children }: { brand: Brand; children: ReactNode }) {
  return <BrandContext.Provider value={brand}>{children}</BrandContext.Provider>;
}

/**
 * 优先返回当前 Account 的 brand 信息
 * fallback 到 lib/templates.ts 的 BRAND 常量
 */
export function useBrand(): Brand {
  const ctx = useContext(BrandContext);
  return ctx ?? FALLBACK_BRAND;
}
