// Skeleton 双向映射：v0.1 kebab-case 字符串 ↔ Prisma enum（@map 前的 key）
import { Skeleton as PrismaSkeleton } from '@prisma/client';

export const SKEL_V01_TO_PRISMA: Record<string, PrismaSkeleton> = {
  'hpss-i': PrismaSkeleton.hpss_i,
  'list': PrismaSkeleton.list,
  'anti-tutorial': PrismaSkeleton.anti_tutorial,
  'case-study': PrismaSkeleton.case_study,
};

export const SKEL_PRISMA_TO_V01: Record<PrismaSkeleton, string> = {
  [PrismaSkeleton.hpss_i]: 'hpss-i',
  [PrismaSkeleton.list]: 'list',
  [PrismaSkeleton.anti_tutorial]: 'anti-tutorial',
  [PrismaSkeleton.case_study]: 'case-study',
};

/** v0.1 'hpss-i' → Prisma hpss_i。未知值返回 null */
export function toPrismaSkeleton(s: string | null | undefined): PrismaSkeleton | null {
  if (!s) return null;
  return SKEL_V01_TO_PRISMA[s] ?? null;
}

/** Prisma hpss_i → v0.1 'hpss-i'。null 返回 null */
export function toV01Skeleton(s: PrismaSkeleton | null): string | null {
  if (!s) return null;
  return SKEL_PRISMA_TO_V01[s] ?? null;
}
