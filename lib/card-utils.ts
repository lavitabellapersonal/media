import { CARD_WIDTH, CARD_HEIGHT } from './types';

/**
 * Calculate font size that fits text within container width.
 * Chinese characters are roughly square (width ≈ fontSize).
 */
export function calcTitleFontSize(
  text: string,
  maxSize: number,
  containerWidth: number = CARD_WIDTH - 160, // default: 1080 - 80px padding each side
  override?: number,
): number {
  if (override && override > 0) return override;
  if (!text || text.length === 0) return maxSize;
  // Each CJK char ≈ 1em wide; add small factor for letter-spacing
  const fitted = Math.floor(containerWidth / text.length);
  return Math.max(32, Math.min(maxSize, fitted));
}

/**
 * Scale font sizes and gap for list-like containers based on item count.
 * When items exceed baseCount, everything shrinks proportionally.
 */
export function calcItemScale(
  itemCount: number,
  baseCount: number,
  baseTitleSize: number = 36,
  baseDescSize: number = 28,
  baseGap: number = 30,
  overrides?: { titleSize?: number; descSize?: number; gapOverride?: number },
): { titleSize: number; descSize: number; gap: number } {
  const scale = Math.min(1, baseCount / Math.max(itemCount, 1));
  return {
    titleSize: overrides?.titleSize ?? Math.max(24, Math.round(baseTitleSize * scale)),
    descSize: overrides?.descSize ?? Math.max(18, Math.round(baseDescSize * scale)),
    gap: overrides?.gapOverride ?? Math.max(20, Math.round(baseGap * scale)),
  };
}

/**
 * Map vertical alignment shorthand to CSS justifyContent value.
 * Default is 'space-evenly' so items distribute evenly (fixes top-heavy layouts).
 */
const VALIGN_MAP: Record<string, string> = {
  top: 'flex-start',
  center: 'center',
  spread: 'space-evenly',
  between: 'space-between',
};

export function mapVerticalAlign(val?: string): string {
  return VALIGN_MAP[val || ''] || 'space-evenly';
}

/**
 * Calculate available content height after subtracting header/footer.
 */
export function contentAreaHeight(
  headerHeight: number = 0,
  footerHeight: number = 160,
): number {
  return CARD_HEIGHT - headerHeight - footerHeight;
}

/**
 * Defensively clamp array to max length.
 */
export function clampItems<T>(items: T[], max: number): T[] {
  return items.slice(0, max);
}

/**
 * Truncate text with ellipsis if exceeding max characters.
 */
export function clampText(text: string, max: number): string {
  if (!text || text.length <= max) return text || '';
  return text.slice(0, max - 1) + '…';
}
